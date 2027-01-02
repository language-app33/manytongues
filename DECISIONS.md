# Decisions

Choices that were not obvious, with what they cost. One entry per decision,
newest last. A decision belongs here when someone reading the code a year
from now would reasonably ask "why is it like this?" and the answer is not
in a comment beside it — usually because it is about the shape of the whole
rather than about one function.

What is *not* here: anything a comment already explains where it lives, and
anything that was never really a choice.

---


## Tabs in a page are one track, and views switch by tabs (0.685)

An inventory found ten sets of tabs in three looks. The bar at the foot was
already one piece. Inside pages, switching what a page lists was done two
ways: `Tabs` as outlined pills (Decks / Cards, All / By space) and
`Segmented` (the sentence review, Narrow a blank, Super admin's reports),
which a screen reader announces as pressed buttons. The card screen dressed
`Tabs` as a track of its own.

The owner chose the card screen's track for every set of tabs in a page
(1a), and `Tabs` wherever a page's view changes (2a). So `.at-nav2` is that
track and `.at-cardtabs` only pins it; `Tabs` gained `counts`, kept to the
sentence review where the number helps choose (3a). The cost: in-page tabs
now look like the settings tracks around them, where the pills set them
apart; the raised tab with its outline, and the icons, are what tell them
apart now. Admin's Flags tab is named Reports, as Super admin's is (4a),
and Material and My space share one Decks / Cards piece (5a).

## A picture says its count again (0.677)

0.651 stopped picture questions saying "dual" or "plural", after a learner
said the label only repeated what a picture of two plants showed. In 0.660
a learner reported, twice, that a picture of one lemon did not say whether
ليمونة or ليمون was wanted. The owner chose the label back: `pictureLabel`
names the count wherever another form of the card has another count
(singular, dual, plural), and the gender as before. A label that repeats
the picture costs a word; one that is missing costs a guess. A word with
one form, and an uncountable one, still says nothing.

## Home's name is a heading in the page, not chrome (0.670)

The app's name on Home was positioned absolutely over the page's top
padding, with where-you-are on a line of its own underneath. Putting the
two on one line, as every tab's title already has them, meant one row in
the page's own flow (`.at-homehead`), so the button lands where it does on
Progress and Cards and the row cannot overlap what follows. It scrolls
away, as the floating name did, rather than sticking like a tab title.

The cost is the name's size: 48px mark and 32px type leave a phone about
75px for the button, so Home's name is 32/24 on wide screens and a tab
title's 28/20 at 420px and under. Below 600px the languages leave the
button (the owner's 2); the place gives way before the mode
(`flex-shrink` 100 against 1), and both clip with an ellipsis rather than
run over the arrow. `.at-brand` and its wash are gone, and layers.test no
longer counts the name as chrome.


## What waits to sync is noted, not inferred (0.663)

The You menu's count used to compare each card's stamps with the moment
of the last sync. Two things broke that. A course refresh rebuilds every
course card and stamps each with its own time, so one teacher change
read as the whole course changed here (0.662 patched the count by
ignoring a course card's own stamp). And a sync with a device whose clock
was ahead moved the mark past changes made here.

So `persist`, the one door the learner's changes go through, now notes
the cards each change alters (`changesBetween`, by content), and a trip
moves them to `sending`, lets go of them when it lands and puts them back
when it fails (`Pending` in sync.ts, kept in localStorage). Syncs and
course refreshes write with `commit` and are never counted.

The same door now decides whether a sync is owed: the data effect arms
the trip only when `persist` has marked one. A course refresh used to arm
it too, so every teacher change sent every student's whole document up.
What a refresh brings — new course cards, the headstones of withdrawn ones
— goes with the next trip; every device folds the course in for itself.
The stamps themselves are unchanged: a course card's `updated` is what
lets a card that comes back outlive its old headstone in the merge.

## Pictures and recordings travel the same way (0.659)

The owner's rule: a picture and a recording never behave differently,
for learners or for teachers. Three gaps were closed to get there.

- **Added offline, held and sent first.** `held-media.ts` keeps a
  picture or recording added in the card editor while offline (its own
  IndexedDB database, because the trainer's media store is a cache that
  "Clear device media" and the sweep empty). `courses-api`'s `getClip`
  and `getImage` answer from it first, so the editor and this device's
  practice show it at once. `spaces.tsx` sends a card's held media before
  the card, keeps the card in the outbox while any cannot go, and strips
  a refused one from the card and says so. With no card left waiting,
  anything else held (added to a card closed unsaved) goes up too.
- **No per-learner copy.** `syncClips` pulls only. Every recording a card
  names is on the server with its course or personal card, like a
  picture; copying each into every learner's sync store cost every
  learner the upload and protected nothing.
- **No text-store fallback.** Recordings are kept in IndexedDB or not at
  all, like pictures. Old text-store copies are moved across where there
  is IndexedDB and let go of where there is not.
- **Fetched ahead, asked when here (0.660).** 0.658 made pictures come
  down in the background with the sync and a picture question wait for
  its picture, online too. Recordings now do the same: `clipHere` mirrors
  `pictureHere`, `recsHere` mirrors `pictureTurn`, `CLIPS_READY` mirrors
  `IMAGES_READY`, and an effect beside `allClipIds` mirrors the one beside
  `allImageIds`. One `mediaKept` flag stands for both, since they share a
  database.

## Grammar belongs to an accepted answer, not to the form

**11 September 2026** · `src/answers.ts`, `src/languages.ts` (`answerFields`)

A card may accept more than one answer. Gender, number and the rest sat on
the form, one set for the whole card — which is right until two accepted
answers differ in exactly those things. "I'm happy" in Arabic is مبسوط from
a man and مبسوطة from a woman: one thing to know, two right answers, two
genders. A single "masculine" over the pair described one of them and was
wrong about the other, and a learner who wrote the feminine was told they
had written a masculine word.

They now live on the answer. Whatever a language declares — number and
gender in Arabic and Hebrew, a classifier in Vietnamese — is a property of
the word it is about, and a form has no grammar of its own left to
disagree with.

**Why not sub-forms, which already do this.** A card's `subs` are alternate
forms, each with its own grammar, recordings and progress. The difference
is drilling: a sub-form is a separate unit the student practises on its own,
and an accepted answer is another way to answer *one* question. مبسوط and
مبسوطة are not two things to learn. Making them sub-forms would have
doubled the card's schedule to record a fact about one of its answers.

**What it costs.** `ar` and `lat` — the delimited strings — stay beside the
array, because they are what the server, an export and every card list
read, and what a client on an older build still understands. That is two
places holding the words, which is the thing this codebase has spent
several releases removing elsewhere. It is accepted here on one condition,
stated in `answersOf` and tested: **the strings win.** They are what the
rest of the app edits — a CSV import writes them, a card arrives from the
server carrying them — so an array that no longer matches them is treated
as a stale cache and ignored. Falling back loses the per-answer grammar for
that one edit, which is the smaller wrong; the alternative is a card whose
text says one thing and whose grammar describes another.

**Migration.** One-time, at the document boundary (`liftAnswers`, beside the
v2→v3 lift that was already there). A card written before the change has
its form's values copied onto each of its answers — which is what they
meant when there was only one set of them — so nothing is invented and
nothing is dropped. A card with one answer, which is almost all of them,
comes through identical in every particular.

---

## The schema at the storage boundary is hand-written

**11 September 2026** · `readAnswer` in `src/answers.ts`

Asked for as a Valibot schema. It is twenty lines of plain JavaScript
instead.

Three reasons, in order of weight. It runs on every answer of every card of
every document this app opens, including on a phone at the start of a
session. The app carries two runtime dependencies, `react` and
`react-dom`, and this would have been the third and the first that is not
React. And what a schema library is *for* — a good error when the shape is
wrong — is the one thing this boundary must not do: a document is somebody's
cards, and half a card read is worth more to them than an exception. The
narrowing is deliberately total. An unknown grammar value becomes no value,
a field nobody declared is dropped rather than carried forward for ever,
and an answer with no text left is not an answer.

What the language will accept comes from the grammar table via
`answerFields()`, passed in rather than imported, so `languages.ts` can read
`answers.ts` to mark an answer without the two reaching for each other.

Revisit if validation ever needs to report *why* something was rejected —
an import screen that tells a teacher which row is wrong would be a fair
reason to want a real schema.

---

## TypeScript, a module at a time, from the leaves in

**11 September 2026** · `tsconfig.json`, `src/*.ts`

The app was JavaScript with JSDoc types, checked by `tsc --noEmit` in
strict mode. The reason, recorded at the top of `tsconfig.json`, was that
the app is JavaScript and stays JavaScript — tsc as a second reader rather
than a compiler.

The reason underneath that reason has expired. Four modules opened with
some version of *"a plain module, because `node --test` cannot import a
.jsx file"*: pure logic lived in `.js` so tests and the server could import
it with no build step. **Node 22 strips types on the way in** — no flag, no
loader, no `--experimental` — so a `.ts` module is imported by `node
--test` and by `node server/index.js` exactly as a `.js` one was. The
constraint is gone, and with it the argument.

**Order: leaves first.** `chance` imports nothing, so it went first and
proved the whole pipeline — unit tests, the esbuild smoke bundle, the Vite
build, and the server's own test, which starts the real server over a real
socket. Then `answers`, then `dialogs`. Each conversion keeps the project
green; nothing is half-migrated at a commit.

**`allowImportingTsExtensions`.** Node will not guess an extension, so an
import of a converted module names it: `"./chance.ts"`. That is only sound
because nothing here is emitted by tsc — Vite and esbuild resolve the same
specifiers. A mixed tree is the normal state during this and imports say
which kind of file they mean, which is a feature while it lasts.

**Erasable syntax only** — no `enum`, no `namespace`, no parameter
properties. That is what Node strips; anything else would need a build step
and put the constraint back.

**What it is buying.** Not tidiness. Converting `answers` turned eleven
repeated JSDoc shapes into three named types and immediately found two real
defects in a file nobody was editing — `spaces.jsx` passing a
`Record<string, any>` where an `Answer` was wanted, and a grammar value
typed `unknown` handed to a picker that takes a string. Converting
`dialogs` forced `Line` to be stated as what it is (a `Form` with a speaker
on it) and caught a test dereferencing a `cueFor` result that is null at
the first line — which the same test asserts two lines further down.

**Done so far.** Every pure module — `chance`, `answers`, `dialogs`,
`context-index`, `offers`, `context-links`, `scheduler` — which is the
whole layer that decides what a learner is asked, and the layer the tests
drive directly. Then `types`, and then `languages`.

`types` was the cheap one and paid for itself anyway. A JSDoc
`@typedef {object}` is an anonymous object type and gets an implicit index
signature; an `interface` does not. So `Verdicts` stopped being assignable
to `Record<string, string>` the moment it was written out, which was a cast
in `verdictWord()` admitting it did not know its own keys. It takes one of
four named tiers and never an arbitrary string, and now says so.

`languages` is 2,102 lines with 133 JSDoc annotations on it, and moving
those by hand would have been a long afternoon of transcription errors. It
was done by a script that lifted each `@param {T} name` into `name: T` and
kept the prose that followed it as a bare `@param name  …`, with the diff
read through afterwards — which is the right division of labour: a
machine for the mechanical half, a person for the seventeen places the
machine produced something correct and ugly.

Then the rest of the plain modules — `sync`, `storage`, `courses-api`,
`updates`, `screen-elements` — which are the app's edges rather than its
middle: what a request looks like, what a document merges to, what a
recording is stored in. Two of them had a shape written out in a comment
and nowhere else, and those are now declared: `ClipStore` is the three
things syncing a recording has to ask of the device it is on, and
`FlagReport` is the subset of a `Flag` that a learner's report actually
carries.

That conversion also emptied a dozen inert casts. `/** @type {any} */
(it).lines` in a `.ts` file suppresses nothing — JSDoc types are ignored
there — and each one had been standing in for a field that `Item` now
declares, so they went out with the file they were written for.

Then the two small screens, `gallery` and `main`, which were about
proving the `.tsx` half of the pipeline rather than about their own size:
Vite, the esbuild smoke bundle and `index.html`'s entry point all resolve
`.tsx` with nothing added. What they did want was React's own shapes said
out loud — a context's value, an error boundary's props and state, and a
`Node` that a JSDoc alias had been quietly resolving to `React.ReactNode`
where TypeScript reads the DOM's.

Then `shared`, the component library, where what was bought is props. A
JSDoc `@param {{...}} props` on a component is a comment beside a
destructuring pattern; in a `.tsx` file the pattern is the signature, so
every optional prop had to say it was optional and every caller was
checked against it. Three shapes came out of that with names — `Node`
(what React will render, and emphatically not the DOM's `Node`),
`Confirmation` (what `askConfirm` returns, which four screens hold in
state) and `CoursesPulled` — and two generics, `ItemList<T>` and
`Segmented<T>`, that had been `@template` tags doing nothing.

Then `spaces`, the teaching and admin screens. Its 519 errors were three
things repeated: `useState(/** @type {X | null} */ (null))`, of which
there were thirty-four; components whose props were a `@param {{...}}`
above a multi-line destructuring; and `new Set()` in a `useState`
initialiser, which infers `Set<unknown>` and was being handed to
`ItemList`'s `Set<string>` — a mismatch that only exists because
`shared` now says what it takes.

Last, `ArabicTrainer`, alone: 9k lines and 399 annotations is not a slice
of anything. It went the same way as the two before it, which is the point
— by the time it came round there was nothing left in it that had not
already been met somewhere smaller. `Session`, `ParsedRow`, `ZipEntry` and
`SoftKeyboard` were `@typedef`s the file's own signatures referred to; the
card editor's draft carries a conversation's fields only when the card is
a conversation, and now says so, with `|| []` at the twenty places that
read them.

**Done.** Every file under `src` is TypeScript. The server stays
JavaScript with JSDoc: it runs the same modules and has nothing to gain
from the move.

**On the filename-keyed guards.** `scripts/component-uses.mjs` and
`tests/component-uses.test.mjs` both named the three app files with their
extensions. They resolve a file by its stem now, and match either
extension. Fixing them first rather than after was the difference between
a green run and a wrong one: a scan pinned to `.jsx` does not fail when the
file moves — it finds nothing, writes a valid file, and reports that no
component is used anywhere. `tests/smoke.mjs` has the opposite case a few
lines apart, an esbuild *output* path that stays `.js` however the entry
point is spelt, and it is commented where it sits.

**What an audit of the finished conversion found.** Read for problems
the rewrite itself created, which is a different question from whether
the checks were green — they were, at every commit, and three of the
findings are things a green check could not have said.

*The linter had stopped reading the app.* Its glob was
`src/**/*.{js,jsx}`, so once `src` was `.ts` and `.tsx` it matched one
generated file and passed in silence. The two rules the config calls the
ones that matter most — a hook called conditionally, a dependency array
that lies — were off for every screen. `typescript-eslint` was the
obvious repair and cannot be used: it reads the TypeScript compiler's JS
API, and the compiler this project checks with (7, the native one, which
checks the whole tree in under two seconds) no longer has the parts it
reads. Babel's parser is already in the tree under Vite's React plugin
and reads both syntaxes when told to, so `@babel/eslint-parser` is the
one addition. Two of the recommended rules cannot follow a type through
that parser and are handed to tsc, which does the same job exactly:
`no-undef` to TS2304, and `no-unused-vars` to `noUnusedLocals` — which,
turned on, found six imports the conversion had left dead that the lint
rule reported forty false positives around.

*Two things Node's stripping needs, nothing was enforcing.* A type
imported without `import type` compiles under Vite, which elides it, and
crashes under Node, which does not; `verbatimModuleSyntax` makes tsc
refuse it. An `enum` would be the same story; `erasableSyntaxOnly`. Both
on, both clean.

*The Node floor was wrong.* `engines` said `>=22`, and README said "22 or
newer". Unflagged type stripping arrived in 22.18, so a host on 22.12
would fail at boot importing `languages.ts` from the server. Now `>=22.18`.

*One cast was hiding a real hole.* `fromSpaces(name)` took any export of
`spaces.tsx` by name, tables included, and a cast on the way out made it
typecheck; it now takes only the component-valued keys, and the cast is
gone. The other casts the conversion introduced were audited by count:
`any`-shaped sites went from 91 to 95, the forty-two `@type {any}` JSDoc
casts having become eleven `as any` and the rest `Record<string, any>`
written inline. A wash, not a gain, and worth saying so.

*And what it did not find.* Every positionally attached `@param` named
its parameters in the order the function declares them — checked against
the pre-conversion source, all eight files, no mismatch. No comment was
reached by the type-literal reformatter. `sideOf` already coerced an
absent speaker to 0, so the `|| 0` added at its callers changed nothing.
Node prints no warning when the server imports a `.ts` file.

**On doing this with a script.** Every conversion past `answers` was
driven by one: lift `@param {T} name` into `name: T`, keep the prose that
followed, then read the diff. It is worth saying what the script got
wrong, because the same two will come up again. It treated `>` as closing
a generic, so it split `(id: string) => void` down the middle of its own
arrow — which parsed, as a type literal accepts commas, and read as
nonsense. And it reached inside value literals as well as type literals,
because `{ body: { hash, data } }` and `{ hash?: string }` look alike a
character at a time. Both were caught by reading the output rather than by
the checker. A machine for the transcription, a person for the diff.

**A file that moves takes its name with it.** An import names the file it
means, so every specifier pointing at a converted module changes with it,
and so does every comment that named one. `dialogs.js` in a sentence about
cycles is a wrong reference the moment the file is `dialogs.ts`, and prose
is where a rename rots quietest: nothing fails.

The exception, which a blanket rename gets wrong every time: a path that
names a *build output* rather than a source file. `tests/smoke.mjs` imports
`tests/.smoke-build/storage.js`, and it stays `.js` however the entry point
is spelt, because esbuild writes JavaScript. That one is commented where it
sits.

**One thing to watch.** Guards keyed by filename rot as files move.
`tests/language-isolation.test.mjs` listed `scheduler.js` and keyed its
allowlist by `"ArabicTrainer.jsx"`; it now names files without an extension
and resolves whichever exists. Anything else that hardcodes a source path
needs the same treatment before the file it names is converted.

---

## A variable is a hole in one card, filled by another

**12 September 2026** · `src/variables.ts`, `server/api/courses.js`
(`my-material`), `src/ArabicTrainer.tsx` (`castFill`)

A card may leave a word open — "My name is `{{name}}`", in every field it is
written in — and a separate card, Raphael, says it fills `name`. Each
question fills the hole before anything reads the card. The point is that a
frame learnt as one lump is a sentence somebody can say once; met as
Raphael, then Victor, then Sarah, it is a sentence they can say about
anyone, which is the thing actually being taught.

**Values are cards, not a list on the variable.** They have to carry three
fields — the script, the meaning and the transliteration — because the hole
is in all three and one question fills all three from the same value. A list
of strings could fill one. Being cards also means they are written in the
editor everybody already knows, sync like everything else, and can be turned
into something drilled later by one checkbox.

**Which is why every card now says whether it is practised on its own.**
"What does Raphael mean" is not a question, so `drill: false` keeps a value
out of every session and every count. It is a field on all cards rather than
a property of filling something, because the two are genuinely separate: a
teacher may want a name drilled as well as borrowed, and a card that fills
nothing may still be reference material. Absent means yes, which is what
every card written before this meant.

**The server sends the values with the deck that needs them.** A value
belongs to no deck — filing "Raphael" under Lesson 3 files it where nobody
would look for it — so `my-material` reads the slots a deck's cards name and
bundles the matching values from the deck's owner and the course's teachers,
in the deck's language. This is the only material that crosses a deck
boundary, and it costs a per-owner revision (`K.fillsRev`) folded into the
material version: nothing else about a value moves when it is written, so
without that stamp a name added today would reach nobody until something
unrelated changed.

**Rotated, not drawn**, like the phrase a word is shown in and the accepted
answer a pronunciation question is about — and for the same reason: `turn` is
a count, so the same count is the same sentence and a re-render cannot swap
the name under somebody halfway through typing. Two variables turn like an
odometer, so a card with two holes of three values reaches all nine
sentences rather than three of them.

**What it costs, and what was left out.** A card whose words change cannot be
the one on a recording, so every listening exercise is refused on a card with
a hole in it — reported through `unmetNeeds` as a thing the card is waiting
for, rather than quietly dropped, because a teacher who writes a variable
into a card with four recordings on it should be told where they went.
Agreement is not handled: "{{name}} is tall" is طويل or طويلة depending on
who is being described, and nothing here knows that. The frame is the
teacher's to write so that the hole is safe, and the editor says so. If it
is wanted, the pieces are in place — values are cards and cards carry
gender — but it is a second feature, not a flag on this one.

**Every field with words in it leaves the same holes**, refused at save time
rather than found in a session: a frame whose English has a hole and whose
script has not is a question that asks for a name and marks an answer that
never contained one.

---

## A verb's table is its sub-forms, seen through two axes

**13 September 2026** · `src/verbs.ts`, `src/languages.ts` (`verb`), `types.ts`
(`row`, `col`)

A verb is not one thing to know. *To eat* in Palestinian Arabic is a dozen
words depending on who is eating and when, and a learner needs the one that
fits the sentence they are about to say — which no exercise asked for.

The obvious build is a new kind of card carrying a grid of strings. This is
not that. **A cell is a sub-form with two extra fields saying where it
sits**, `row` and `col`, and the table is a view over `subs`:

    subs: [
      { id, ar: "أكلت", en: "she ate", lat: "akalat", row: "past", col: "she" },
    ]

A sub-form is already an alternate form drilled on its own, with its own
recordings and its own progress. That is exactly what a cell is, so
everything downstream was already right: `unitsOf` enumerates cells,
`resolveUnit` finds them, `applyGrade` writes their marks back, sync merges
them per form and per type, the editor preserves their state by id, and the
existing exercises ask them — a cell has `ar` and `en`, so *{script} →
English* and *English → {script}* work on it the day it is written. **No new
exercise type was added, and no third collection.** The alternative was a
parallel walk beside `subs` and `lines` in five files, each of which would
have had to learn what a verb is, and one of which — the write-back in
`applyGrade` — would have dropped a grade silently rather than failing.

**The axes are the language's, as `grammar` and `lexical` already are.** A
pack declares its persons and its tenses, in the order it teaches them, and
nothing outside the pack knows what a tense is. Arabic declares seven and
three; Huế declares one unlabelled person and four markers; a pack that
declares none renders no table and every function in `verbs.ts` comes back
empty. The Vietnamese table is the whole language-agnostic claim in one
place: the same editor and the same exercises, over a table one column wide.

**Agreement is the thing the variables entry above said was left out.** The
pieces really were in place: a value is a card, a card carries number and
gender, so a column can name the values a subject must have —
`{ id: "she", picks: { number: "singular", gender: "feminine" } }` — and a
sentence with the card's own place marked in it, `{{name}} {{verb}}
{{object}}`, takes the cell whatever filled the subject calls for. Sarah
makes it *she ate*, the children *they ate*. Nothing is inferred and nothing
was added to Sarah: her card already said what she is. `{{verb}}` is a slot
like any other, so the editor's check that every field leaves the same holes
goes on working untold; it is simply the one slot no card fills, because the
card fills it from its own table.

Only the third person carries `picks`, and that is the rule rather than an
omission: no noun dropped into a subject is ever *I* or *you*. The most
specific match wins, so a pack can declare a broad column and a narrow one
without ranking them by hand.

**The rows open one at a time**, which is the same ladder turned ninety
degrees: a row opens once every cell of the row above it is mastered. It is
enforced in one place — `openTypes` returns nothing for a cell behind its
gate — and that one place is why it also throttles correctly: a closed cell
contributes no open types, so `familyMaturity` does not count it, and a
verb's twenty-four cells therefore cannot make its card read *new* for ever
and starve the whole language of room for new cards. A row the teacher left
blank is passed straight through, the way a level with no material is.

**What it costs.** Two flat fields on a form where the app otherwise avoids
storing positions, and a server that now has to carry them through its
sub-form whitelist. The sub-form cap went from twelve to sixty-four: twelve
is half of Arabic's smallest useful table, so a teacher would have filled in
twenty-four forms, saved, and got back the first twelve with no error
anywhere.

**A cell's English is typed, and briefly was not.** There was a box per row
that wrote every cell in it from one word, composing "she" and "ate" into
"she ate", so a teacher wrote three words instead of nineteen. It shipped,
and it was wrong in the place a learner meets first: English inflects the
present and nothing else, so "eat" composed across a row gave "he eat" and
"she eat" beside "I eat" and "we eat", and a command composed across every
column offered "I: eat!". The fix each time was the teacher correcting the
app's own output on every regular verb they would ever write.

The tempting repair is a rule — mark the third person singular, skip the
command outside the second person. Both are facts about English, and this
is a file whose whole point is that it knows no language: the same rule
would be wrong for the next pack, and right only by accident for this one.
A pack could declare its own exceptions, and that remains open. What is
here now is the plain answer: each cell keeps the words it was given.
Seventeen boxes is more typing than three, and it is typing that produces
something true.

---

## An accepted answer carries its own progress, keyed beside the exercise

**13 September 2026** · `keyFor`/`typeOf`/`answerOf`/`keysFor` in
`src/languages.ts`

The first entry in this file says the opposite, and the reversal is the
point of writing this one down. It argued that مبسوط and مبسوطة are "one
thing to know, two right answers", and that making them sub-forms "would
have doubled the card's schedule to record a fact about one of its
answers".

What changed is the verb table. Once every person and tense of a verb is
scheduled on its own — because knowing *she ate* is not knowing *they ate*
— the same argument plainly applies one step over: knowing one accepted
spelling is not knowing the one beside it. The card owner asked for it in
those words, and they are right. A second accepted answer that is never
asked in its own right is a word the learner has been shown and never
tested on.

**What it is not.** The obvious build is the one the first entry refused:
split the answers into sub-forms. That was offered and turned down, and
the reason holds — it restructures every card that already has two, and it
narrows what is marked correct, so a learner who writes the other spelling
starts being told they are wrong.

**What it is.** A schedule key: the exercise, plus which answer it is
about.

    "ar2en"     the first accepted answer, or the only one
    "ar2en@1"   the second

The first answer keeps the bare exercise name, and that one choice is what
makes the whole thing safe to turn on. Every schedule ever written reads
back exactly as it did. Sync goes on merging state name by name without
being told anything, because a key is just another name in the same map.
`compactItem` still drops what was never answered. A card with one answer —
almost all of them — has no suffix anywhere in its document, and a card
with two gains one fresh schedule, which is honest: that answer has never
been practised on its own.

**Which questions split, and which do not**, is `showsOneAnswer` and not a
list: a question that *shows* one answer splits, because showing each is a
different question; a question that asks for the word to be *typed* does
not, because either spelling answers it and marking the second one wrong is
the bug a second accepted answer exists to prevent. Listening does not
split either — a recording belongs to the form rather than to one of its
spellings, so nothing knows which was said.

**What it costs.** Every reader of a schedule now holds a key where it held
a type, and everything that looks an exercise up — the ladder, the wording,
the grader, the quiet window — goes through `typeOf` first. That is a
handful of call sites and one rule to remember when adding another. The
alternative was the restructure, and the suffix is the cheaper of the two
by a long way.

---

## The editor's three kinds are not the four stored kinds

**14 September 2026** · `shapeOf`/`shapeChoices` in `src/spaces.tsx`,
`isVerb` in `src/verbs.ts`

There is no `verb` in `CARD_KINDS`, and there is a **Verb** button in the card
editor. That is deliberate, and this entry is here because the reasoning for
the opposite is on the record — the release before this one shipped the verb
question as a tick beside the kind of card, arguing that "a verb is not a
third kind of card: it is a word, with a table as well."

**The storage claim is true and is not what changed.** A card is a verb
exactly when one of its forms carries a `row` and a `col`; `isVerb` reads the
cells and nothing stores a flag. That is still the whole of it. The entry
above on verb tables is the reason, and none of it moved.

**The claim built on top of it did not follow.** What a teacher picks in that
block is not the stored kind and never was: `CARD_KINDS` has four and the
selector offers two, because word, phrase and sentence are read off the text
rather than chosen. So there was no correspondence for a third button to
break. The question the block asks is *what are you writing*, and the answer
to that is three things, not two and a footnote underneath.

**What the tick bought had to be kept.** It outlived the choice above it — a
verb is usually written as a plain word and given its tenses weeks later, when
the course reaches them — and the selector beside it was read-only once a card
existed. So the selector is now rendered on a saved card too, with the answers
still open to it. `Segmented` has no per-option disable, only a whole-control
one, so an answer that is closed is absent rather than greyed; `shapeChoices`
is the one place that decides which, and is a plain function so the rule can
be tested without rendering a form.

**Which closed one hole.** A conversation has never been allowed to stop being
one: the turns are the card. A verb's table is the card in exactly that way,
and the tick let it be dropped anyway — untick, save, and `subs` went up
without the cells, which the server writes wholesale. Twenty-one cells, their
recordings and the students' progress on them, with nothing on screen having
said so. A saved verb is not offered the change now. The way out is to empty
the table, which is the same act said honestly, and the editor says so.

The asymmetry is the point: a saved *word* can still be called a verb, because
that direction loses nothing. A card still being written is not held to
anything either — nothing is saved to lose, and locking someone into a verb
because they filled one box to see what it did is the opposite of what this
change is for. That case gets a line counting what is at stake instead.

**What it costs.** The block no longer maps onto `card.kind` at all, and
anybody adding a kind has to know that verb-ness is derived from `subs` and
lives only in the editor's own vocabulary — two flags underneath, three
answers on screen, `shapeOf` and `shapeMeans` the whole of the translation.
That vocabulary is a second way of saying what a card is, which is the kind of
thing this codebase usually spends releases removing. It is accepted here on
the condition that it stays in one file and never reaches storage: the save
path still knows nothing about verbs, and `isVerb` is still the only answer to
whether a card is one.

---

## A value stands in a hole only as far up as it has climbed itself

**14 September 2026** · `valuesAt`/`noteMet` in `src/variables.ts`,
`reachedLevel` in `src/scheduler.ts`, `fillsAt`/`askableTypes` in
`src/ArabicTrainer.tsx`

The variables entry above says a frame met as Raphael, then Victor, then
Sarah is a sentence somebody can say about anyone. It was filled from every
card that could fill it, in the order they were written, and nothing asked
whether the learner had met any of them. With `{{word}}` — the built-in hole
that every word in the language fills — that is the whole vocabulary, and new
cards arrive ten at a time. So *English → script* on a frame asked for a
sentence containing a word that had never been dealt. There is no answer to
that question, and the card it taught nothing about was the frame.

**The rule is the ladder, read about somebody else's card.** A value may fill
a hole in a question at level N only where it has itself reached level N.
`reachedLevel` is `openTypes`' own test asked about one level instead of
returned as a list — including that a level a form has no material for is
passed straight through — with one addition `openTypes` has no use for: **a
form nobody has answered has reached nothing.** Level one is open on every
card from the day it arrives, which is a fact about the ladder rather than
about the learner, and reading it as knowledge is exactly how an unmet word
got into a sentence somebody was told to write.

**The two kinds of value answer differently, because only one has a ladder.**
A drilled word is read off its own progress. A value the teacher marked as
not practised on its own — Raphael — is never dealt, so it can never climb
anything, and gating it on a ladder would have removed the named-variable
feature altogether. The frame remembers instead: `met` on the form maps
`slot:value` to the highest level it has been asked at, and a value may stand
one level above that. It enters at the bottom, where nothing is below it to
have been seen at, and climbs with the card that teaches it.

**Only for those.** A frame on `{{word}}` would otherwise write a line per
word in the language; everything with a ladder is gated on that and needs
nothing stored. It is a high-water mark, so sync merges it by taking the
further of the two — the same answer whichever device arrives first, and
again if it arrives twice, which is all `mergeData` asks of anything.

**What it costs.** *Rotated, not drawn* is weakened: the list a turn counts
against now grows as the learner does, so the same turn on the same card can
be a different name a month apart. Within a question nothing moves — the
count only changes on a right answer — and a card with three values it can
reach still meets all three before any twice. It was the smaller loss: the
alternative is the question with no answer.

And a frame can wait. Where nothing clears the bar the key is withheld rather
than asked with something unmet, which is why `askableTypes` exists beside
`openTypes` — the ladder, the standing a screen shows and how mature a card
counts as all still read `openTypes`, because a level withheld for want of a
value is not a level the card has failed to reach. Only what a session may
*deal* reads the narrower one. It is also read where a session picks its
candidates, so a frame that can be asked nothing does not spend one of the
places kept for new cards while it waits.

**The teacher's trial is exempt**, and has to be: a teacher trying an
exercise out is not somebody learning, their own material carries no progress
to read, and gating it would show them `{{name}}` and call it a preview.

---

## A table is a table, and a card has at most one

**14 September 2026** · `cellsIn`/`hasCells`/`rowIdsOf` in `src/verbs.ts`,
`ATTACHED_TABLE` in `src/languages.ts`, `formsOffered` in `src/spaces.tsx`

Arabic and Hebrew attach a pronoun to the end of a word: كتابي is *my book*,
and the same endings carry a preposition — عند is *at*, عندي is *I have*.
Those are forms of the word and things to learn, and there was nowhere to put
them. The verb table has an axis for who is doing it and one for when, and
none for who it is about.

**They are a table, and the table already existed.** The entry above says a
verb's table is its sub-forms seen through two axes, and that everything
downstream was already right because a cell is a sub-form. That holds a
second time: an attached-pronoun table is one row, a column per pronoun, and
`VerbTable`, `unitsOf`, `applyGrade`, sync, the recordings screen and the
exercises took it without being told. What it cost was one honest
generalisation — a cell belongs to whichever table declares its row — and
`isVerb`, which read "has any cell", becoming `hasCells(card, spec)`. That
question was the same question while there was one table; with two it gated
each by the other's rows and would have closed one for ever.

**Columns name the pronoun, not what it does.** -ي on كتاب is *my* and on عند
is *I*. Each cell's English is typed, as every cell's is since the composing
was reverted, and that is where the difference is said. No `picks` either:
agreement is a rule about the subject of a sentence, and nothing here is a
subject — a frame does not choose between كتابي and كتابك by looking at who
is in it.

**The row waits on the word.** Rows of a verb open one at a time because the
tenses are not as hard as each other. This one waits on something else: the
card's own word, past level one. Meeting كتابي before كتاب is meeting a word
you have not learnt in a shape you cannot read — *recognised before produced*
turned sideways. It is the one rule here that is not the verb table's.

**And the selector went back to two.** 0.120 made Verb a third answer beside
*Word or phrase* and *Conversation*, and that entry is above. The reasoning
was that a teacher deciding what to write is choosing between three things —
true then, and it stopped being true the moment there was a second table: a
fourth answer, on a track that already ran off a phone at three, in a list
mixing *a different shape of card* with *a word with more said about it*.

So it is two questions. The kind is a word or a conversation; what a word
lays its forms out in is a radio underneath, offered only where the language
lays out anything and only while the card's table is empty. A radio because
each answer needs a line saying what it gets you, which a segment cannot
hold — `RadioGroup` is that control, and `LanguageRadio` now goes through it
rather than being a second copy of the same markup.

What survives from 0.120 unchanged: neither is stored, both are read off the
cells, and a saved card whose table has anything in it is told what it is
rather than offered a change that would throw the table away.

**What is left out.** A verb's *object* pronouns — شافني, بحبك — are a third
axis, and 7 × 3 × 8 is not a table anybody fills in. Those belong in a phrase
that teaches the verb, which is what `AR_ENCLITICS` and *Words this teaches*
are already for.

---

## A sub-form has a name, and a table belongs to a form

**15 September 2026** · `ownerOf`/`cellsIn`/`cellAt` in `src/verbs.ts`,
`cardToItem`/`foldForms` in `src/shared.tsx`, the `subs` whitelist in
`server/api/courses.js`, `laddered`/`easedUnits` in `src/ArabicTrainer.tsx`

The entry above put a word's attached pronouns in a table hanging off **the
card**, and said the row waits on the card's own word. Both halves were a
place short. The plural takes the same endings — *my books*, *your books* —
so it has eight of its own, and one table for the card said the plural's
were the singular's. 0.130 removed *Add a form* for want of anywhere to put
them; the conclusion should have been to give them one.

So a table belongs to a **form**: the card's own word with its table under
it, each further form with its own, and *Add a form* adding the whole unit.

**Which needed something to point at, and there was nothing.** A sub-form
had no identity in this app. The server's whitelist stored no `id`,
`cardToItem` made one up from the form's place in the list, and
`foldCourses` matched a student's progress to the teacher's forms by index.
That last is why this is worth its own entry: it was also a live bug. A
teacher who inserted a form above an existing one handed the second's
schedule to the first, on every device holding the card, with nothing said.

**So a form carries a name.** Minted by the editor, stored, never shown; a
cell names its owner in `of`, and absent means the card's own word — which
is what every cell written before this says, so nothing stored had to be
rewritten. The fold matches by name first, then by any place no name has
already claimed. That second half is what carries the release in which every
form is named for the first time: no name matches, every place is free, and
the card folds as it always did. It does not bring the old bug back with it,
because a form inserted among named ones finds its place taken and starts
fresh — which is what it is.

**Why not let the order of `subs` carry ownership.** It needs no new field,
and the editor already splits `subs` into forms and cells and rejoins them
on save — so the relationship would live in an array order that one careless
edit re-points invisibly. A second source of truth for the thing the first
one is about.

**A known word's cells climb a narrower ladder.** Sixteen cells over two
forms, each asked every exercise its material supports, is a fortnight of
questions about a word plus an ending learnt once. So a cell whose form has
reached the top of its own ladder is asked **one exercise per level** rather
than all of them: the same four rungs, one question each. It is applied in
`laddered`, which is the single list every reader downstream goes through —
what a session deals, where the progress screen says the card stands, when
it counts as learnt. The alternative, a second bar inside the scheduler,
would have had to be threaded through `openTypes`, `reachedLevel`,
`standings` and `maturity` separately, and four copies of one rule is four
places for it to drift.

**What it cost, and what it fixed on the way.** Two new fields on the wire,
and the editor minting names for forms that had none. And `cardToItem` never
carried `row` or `col` at all, which is every part of a table: a verb's rows
reached a student as a heap of alternate forms, no row opening before
another, the cited form drilled twice over, and no sentence ever agreeing
with what filled it. Nothing reported it, because everything that reads a
table read nothing.

---

## One card, four editors

**15 September 2026** · `src/card-editor.tsx` — `useWordDraft`,
`useSceneDraft`, the blocks, `WordEditor` / `VerbEditor` /
`AttachedEditor` / `SceneEditor`, and the `CardEditor` shell

The stored card is one thing, and that is the right shape: a verb, a word
with pronouns on its end, a value and a conversation all reached sync,
marking, recordings, the scheduler and the progress screen without any of
those learning a new kind. The editing screen was where the same bet was
being paid against. One ~1,300-line component held all four kinds with
booleans — `scene`, `verbMode`, `attachedMode`, `standsIn` — and 0.131's
four editor bugs were one bug: the recording overlay found the wrong cell,
the save dropped whichever table was off screen, *Add a form*'s condition
was flipped for the third release running, and an overlay was titled off
the verb's spec on a pronoun card.

**So the editor is four editors over one draft.** Each is a list of blocks
in an order, over the draft it is handed, and asks nothing about what kind
of card it is drawing; the shell chooses which of the four to draw, and
that choice is the one place the kinds are told apart. The blocks —
`KindBlock`, `FormBlock`, `BlanksBlock`, `TurnBlock` and the rest — are the
framed sections a teacher already saw, cut at the seams they already had.

**The draft lives above the editors, in two hooks called unconditionally.**
A new card can be turned from a word into a conversation and back, or from
a word into a verb and back, and what was typed the first time must still
be there the second — the "put aside — N boxes" warning depends on the
off-screen table still being held. When all of this was one component's
`useState`s that was free. Letting each editor own its state would have
meant escrowing it on unmount, which is exactly the kind of cleverness the
bugs came from; so the shell calls `useWordDraft` and `useSceneDraft`
whichever editor is showing, and the editors draw. What is *not* kept
across a switch is transient widget state — an open keypad, an open grammar
panel, an answer row added and left empty — because the blocks now remount.
Accepted, and said in a comment: the old fixed layout kept those open only
by keeping every kind's blocks on one screen at once.

**Three word editors, not one with a switch.** The attached-pronoun editor
differs from the word editor by a table inside each form block and one line
of microcopy, and a `table?` render-prop on `WordEditor` would have been
the boolean back under another name. It is its own short component that
lists the same blocks, so the shell's choice stays the only switch and the
name is something a test, the gallery and a grep can point at.

**What moved, and what it fixed on the way.** The editor family — the
editor, accepted answers, a form's recordings, the verb table, the deck and
blank pickers, `shapeOf` and `formsOffered` (which the entries at
*The editor's three kinds* and *A table is a table* name as living in
`spaces.tsx`) — is in `card-editor.tsx`, byte for byte first and cut up
after, each step checked against a DOM snapshot of the editor at seven
points. Cutting it exposed that any card with a cell was being seeded with
a verb's dictionary form, which opened a saved attached-pronoun card on the
verb table and dropped its pronouns on save; that shipped as 0.132 on its
own, before the split.

---

## A form kept without being asked about

**15 September 2026** · `ask` in `src/types.ts`, `isAsked` in
`src/scheduler.ts`, `askParts`/`AskBlock` in `src/card-editor.tsx`

A card is a word and a pile of forms of it, and every one of them was
drilled. The only way to stop any of it being drilled was to delete it —
which took its recordings, and every student's progress on it, with it. The
entry on verb tables above says as much in passing: a saved verb is not
offered the change that would drop its table, and "the way out is to empty
the table, which is the same act said honestly". It is honest, and it is
also the only way out of a want that has nothing to do with deleting
anything. A teacher writing a conjugation table out for a class to read is
not asking for twenty-one more questions a day.

**So a form says whether it is asked about, and absent means yes.** One
boolean, on the forms themselves — where a cell is a form, so a table is
covered by writing it on the cells. Nothing had to be rewritten: a card
saved before this carries none, and anything added to a card after it
carries none, so both are asked. It is what `langsOff` does one floor up —
store what is switched *off*, and a thing that arrives later is in play.

**Read in one place, and that place is the ladder.** `laddered` already
says which keys a form climbs with, and already returns nothing for a cell
of a row nobody has reached. A form switched off returns nothing there for
the same reason, which buys the whole of the rest for free: no question
dealt, no level outstanding on the progress screen, nothing counted
towards how mature the card is, and every state it had still sitting there
for the day it is switched back on. The alternative — a second gate inside
the session builder — would have had the screen and the scheduler
disagreeing about what was left to do, which is the bug that ladder was
built to make impossible.

**The teacher is asked about parts, and the parts are not stored.** What
the section lists is the card's word, each further form, the pronouns on
the end of each of them, the conjugations — which is what a teacher can
see on screen, and is a grouping of forms and nothing more. Storing the
grouping as well would be a second answer to what a card is made of, which
is the thing this codebase keeps having to remove. So `askParts` derives
the lines from the draft and `setAskPart` writes the answer onto the forms
each line covers.

Two of them cover more than they look like. Where a language cites a cell
as the dictionary form, the card's own word *is* that cell — one word in
two places — so the line about the word writes both and they cannot come
apart. And a form's table of pronouns follows the form off: those wait on
the word they are on the end of being known, so under a form nobody is
asked about they could never open, and a tick that does nothing is worse
than no tick. Not back on with it, though. What is asked about is the
teacher's to say, and a table that switched itself on would be the app
answering for them.

**What it cost.** A field on the wire, and a third thing in the
neighbourhood of `drill` — which is about the whole card being a value
rather than something to learn, and stays exactly what it was. The line
between them is that `drill` is a fact about the card and `ask` is a fact
about one form of it; a card with every form switched off is not a value,
it is a card with nothing to ask, and the section says so in those words
rather than pretending the two are the same. And `isDrillable` had to stop
asking the card's own word alone — a verb whose table is the lesson and
whose dictionary form is there to be read would otherwise have vanished
from the list of what can be practised while its forms were being
practised. It qualifies through its units now, the way a conversation
always has.

**What is left out.** Switching an *exercise* off on a card. Which
exercises a form is asked is answered twice already — by the ladder, which
opens them in order, and by the learner's own settings — and a third
answer on the card would be somewhere for the three to disagree. The
parts are forms, which is what the card is made of.

---

## What a word is, the teacher says

**15 September 2026** · `WORD_CATEGORIES` and `categoriesOf` in
`src/languages.ts`, `categoryChoices`/`tableFor`/`initialCategory` in
`src/card-editor.tsx`, `category` on the card

Two entries above rest on the same claim: nothing stored says "verb". *The
editor's three kinds are not the four stored kinds* and *A table is a table*
both say a card's shape is derived — a verb card is one whose forms carry
cells in the verb's rows, and the editor reads that off the rows rather than
off a label.

Deriving it was right about the table and wrong about the card. The rows a
cell sits in say which table it is; they do not say what the word is, and
the editor needed that second answer to know what to offer. So it guessed,
and the guess was "has it got cells, and in whose rows" — which is how a
saved word with pronouns on its end opened as a verb, had its pronouns put
aside, and lost them on the next save (0.132). A card carrying nothing yet
could not be guessed at all, so the teacher was asked a question in the
app's own vocabulary instead: *Just this word · A verb · Attached
pronouns*, which is a question about machinery.

**So a card says what kind of word it is, and the table follows.** Noun,
verb, adjective, preposition, pronoun, name, number, or something else —
the language pack's own list, because parts of speech are a language's
answer and not this app's. A noun and a preposition take the pronouns on
their end; a verb has its persons and tenses; the rest are the word and
whatever forms the teacher writes.

**What is still derived, and deliberately.** The table. `verbs.ts` is
untouched: a cell belongs to whichever table declares its row, `hasCells`
reads that, and nothing in the scheduler, the session or the server has
learnt a new word. The category decides only what the *editor* offers. That
line matters — it is what keeps this one field from becoming a second
source of truth about content that already says what it is.

**And nothing about drilling reads it.** It would have been easy to make a
name un-drilled by category, or to let the category pick which blank a card
fills. Both are real and both are later: `drill` and `fills` are the
teacher's answers today, and changing what they mean in the same release
that introduces the field would be two changes wearing one coat.

**Why one noun rather than two.** "A noun with pronouns" and "a noun
without" is one part of speech asked as two, and the difference is already
visible: the table is either filled in or it is not. A noun in a language
that attaches nothing — Huế — is a noun with no table under it, which is
what a category naming a table its pack has not got means.

**It sits beside `kind`, which is a different question.** Word, phrase and
sentence are read off the text and always were: how long a card's words
are is not something a teacher should have to declare, and it decides
things about exercises that a part of speech does not. The category is the
one thing about a card no amount of reading the script will tell you.

**What it costs.** A card written before the question carries no answer.
The editor works one out from what the card holds — a verb's table makes it
a verb, pronouns make it a noun — and shows it *selected* rather than
storing it quietly, so a teacher opening an old card sees what it looks
like and can say otherwise. Nothing is written until they save. A card
whose table already has something in it is still told what it is rather
than offered the change, which is 0.120's rule unchanged: the table is the
content, and offering to swap it is offering to throw it away.

---

## A card is its forms

**15 September 2026** · `src/cards.ts`, `Item`/`Card` in `src/types.ts`,
`liftItem` in `src/ArabicTrainer.tsx`, `forms` on the stored card and on the
wire

A card was a form with a list of other forms beside it: its own word lived
on the card, and its alternates in `subs`. Two shapes for one kind of
thing, and the seam between them was written out by hand wherever anybody
wanted the whole list — `[card, ...subs]` in one place, a push then a loop
in another, a filter over `subs` in a third. 0.136 put one door in front of
that (`formsOf`); this moves the stored shape to what every reader already
believed.

**Why it was worth moving rather than leaving the door in place.** The
duplication was not in the walking, it was in the *describing*. Every fact
that belongs to a form had to be declared twice — once as a field of the
card, once inside `subs` — and the two drifted every time: a sub-form had
no id until 0.131, `ask` needed a card-level answer beside the per-form
one, and a cell of a pronoun table had to invent `of` to say "I belong to
the card's own word". One list means one description, so the next per-form
field is written once.

**Lift on read, not a migration.** `formsOf` reads a card written the old
way as the list it always meant, and `liftItem` writes the new shape back
the first time a document is loaded. A card from a course, a card synced
from a device on an older build and a card in an exported file all come
through the same door. Nothing is rewritten on the server: the whitelist
stores one `forms` list, and a client too old to read it is not supported —
the app updates itself, and holding a second shape on disk for builds
nobody is running is the cost this whole change exists to remove.

**What had to be decided rather than translated.** Three questions used to
be answered by the card and the form being the same object:

- *Which language is this form in?* The card carries it. Every builder of
  an item — the course reader, the editor, the document lift — stamps it
  onto each form, which is what `Form.lang` always said and was only true
  of the lead one by accident. A sub-form of a Vietnamese card used to be
  read in whichever language the app happened to be set to.
- *Is this card a conversation?* `isDialog` reads the turns, and a form
  carries none. The whole-scene questions — read it through, put it back in
  order — are asked of the scene's own word, and the dialog index says so:
  it places that word at `WHOLE_SCENE`, beside the turns it places at their
  own numbers. One question ("where does this unit stand in its scene"),
  one answer shape.
- *Has this card a hole in it?* `slotsOf` and `valueOf` read the card's own
  word, so "is this a frame" and "what does this card lend a blank" are
  answered the same whether a card or a form is handed in. A plain form is
  its own lead, which is what makes that work.

**What it costs.** `leadOf` allocates on a card written the old way, and
`slotsOf` and `valueOf` now ask it on every call — measured against the
smoke harness and lost in the noise, and the alternative was a second
argument on a dozen functions. The bigger cost is the one above: three
facts that used to be free now have to be carried deliberately, and a
fourth of its kind will too. That is the honest price of the card and the
form being different things, which they are.

---

## What a card says it is, is what it fills

**15 September 2026** · `fillsOf` and `lentBy` in `src/variables.ts`,
`ownSlot` in `src/verbs.ts`, the `valueIndex` and `valueReach` memos in
`src/ArabicTrainer.tsx`, `SentenceEditor` in `src/card-editor.tsx`

A blank used to be named on both sides: a card wrote `{{name}}` in its
words, and every card that could fill it carried the word "name" in
`fills`. That is right for a hole with a particular sort of thing in it and
wrong for nearly everything else, and it is the reason `{{word}}` exists at
all — naming every word in a deck one at a time is filing rather than
teaching. 0.137 had the teacher say what kind of word each card is. This
release reads that answer as the second half of the same sentence: **a
blank named after a kind of word is filled by the cards that say they are
one.**

**Why the category and not a new field.** The alternative was a "what can
this fill" list on every card, which is the `fills` field again with more
boxes. The category is already the teacher's answer to a question they were
already asked, and 0.137's own entry named this as the change it was
deliberately not making yet ("it would have been easy to let the category
pick which blank a card fills — that is real and it is later"). Later is
here, and nothing about `fills` or `drill` has changed meaning: a card that
exists only to fill a hole still says so, and still belongs to no deck.

**variables.ts still knows no language.** It matches a slot name against the
card's `category` string and never asks what categories exist. A pack that
declares none fills none; a teacher whose pack has no `noun` may still name
a blank `noun` and write the cards that fill it, exactly as before. Which
names a language has is the pack's business, here as everywhere.

**Every form lends, each under its own name.** A card is its forms (0.138),
and every one of them is a word a sentence could be about — the plural, one
cell of a verb's table. They lend under the *form's* id rather than the
card's, which is what makes the gating right: how far a learner has climbed
is a fact about a form, and so is a frame's record of having met one. The
card's own word keeps the card's id where the form carries none, so every
record already written still points at the same thing and nothing had to be
migrated. A form the teacher keeps without asking about lends nothing: it
has no ladder to read, so a hole filled with it would hold a word nobody is
ever taught.

**`{{verb}}` means two things, and the form says which.** On a verb card's
own sentence — a row and no column — it is the card's own place, filled
from the table below it by whatever fills the subject. Anywhere else it is
an ordinary blank named after a kind of word. That was decided by `ownSlot`
rather than by a flag because the two readings differ by a fact the form
already carries, and the alternative was a sentence card that could name
every kind of word its language has except the one a sentence most needs.

**A sentence is read off the card, not stored.** The braces are in the text,
so "has this card a blank in it" is a reading rather than a guess — which is
what separates it from the table, where two tables that look alike had to be
asked about (0.137). Nothing is stored saying "sentence"; a card that loses
its last blank is a phrase again. The editor's third answer is a choice
about which editor you get, and a sentence saves no category, because a
sentence is not a part of speech and a card claiming to be one would be
offering to fill a hole.

**What it costs.**

- **Pools got bigger.** A blank now draws on every form of every card of
  that kind, so which value a given asking lands on has moved. The rotation
  is still an odometer over a list in the order the cards were written, so
  it is still the same sentence for the same count — but it is not the same
  sentence it was before this release. Nothing is lost by that; it is
  written down because it looks like a bug the first time somebody notices.
- **A blank is filled from what the student already has.** The server sends
  a teacher's `fills` cards with any deck whose phrases leave a hole of
  that name, and that was deliberately *not* extended to categories. A noun
  is a card in its own right and belongs to a deck; bundling a teacher's
  whole noun library onto a student because one sentence says `{{noun}}`
  would make a deck mean nothing. The cost is a sentence that cannot be
  asked until the words reach the student, which the editor reports as the
  blank having nothing to fill it.
- **A card with a blank fills nothing at all now,** where before a frame
  carrying `fills` still stood in other cards' holes. That was the
  documented intent and the undocumented exception; the exception is gone.

---

## A language declares its tables by name

**16 September 2026** · `tables` on the pack and `gate`/`perForm`/`label`
on `VerbSpec` in `src/types.ts`; `tablesOf`/`specOf`/`dimsFor`/`agreementOf`
in `src/languages.ts`; `quietUnits`/`easedUnits` in `src/ArabicTrainer.tsx`;
`tableFor`/`storedFormsOf`/`initialCategory`/`askParts` and `TableEditor`
in `src/card-editor.tsx`; `GRAMMAR.human`

*A table is a table* said a verb's table is sub-forms seen through two
axes, and everything downstream took a second table without being told.
What stayed named was the **registry**: two fields on the pack, a closed
union on the category, two accessors, and fourteen places in the editor
that asked *which accessor* a spec came from. A third table would have been
a third field, a third accessor and a third branch at each — and the owner
had just pointed out that six of the eight kinds of word bought nothing.

**So the pack declares its tables by name**, and a table says the two
things about itself that are not its rows and columns: what its cells wait
on (the row above, or the word) and whether every form carries one or the
card does. The gating rules did not change a line; which rule applies is
read off the table, and the loop over them is one loop. `verbOf` and
`attachedOf` stay, because two callers genuinely want *the verb table by
name* — a verb's own sentence, and the dictionary form — and a name is what
they were asking for all along.

**Editors stay separate.** The fourth is a list of blocks like the other
three, chosen by two facts on the spec, and the choice still lives in the
shell. `VerbBlock` became `TableBlock` because it draws any table the card
carries; the verb's editor differs from the new one by a name to list it
under, which is the citation's business and nobody else's.

**Number's table is not the adjective's with a cell left blank.** The
reason is the picks, not the blank: the noun a number counts is plural, so
an agreement table's plural column would fire on every counted noun and
select a cell nobody fills. A number's column picks on gender alone. And
Hebrew's agreement table is not Arabic's — feminine, masculine plural and
feminine plural — which is itself the argument for a registry where each
pack declares its own columns.

**Fields per kind are display only.** Each category lists the axes it is
asked about, within the pack's own list, so the shared category list can
name an axis and Huế, which has none, is untouched. Storage stays wide:
`dimValues`, `grammarFields` and the server whitelist walk every axis, so
nothing saved changes meaning and a value written before the kinds narrowed
is kept. A name keeps its number as well as its gender because the verb
beside it reads both to choose *he* or *she*; a name with no number would
silently stop agreeing.

**Person or thing is an axis that never labels anything.** It exists for
one rule — a plural of things takes the feminine singular adjective — and
is asked only of nouns. It would have printed "thing" on every noun's tag,
so an axis may now carry its own short forms, and this one's are empty.

**What it costs.** One more question on every noun card. One checklist
label reworded ("Its attached pronouns"). And the reason the next release
exists: an adjective's cells now lend themselves into `{{adjective}}` by
turn like any other form, so a sentence can put كبيرة beside كتاب until
agreement is built on the table this release declared.

---

## An agreeing card lends its word, and the sentence picks the form

**16 September 2026** · `agreedValue`/`agreeWith`/`picksOf` in
`src/verbs.ts`, `lendsForm` in `src/languages.ts`, the `lends` predicate on
`lentBy`/`valuesFor` in `src/variables.ts`, `VALUE_OWNER` and `agreeTook`
in `src/ArabicTrainer.tsx`

0.139 had every form of a card lend itself into a blank, by turn. For a
plural beside its singular that is right: both are words a sentence could
be about. For an adjective it is wrong twice over — كبيرة is not a word
"{{adjective}}" could be about, it is what كبير becomes beside a feminine
noun — and a table declared in 0.140 for exactly that purpose was being
read as three unrelated words.

**So a card whose forms agree lends its own word only, and the sentence
goes back to the card for the form.** Which cards those are is
`agreementOf`: a kind of word whose table has one row and a column that
picks. The pool stays language-blind — `lentBy` takes a predicate and
never asks why — and the one predicate, `lendsForm`, is read by the
session, the teacher's preview and the teaching space, so the three cannot
disagree about which words are in a hole.

**The rule is the verb's, with two additions.** A column picks on the
filler's grammar, most specific wins, as `personFor` has always done. A
column may now be called for by more than one kind of filler, because
Arabic's feminine adjective is called for by a feminine singular noun *and*
by a plural of things, which no single set of values names — so `picks` is
one record or several, each matched on its own. And "no column picks" is
the word itself: a masculine singular noun wants كبير, which is the word,
where a verb's own sentence had no such case because its own word is a
cell.

**What it agrees with is the first other blank.** The same rule as the
verb's subject, and for the same reason: the teacher who wrote the sentence
already said which came first. "{{noun}} {{adjective}}" needs nothing more
said.

**A blank cell asks nobody.** A column that picks a cell the teacher left
empty leaves the sentence unfilled, the way a verb's own sentence is left
when its table has no such form — and for the same reason: nothing to ask
and nothing to invent, and an unfilled hole on screen is a bug somebody
notices rather than a wrong form somebody learns.

**A verb from the pool still cannot agree.** Only a one-row table supplies
its own row; a verb's three rows need a sentence to say which, and a
sentence card has nowhere to say it. Its forms go on taking turns into
`{{verb}}`, and the changelog says so rather than letting it look fixed.
The honest fix is a later "a sentence says when", which is a fact on the
sentence card and a different entry.

**What it costs.** The owner index is a second map filled in the walk that
already fills `VALUE_REACH`, keyed the same way. Which sentence a given
count lands on moved for adjective and number cards, once, because their
pools shrank to the word. And `fillableAt` cannot foresee a blank cell, so
a sentence may be dealt and then left unfilled — the gap the verb's own
sentence already has, now shared.

---

## "Too easy" writes the ladder directly, once, on the form that was asked

**16 September 2026** · `liftLevel`/`hasLevelAbove` in `src/scheduler.ts`,
`liftCurrent` and `easedFor` in `src/ArabicTrainer.tsx`, the `lifts` mark
on `FLAG_KINDS` in `src/shared.tsx`

A learner who already knows a word had no way past the days of exercises
the ladder deals them. The fourth flag is that way, and three choices
about it were not obvious.

**It is not a report.** The other three flags are sent to the teacher, and
this one is not: it is the learner's own shortcut, it needs no account, and
the server never sees the kind. Putting it in the flag menu is a choice
about where a learner looks for "this question was wrong for me", not about
what happens next. The owner chose this over reporting it.

**It moves the form that was asked, not the card.** A card's ladder is
climbed form by form — the plural and each cell of a table have their own —
and a learner who finds the singular easy has said nothing about a plural
they have not met. The whole-card reading would have skipped it.

**It writes the states directly, not through the grader.** The grader's
"easy" would have done for a new form, but it pushes a form already in
review far past where it was, and it moves the count of right answers —
which is what rotates a card's spellings and blanks — for questions never
answered. The rule instead: the bar of the *next* level, applied to every
key below it (which is how a level opens, and why climbing from three
re-raises one and two), the smallest interval that meets it, and nothing
touched that is already there. At the top there is no next level, so the
form is counted as mastered throughout.

**Done on Send, and the grading on Continue then skips that form.** The
message under the button says it has happened, so it has to have. The
grading remembers *which question* was lifted — the question object, not a
yes — because a session left without pressing Continue would otherwise
carry a yes into the next session and swallow its first answer, which it
did, in the smoke walk, before it was a question.

**What it costs.** A learner who flags a hard card as easy has skipped a
level of it and meets it again at the next; the flag is deliberately not
behind a confirmation. And a trial records nothing, as before.

---

## The shape of a session is fixed, and Advanced is gone

**15 September 2026** · `SESSION_SIZE`, `PER_UNIT`, `MAX_UNITS_PER_FAMILY`,
`NEW_PER_SESSION` and `RETIRED_SETTINGS` in `src/ArabicTrainer.tsx`,
`marking` in `src/languages.ts`

The owner asked why the same cards kept coming round in practice. Most of
the answer was not a bug: an eighteen-question session was six cards asked
three ways each, the similar-cards grouping picked those six to be as alike
as the due list allowed, and a card that lays out forms — a verb, a word
with pronouns on the end — brought four of them, which made a session of
verbs two words and eighteen questions about them. All three were settings,
all three were on by default, and the answer was to remove the settings.

**A control over how well the app teaches is not a setting.** The Advanced
disclosure said "the defaults are sensible — open this only if you want to
change them", which is the panel admitting what it was. If the defaults are
sensible they are the app; if they are not, the fix is a better default.
What made it worth deleting rather than tidying is that a learner cannot
evaluate these: nothing on the screen connects "Exercises per form — 3" to
"you will see nine words tonight rather than six", so the slider asks a
question its reader has no way to answer. The same reasoning took the
marking leniencies — whether a missing haraka is a mistake is a fact about
Arabic, and the packs now state it in `marking` — and the hints switch,
which was a way to learn less without being told.

**The values are not the old defaults.** Freezing them would have shipped
the complaint permanently and taken away the one workaround. Two ways per
form instead of three, two forms per card instead of four, no grouping. An
ordinary session is nine words rather than six; a session of verbs is five
rather than two.

**Stored values are dropped, not honoured.** `RETIRED_SETTINGS` strips them
on load and on import. Keeping them would have been the cheaper change and
would have meant a learner who once set harakat to "must be typed" carrying
that for ever with nothing on any screen to say so — a hidden setting is
worse than either answer to it.

**What it costs.** Three things are no longer possible: a longer or shorter
session, practising with an exercise type switched off, and stricter
marking. The first two have a partial answer already in Build a session,
which chooses cards, a mode and a length by hand. The third has none, and
if a teacher ever needs it the place for it is the course rather than the
learner's own settings — it is a judgement about the material.

Not done here, and still true: a question answered wrong is re-asked as the
identical question appended to the end of the session, outside the pass
that spaces a session out, so two misses on one card land back to back.

---

## A learner can ask for a card, and the mark is theirs

**16 September 2026** · `priority` on the card in `src/types.ts`, `isUrgent`
and `setPriority` in `src/ArabicTrainer.tsx`, `foldCourses` in
`src/shared.tsx`

The schedule decides what a learner practises, which is the point of the
app and is also occasionally wrong about them: the word they need for
Tuesday, the one they keep fumbling in conversation, the one the lesson was
about. High priority is the one override, and three things about it were
not obvious.

**It is a flag the learner clears, not one that clears itself.** The
alternatives were "until it has been practised", which makes it a bump
rather than a priority, and "until it has been got right", which is tidier
and quietly decides on the learner's behalf when they are done with a word.
The owner chose the standing mark. The cost is real and is the reason this
is written down: mark thirty cards and every session is those thirty until
they are unmarked. What makes that acceptable is that it is visible — the
star is on every tile in the card list — and one tap to undo.

**It outranks the rules that hold new cards back.** A card nobody has met
is normally rationed, by the three-a-session limit and by the pause when
ten cards are already being fought. Both of those are the app protecting
somebody from more than they can hold, and neither is worth saying to a
learner who has just pointed at a card. One card, chosen on purpose.

**A course card's lock does not apply to it.** Cards come from courses and
a course card is locked, which is the app saying the wording belongs to the
teacher. What a learner wants to practise is not the wording, so this is
written straight rather than through the editor's patch — and `foldCourses`
has to carry it over a refresh by name, because that takes the teacher's
card whole and would otherwise wipe every mark on the device every
forty-five seconds.

**What it costs.** A marked card is in every session, so the rest of the
deck waits. There is no list of what is marked other than the card list
itself, and no way to clear them all at once; if that turns out to be
wanted, the card list is where it goes.

---

## A missed question rejoins the queue rather than being pushed onto it

**16 September 2026** · `requeueMissed` and `varyTypes` in
`src/ArabicTrainer.tsx`, `tests/session.test.mjs`

A session is spaced out when it is built — no two questions running about
the same card — and a question answered wrong was appended to the end of it
afterwards, which skipped that pass. Miss both questions about one word and
the session finished by asking about that word twice in a row.

**The fix is the pass, not the place.** The retry still goes to the back of
what is left, and that was always right: the gap is then the size of the
rest of the sitting, which is a retest rather than a copy of an answer
still on the screen, and it scales by itself — fifteen questions in a long
session, three in a short one. It now looks for a slot clear of the card's
own questions on both sides, forward from the back.

An intermediate version put it a fixed three questions ahead and doubled
that on each further miss. It was written, tested and thrown away: with
every answer wrong it took three times as many questions to meet the
material once, which the smoke walk caught by running out of turns before
it had been asked half the exercises in the deck. A learner who is
struggling is exactly who should not be made to grind the first three cards
before seeing the fourth.

**Where there is nothing to stand between, it stands next to itself.** The
last question of a session, missed, is asked again immediately. Dropping it
was tried and is worse: a session of one question would end the moment it
was got wrong, having taught nothing, and Ultimate promises in as many
words to repeat what you miss until you have it right.

**The spacing pass now changes the word before the question.** Where it
could not have both, it used to keep the card and change the exercise type.
Two words in a row asked the same way is barely a texture; the same word
twice running is what a learner writes in to complain about.

**What it costs.** Both functions are exported solely so they can be
tested, which is how the second of these was found — the first attempt
passed every test that was written before it and failed one written after.

---

## A reader that agrees with its fixtures and not with the disk

**16 September 2026** · `initialForms`/`initialCells` in
`src/card-editor.tsx`, `foldForms`/`foldCourses` in `src/shared.tsx`,
`liftStates` in `src/ArabicTrainer.tsx`, `RETIRED_CARD_FIELDS` and
`clipsOfCard` in `server/api/courses.js`

*A card is its forms* moved the stored shape to one list and said the lift
on read was what made that safe: `formsOf` reads a card written the old
way as the list it always meant, so "nothing else in the app knows there
were ever two shapes." That was true of everything that asked `formsOf`.
Five readers did not ask, and the entry's own confidence is why nobody
looked: they went on reading fields that nothing had written since.

**The editor was the worst of them.** `initialForms` built its first block
from `card.ar`, `card.clips`, `card.ask` — the card's own word, where it
lived until 0.138. The server had stopped writing there, so a card saved
since opened blank; and because a save spread the stored record under the
new fields without clearing the old ones, a card written *before* 0.138 kept
a stale copy of its word for ever and opened on that. Either way the next
save wrote the wrong thing back over the right one.

**What made all five invisible is the same thing.** Every fixture in the
suite was written in the pre-0.138 shape — `{ ar, en, subs }` — and every
reader of a card reads that shape as the new one without complaint. So the
readers agreed with the fixtures and the fixtures disagreed with the disk,
and 514 tests passed. Tolerance at the boundary is right (a card is
somebody's work, and half of it read is worth more than an exception), and
it is exactly what turns a wrong reading into a silent one. **A tolerant
reader needs a round trip, not more fixtures.** There is one now, in
`tests/cards.test.mjs`: a card in the shape the server stores goes to a
device, through the fold a refresh makes, into the editor and out again,
and every field is checked at the far end. It fails on four of the five.

**The old shape is cleared on save rather than left underneath.**
`RETIRED_CARD_FIELDS` is a written-out list, not a derived one: these are
the fields that stopped belonging to a card, and the next field to stop
belonging to one belongs beside them. Keeping both shapes was never
decided — it was what spreading `existing` did — and the cost was a stale
copy of every old card's word on disk and on every wire payload, with a
reader free to pick the wrong half.

**The fold has to name what it keeps, and that is a bad shape.**
`foldCourses` takes the teacher's card whole and copies the learner's own
facts back onto it one at a time — the schedules, the priority mark, and
now the conversation's turns and each frame's record of the words it has
met. Anything not named is wiped, on a poll that runs every forty-five
seconds. Two of the four were missing and it took an audit to see, because
nothing fails: the card is still there and still correct, and only the
progress is gone. The honest fix is the other way round — start from what
the learner has and take the teacher's *wording* — and it is not this
release: the wording is spread across a dozen fields and the card-level
facts are three. Written down so the next person to add a per-learner
field knows it has to be named, and that the shape is upside down.

**`met` merges rather than being taken.** It is a high-water mark, so `max`
is the answer whichever side is asked and asking twice changes nothing —
the same rule sync already merges it by. A fold is not a merge, but making
it behave like one costs nothing and removes a question.

**A cell of a table finally has a name.** 0.131 gave forms names because
matching a student's progress to a teacher's forms by position handed
schedules to the wrong words when a form was inserted. A cell is a form,
and it was left out: cells were minted with no `id`, and the editor
rewrote an edited cell onto the *end* of the list on every keystroke — so
correcting one box of a verb's table shifted every box below it by one on
every device holding the card. The fix is a name and an in-place write. The
positional fallback in `foldForms` is what carries the tables that already
exist: an unrecognised name matches by position, which is what it was
written for.

**What a document drops on the way in, it drops for ever.** `liftStates`
walked `TYPES` and the v2 map, which is every key that existed when it was
written. A card accepting two spellings schedules the second under
`ar2en@1`, and that key was not in either list — so it was dropped on load,
after every sync and on every import. The suffix was chosen in 0.99
precisely so that nothing else had to be told about it ("sync goes on
merging state name by name without being told anything"), and the one place
that *does* enumerate keys was missed. Anything that lists what a form may
carry is a second answer to a question the keys already answer, and this
one now filters by `typeOf` instead of listing.

**The ladder belongs to the card, not to the question.** "Too easy" read
`laddered` off the unit being displayed, and a displayed unit has had its
blanks filled in — so a sentence card looked like an ordinary phrase,
claimed the exercises a card with a blank can never be asked, and had a
review state written for one of them while the level it was really on
stayed shut. Everything else that reads a ladder reads the stored form;
this now does too. The general rule is worth stating: **a cast form is for
showing, never for deciding.** It is narrowed to one spelling, one meaning
and no holes, and every one of those is a fact the schedule depends on.

**One gate, two callers.** `askedUnits` is the two gates every reader of a
card's forms shares — a cell behind its row, a form kept without being
asked about — and `drillableUnits` is that plus the two-exercise minimum a
dealt session wants. The manual builder needed the gates without the
minimum and so walked `unitsOf` itself, which is how it came to ask a table
the teacher had switched off. Splitting the function was cheaper than
threading a number through it.

**What the caps cut is now reported rather than inferred.** The server's
whitelist caps everything, and each cap worked in silence: a thirteenth
turn was dropped and the answer said "Saved". `trimmed` is counted by
comparing what arrived against what is stored rather than by repeating the
numbers, so a cap added to the whitelist is reported without being told
about — the numbers stay in one place, which is the condition on which
this is worth having at all.

**And the harness rolls a seeded die.** The smoke walk ran on real
randomness, so it answered a slightly different app on every run; its own
comments record a check that "failed about one run in seven" and was
loosened until it passed. It is seeded now — still varied within a run,
which is a thing the walk checks, and the same sequence on the next one, so
a failure can be reproduced and a flake cannot be mistaken for a fix.
`SMOKE_SEED` takes another. The clock is left real: ids, `created` stamps
and the save debounce all read it, and a frozen one is a different kind of
unreal.

**What is left out.** The structural item the audit put last: dealing,
marking and the load-time lift still live inside the screen file, and
`applyGrade` is still a closure over ten pieces of component state, so the
write path that files a mark against a form has no unit test. Four small
seams were opened here instead — `laddered`, `liftStates`, `merge` and the
two module-level indexes a frame's behaviour depends on — which is enough
to assert the rules this release changed and not enough to call the
question closed.

---

## Marking an answer comes out of the screen

**16 September 2026** · `src/grade.ts`, `contextIndexOf`/`valueIndexOf`/
`valueReachOf`/`installIndexes` and the exported `buildSession` in
`src/ArabicTrainer.tsx`, `tests/grade.test.mjs`, the dealing half of
`tests/session.test.mjs`

The audit above ends with an item it did not do: dealing, marking and the
load-time lift all lived inside the screen file, so the part of the app
that decides what you practise and what you have learnt could not be
tested. This is that item.

**It is the move the scheduler already made.** `scheduler.ts` opens by
saying the spaced-repetition maths lived inside the screen and therefore
had no tests at all — "it could not have any: it was unreachable from a
test, and every function read the clock and the random number generator
straight out of the global scope." Marking was in the same position for the
same reason, one floor up, and the fix is the same: a plain module, no
React, nothing imported from the screen, and the impure things passed in.

**What moved, and what the line is.** `grade.ts` answers three questions —
what an answer counts as (`verdictOf`), what that writes onto one schedule
(`markedState`), and where it goes on the card (`gradeInto`, through
`withMark`). What stayed behind is what is genuinely the screen's: which
of its pieces were on when Continue was pressed, and which words a grid
put up. The component now gathers, asks and applies, and the `persist`
callback is four lines.

`gradeInto` answers **null** where it wrote nothing — every card named
withdrawn, or the one mark being the question a lift already moved — so the
caller leaves the document untouched rather than saving a copy that differs
in nothing. That was a `let any = false` inside the old loop; it is the
return value now, which is the same fact said where a caller can read it.

**Dealing needed a seam, not a move.** `buildSession` was already a plain
function of its arguments. What made it unreachable was the half-dozen
module-level maps it reads — where each word turns up, what fills each
blank and how far the learner has got with it, which cells are behind a
gate — each of which only a render knew how to fill, because each was
worked out inline in a `useMemo`. So the working-out is named
(`contextIndexOf`, `valueIndexOf`, `valueReachOf`, beside the builders that
already had names) and `installIndexes` calls all of them in the order they
depend on each other.

**The memos stay separate.** Collapsing them into one would have been
tidier and is wrong: the context index walks every phrase against every
word it claims to teach, and its dependency list deliberately reads
`settings.language` rather than `settings` so that typing in a box does not
rebuild it. `installIndexes` is a test seam and says so; the render still
installs each map on its own terms, from the same functions.

**What the new tests found.** Two things, both in the tests rather than the
code, which is the honest answer for a move that changed no behaviour.
Asserting that a session of twelve new cards spreads over four of them
fails, because it opens three: that is the room kept for new cards doing
its job, and the assertion was wrong about the app rather than the other
way round. And a frame with a value in the deck is only dealt reliably when
it is the one *new* card among cards that are due — otherwise it competes
for those three places and the test is a coin toss. Both are now written as
what the rules actually say.

**What is still not covered.** The load-time lift is reachable
(`liftStates` and `merge` were exported a release ago) and the two builders
are, but the *wiring* between them is not: nothing asserts that the screen
hands `applyGrade`'s marks the key that was dealt, because that is the
component. A jsdom walk is the only thing that can say it, and one does —
loosely. The gap is narrower than it was and it has not closed.

---

## A sentence credits the words that stood in it

**16 September 2026** · `fillerMarks` and `filled` on `Mark` in
`src/grade.ts`, `fillersIn` and the owner index in
`src/ArabicTrainer.tsx`

*A sentence is a card made of blanks, and the vocabulary fills them* built
the frame and gated which words may stand in it. It never said what
answering one does to those words, and the answer was nothing: the frame
was marked and its fillers were not. So a learner could write a noun
correctly a dozen times inside sentences while the app went on believing
they had never produced it — and the sentence's own record, `met`, is a
high-water mark of *which values it has been asked with*, which is a fact
about the frame rather than progress on the word.

**The grid is the precedent, and two of its three rules carry over.** A
matching grid is the other exercise where one answer is about several
words, and it already says that every word in it is marked in its own
right and that one dealt in to fill it out is credited without its
schedule moving. Both hold here.

**What does not carry over is blame.** A grid knows which pair was
mismatched. A sentence does not: something in "the book is big" was wrong
and nothing says which part, so a wrong answer counts against none of the
words in it. A right answer is unambiguous about every one of them. The
asymmetry is the whole of why this is not simply "mark the fillers too".

**And a sentence cannot open a rung.** The tempting version credits the
filler exactly as the frame was credited, which would let a word graduate
*write it from its meaning* — the strictest question in the app, defined as
having nothing on the screen to go on — on the strength of an answer given
with a whole sentence on the screen. So the schedule moves only where that
word's own was already under way and due. "Under way" is `phase !== "new"`
rather than "has a state": in memory every type carries one, so the
question is whether the word has ever been asked this on its own.

**It is credited on the form that was shown, which is not always the one
that was lent.** An agreeing card lends its own word and the sentence goes
back to the table for the form that agrees, so what stood in the blank is
a cell nothing lent — and the cell has its own schedule. Which meant the
owner index had to answer for every form of a filling card rather than
only the lent ones. The reach map is deliberately untouched by that: which
values a hole may take is read off the pool, and the pool is what a card
lends, so a further key there would be an answer nobody asks for.

**Two things are left out on purpose.** A card the teacher marked as not
practised on its own — a name — is skipped: it has no ladder, so a
schedule written on it is one nothing reads, and `met` on the frame is
exactly the record for that case. And a verb card's own place in its own
sentence is skipped, because that slot is filled from the card's own table
rather than from the deck: the cell's ladder is the table's gate to open,
not something the sentence above it has earned.

**What it cost.** `filled` moved from the question onto the mark. It had
been read once and applied to every mark, which was harmless while the
only multi-mark question was a grid — a grid never contains a frame — and
would have written the sentence's record onto each word it borrowed the
moment this shipped, saying each had been met with itself. One answer
marks several forms and only one of them is the sentence; the mark is
where that belongs.

**Where the gate and the credit meet.** A cell behind its table's gate has
no keys at all, so it is credited for nothing — which is right, and is not
a second rule: `laddered` is the one list every reader goes through. In
practice the two agree, because an adjective whose own word is unmet
cannot fill a blank either. A test holds them together rather than leaving
it to be rediscovered.

---

## An absence is not an instruction

**16 September 2026** · `server/store.js`, `server/api/sync.js`, `src/sync.ts`,
`src/shared.tsx` (`progressOf`, `withProgress`, `foldCourses`)

Fifteen ways a learner's work could be lost, found by an audit of every
path progress travels, came down mostly to one reading. Three places in
the app treated an emptiness as a decision:

- A course refresh that listed fewer cards meant *the teacher withdrew
  them* — so the cards were dropped, tombstoned, and their progress
  destroyed on every device the learner owns. It equally meant *the read
  failed*, *the deck was detached to be reorganised*, or *the enrolment was
  removed by mistake*, and in each of those the loss was total and
  irreversible.
- A stored document the server could not parse meant *nothing has ever
  been synced* — so the device pushed as a first write, was refused because
  a file existed, re-pulled, pushed again, and gave up. Permanently, for
  every device sharing the passphrase.
- A blank schedule meant *nothing to say* — which is true of a card never
  answered and false of a card just reset, and they are written
  identically. The sparse wire that exists to keep documents small left
  both off, so the other side's old schedules survived a reset by seconds.

**The rule now: where the app cannot tell "nothing" from "not known", it
must not act on it.**

**On the server, a failed read fails the request.** The course endpoints
used to swallow an unreadable record and answer with what they could read,
which is the shape of a complete answer with cards missing — and the device
could only read that as a withdrawal. A read that fails is now a 500, and
the device holds what it has.

**Writes are flushed, and one copy back is kept.** The temp-file-and-rename
was right for a process dying and wrong for a host dying: nothing reached
the disk. Each write now fsyncs the file and the directory, and hard-links
the outgoing version aside first. A document that cannot be parsed is
answered from that copy, and if neither is readable the response says so —
`lost: "unreadable"` — which is what lets the device offer to overwrite it
instead of looping.

**On the device, withdrawn work is parked rather than destroyed.** The
schedules and high-water marks of a card that has gone live beside the
document under the card's id, are restored the moment it comes back, and
are pruned on the same two-week schedule as tombstones. The tombstone still
removes the card; it no longer removes the work.

**A reset is dated, and so is a mark.** Three of the facts on a card are
the learner's rather than the teacher's — its schedules, whether they asked
for it, and whether they sent it back to the beginning — and the last two
now carry their own stamps rather than riding on the card's. The merge
reads schedules against the later reset and drops anything older, and takes
the mark from whichever side spoke about it last. Before this the card's own
`updated` decided, and every graded answer stamps it, so the device that
merely *answered* a card was almost always the later writer and dropped
what the other one had just said.

**What it cost.**

- **Two files per document on the server rather than one**, and an fsync
  per write. The write was never on a hot path — it is one request every
  few minutes per learner — and the previous copy is the only thing
  standing between a bad write and total loss.
- **The drawer of parked work grows the document.** Only forms with real
  progress go in, and only for cards that have actually gone, so in
  ordinary use it is empty; a course detached for a fortnight is the case
  it exists for, and it ages out on its own.
- **A reset now sends something rather than nothing.** The stamp is one
  number on the card, which is the cheap half of the alternative: sending
  every blank schedule stamped "now" would be correct too, and would cost
  the document size the sparse wire exists to save.
- **`allowEmpty` is a flag the client sets**, which is a protocol asking a
  client to say it means it. The server refuses a write that drops a
  populated collection to nothing without it. A learner deleting their own
  cards is the one case that legitimately empties a document, and it says
  so by sending the tombstones that prove it.

**What was left alone, deliberately.** Every merge is still last-writer-wins
on the device's own clock, so a device whose clock is badly wrong still
loses: fixing it means a logical clock per device, which is a different
design, and the failure is rare and visible in a way silent deletion is
not. And the server's write lock is still in memory — correct for the one
process on one volume that runs today, and the honest boundary to note
rather than to build a distributed lock nothing yet needs.

---

## Offline is a state the app is in, not a request that failed

**16 September 2026** · `src/net.ts`, `src/outbox.ts`, `src/shared.tsx`
(`useLiveRefresh`, `rememberSpace`, `useInstallOffer`), `src/ArabicTrainer.tsx`
(`typeAllowedNow`, `loadMaterial`), `src/sync.ts` (`docSize`)

An audit of the app against its own objective — offline-first — found the
learner's loop genuinely sound and the edges online-only. The shell is
precached whole, the document is on the device, practice is pure and
local, and sync merges rather than overwrites. What was missing was one
fact: *the app never knew it was offline*.

Everything followed from that. `navigator.onLine` was read in exactly one
place, to word one error message. So a failed request was the only
vocabulary the app had, and every offline moment had to borrow it: the
corner dot went red, the line beside it said "Offline — will retry" for
causes that would never clear, the polls went on firing every forty-five
seconds into nothing, and a listening question was dealt with a recording
that could not be fetched.

**The state is held in one place and read two ways.** `net.ts` is the whole
of it: a plain function for the module-level helpers that decide what a
session may ask, and a subscription for the components that show it. It
says *offline* with confidence and never promises that a request will
succeed — `navigator.onLine` is famously generous, so false means "do not
bother" and true means "worth trying", which is all any caller needs.

**What follows from knowing:** the polls stop and resume on the event
rather than on a timer; a sync is not attempted and does not report a
failure it did not have; a form whose recordings are elsewhere is treated
exactly as one whose listening exercises are paused, which is a mechanism
that already existed; and the menu line says which failure it was, from a
reason that was already being recorded and read by nobody.

**An absence is still not an instruction** — the rule from the last audit
applies here too, and twice. A course refresh that *fails* no longer counts
as having been told there are no courses, so an enrolled student is no
longer invited to join one. And "which recordings are on this device" is
null until somebody looks, because reading "not asked yet" as "none here"
would silence a card that is in fact ready.

**One queue for work that could not be sent.** `outbox.ts` is a small
durable list, used by reported problems and by a teacher's unsent cards.
Deliberately one rather than two: a second copy of "keep it, try again
later" is a second set of bugs about when to stop trying. The rule that
makes replay safe is that only a request which *never reached the server*
is kept — the server cannot have half-done something it never heard about
— so a refusal is dropped rather than asked again for ever, and the caller
decides which it was, because only the caller knows what its own errors
mean.

**What it cost.**

- **A third thing kept on the device**, beside the document and the
  recordings: the courses, the spaces, and the queue. All of it shares one
  small store with the document, which is why `docSize` now measures
  against that ceiling too — in UTF-16 units, because that is what the
  store counts, where the server counts bytes. The same Arabic document
  sits nearer one limit and further from the other, so both have to be
  asked.
- **A stored version is a claim about the document.** Handing the last
  material version to the launch check is what makes that check cheap, and
  it is only true while the cards it describes are still here. An import or
  a reset makes a liar of it, and the answer would be a student whose
  material never arrives — so the seeding asks the document first.
- **A replayed card save could duplicate**, if a request that threw had in
  fact reached the server. It cannot today: the client throws `offline`
  only when the fetch itself failed. Client-minted card ids would close it
  for good, and are the price of a fuller outbox — which is why the outbox
  is scoped to the one thing that loses a teacher's typing rather than to
  everything the teaching space does.

**What was left alone, deliberately.** Setting up still needs a connection.
Both ways in are requests, and a local-only start is a product decision
about what an account is for rather than a gap in the code; what changed is
that the first screen now says so instead of promising the opposite. And
the teaching space still writes straight to the server for everything but
a card save: a general replay of every teacher action needs ids the client
mints, and nothing yet asks for it.

---

## Being due orders a session; it does not gate one

**16 September 2026** · `src/scheduler.ts` (`reschedule`),
`src/ArabicTrainer.tsx` (`buildSession`, `countReady`)

The question that started this was how much an offline student can practise.
The answer was: about twenty minutes out of an hour, in bursts, and then
nothing until tomorrow. Traced through, a fresh sixty-card course gives four
minutes of work, seven minutes of silence while those cards come back round,
four times over, and then a wall — no new cards until the ones in hand have
settled, with twenty cards of the course unreachable for the rest of the day.

None of it was caused by being offline. Offline was only where it hurt,
because there is nothing else to do and no way to see why the app has gone
quiet.

**The fault was that `due` did two jobs.** One is ordering: of everything
that could be shown, what matters most. That is the valuable one and it
caused none of the trouble. The other is permission: whether you may
practise at all. That produced every symptom above.

Permission is very hard to justify for an app people open on their own time.
Practising a little early is cheap. An empty screen is not — it costs the
learner who was willing, which is the only kind there is. And it turned away
exactly the wrong person: someone returning after a fortnight meets a pile of
overdue cards and never sees the gate, while the new student working through
a course, and the keen one who has caught up, hit it every time.

**So the due filter is gone and the due *sort* stays**, which it already was
a few lines above it in the same function. A session takes the front of the
list whether that is forty overdue cards or the nearest thing to due.

**What makes that safe is in the scheduler, not the session builder.** A
review interval used to grow by multiplying the interval the card already
had, with no reference to when it was last answered — so a card answered ten
minutes after a month-long gap was set would be pushed out six weeks on the
evidence of a ten-minute memory. Remove the gate without fixing that and a
keen evening empties the next two months.

Now a gap grows from the time actually waited — `min(interval, elapsed)`,
where elapsed is read off the card's own `due` and `interval` and so needs
nothing new stored. Two caps make the whole of the behaviour:

- **Capped above at the interval**, so answering late is worth what
  answering on time is. A collection left for a month is not evidence of a
  month's retention of every card in it. This is also what makes every
  on-time and overdue answer identical to what it was before — the
  regression that mattered most, and the thing the first new test asserts.
- **Floored at the current interval**, so an early answer can never take a
  card backwards. Otherwise drilling something you know well would be
  punished by having it thrown at you all week.

A wrong answer is untouched by any of this: it lapses in full, whenever it
arrives, because forgetting is news wherever it happens.

**The limits on new cards were deliberately left where they are.** Three a
session, none at all once forty are still settling. They answer a different
question — how much can somebody take on — and the project has already
decided once that this is the app's call and not a setting. So extra practice
is more of what a learner holds, never more new words. At the old wall they
can now drill the ten cards in their hands and still get no new ones.

**What it cost.**

- **One test changed rather than added.** A near-miss test drilled the same
  card four times in the same instant and expected four advances. Under the
  new rule that is one second of evidence and rightly moves the card once,
  so it now answers on each due date instead. Its intent — that being nearly
  right over and over still reaches the bar — is unchanged and still
  asserted.
- **`readyCount` had to stop lying.** Every never-seen card reads as ready to
  the scheduler, correctly, since nothing is known about it — so a course of
  sixty new cards reported sixty waiting while the new-card rule would admit
  three, and at the wall the screen said "20 ready" over a button that
  answered "nothing ready". It now counts what is genuinely due plus as many
  new cards as would actually be admitted, which is the promise the number
  was always making.
- **A session reports how much of it was waiting** (`due` on the session), so
  the screen at the end can tell a learner they practised ahead rather than
  implying they got through their schedule. Practising ahead is welcome; it
  is not headway, and the app should not suggest otherwise.

**What was left alone, deliberately.** The hand-built session still sets its
own limits and still advances the schedule, which is now simply consistent
with everything else rather than the one exception. And the `practice: true`
mode — which leaves the schedule completely untouched — stays unused by the
learner's path: it was the obvious lever to reach for here and it is the
wrong one, because work that counts for nothing is not what somebody with a
free hour is asking for.

---

## A new word is earned by learning one

**16 September 2026** · `src/scheduler.ts` (`FRONT_DOOR_CAP`, `IN_HAND_CAP`,
`recognised`, `roomForNew`), `src/ArabicTrainer.tsx` (`handCounts`,
`buildSession`), `tests/pace.test.mjs`

Three rules decided how many new words a learner met, and none of them knew
about the others: three a session, nothing while ten cards were mid-learning,
nothing at all while forty were still settling, and a scan of every exercise on
every card to hold new ones back while a pile was going badly. Measured, they
let a learner who never got anything wrong meet about one new word every four
days. A course of any size was a matter of years.

**Two faults, and the second is the interesting one.**

The first is that an allowance counted in sessions is not an allowance at all.
Ten short sittings in an evening were thirty new words where one long sitting
was three, for the same work. Whatever the right amount of new material is, it
cannot depend on how somebody happened to break up their time.

The second is that a word counted as *being learnt* whenever any exercise on it
was unfinished — including one that opened that morning and had never been
asked. A word climbing its ladder kept falling back into the pool, so it held a
place for its whole climb, the pool never drained, and the cap on it was a wall
rather than a queue.

**So: two pools, and a word enters when one leaves.** The front door is words
the learner cannot yet recognise, which is a four-day gap on the first rung —
the same bar that already opens the level above, so *learnt* means one thing in
this app rather than two. In hand is everything not yet fully settled, at any
height. A word leaves the front door early and goes on climbing against the
second cap without blocking a newcomer behind it. That early release is the
whole difference between this and what it replaces.

Nothing counts sessions and nothing counts days. A day-based allowance was
considered and rejected: it needs a notion of "a day" that survives timezones
and two devices, and it answers a question nobody asked. What a learner has
standing is already the right measure.

**The struggling case falls out rather than needing a rule.** A learner who
keeps forgetting has words that never reach a four-day gap, so those words hold
their places and nothing new arrives. That is what the backlog scan existed
for, and it is now a consequence of the caps instead of a fourth thing to keep
in step.

**The numbers were measured.** The note that used to stand over `phaseCounts`
recorded a simulation, concluded that loosening the caps admitted five more
cards and mastered three fewer, and asked the next reader to measure before
changing anything — and there was nothing left to run. `tests/pace.test.mjs` is
that harness, rebuilt so it survives: it plays out a learner day by day against
the real scheduler and session builder, both of which are pure with the clock
passed in.

Over a hundred and eighty simulated days of one session a day, against the
design this replaces: 64-66 words met against 34-35, and 39-43 learnt properly
against 25-28. Three runs each, because the session shuffle is not seeded.

That earlier finding was right about its own design and does not carry to this
one. Loosening a cap whose release is full maturity piles words up and spreads
a fixed session thinner, which is exactly what it measured. Releasing at
recognition lets them flow instead. The sweep also found where *this* design
turns: past about sixteen at the front door, words mastered in ninety days
starts to fall, and with no cap at all it collapses. Ten and sixty sit below
that, and are worth re-running rather than reasoning about.

**What it cost.**

- **A test changed rather than added.** Three session tests pinned "three a
  session" and two fixtures modelled a full hand with ten-day gaps — which
  under the new reading are words already through the front door. They assert
  the pools now. The intent of each is unchanged.
- **The session no longer decides anything about new words**, which means one
  fewer knob in `buildSession` and one more concept in the scheduler. That is
  the right side for it to live on: how much a learner can take on is a fact
  about the learner, not about the sitting.
- **Sixty in hand is a bigger review load than forty young ever was.** The
  simulation says it is carried, because words leave it faster than they used
  to. It is the number to watch if anything about session size changes.

---

## One slip is a wobble; two is a gap

**16 September 2026** · `src/scheduler.ts` (`holding`, `missedTwice`,
`openTypes`, `reachedLevel`, `standings`)

A single wrong answer used to shut every level above that question on the
word. The screen called it *paused* and explained itself well, but it was a
hair trigger, and the most common way to meet it was a lapse of attention
rather than a gap in knowing.

**Pausing was never a rule.** Nothing in the app decided to pause anything. A
miss moves a question out of review into relearning; a level only opens when
everything below it is in review; so the pause fell out of the two. That is
what made raising the bar delicate. The obvious lever — make a miss less
severe — would have changed how every card in the app is rescheduled, to fix
something that is not about scheduling at all.

**So the softening went into the gate, not the schedule.** `holding` sits
beside `graduated` and `mastered` and is asked only by the three readers that
decide whether a level is open: what may be asked, what the screen shows, and
whether a level has been reached. A miss still returns the question in ten
minutes, still costs the word its ease, still halves the gap. None of that
moved.

**Two running, not two ever.** `hist` — the last six outings, 1 right and 0
wrong — is the only record with an order to it, so two zeros on the end of it
is exactly "wrong, seen again, wrong again". A right answer anywhere in those
two slots clears it. Two misses a month apart are two wobbles, and the rule
should not punish them as a gap.

**The length guard is load bearing.** A document written before `hist` existed
carries an empty one, and `[].every()` is true — so without it every old card
would have read as having just missed twice and paused on the spot. The
trainer's `hasRecentMistake` meets the same case and answers it the same way.

**Grace must forgive without promoting.** This is the part that took the
thinking. Read naively, the rule would let a word that had only ever scraped
into review have its first miss hold open a level it was never good enough
for. So `holding` asks the bar what it makes of the state *but for the lapse*.
At the lower levels, being in relearning proves the question had graduated, so
the grace always applies. At the top, where the bar is a four-day gap and a
miss halves it, a word that has only just got there falls under the bar on its
own merits and still shuts the level.

That is a real limit on "always exactly twice", and it is wider than it first
looks: every miss halves the gap, so a word missed repeatedly — even with
recoveries in between — walks its gap down under four days and then shuts the
top level on a miss that the strike count would have forgiven. Checked by
running it, not by reading it: a ten-day word missed, recovered and missed
again sits at three days and closes the top level.

Taken deliberately all the same. The forgiveness is for the miss, not for the
shrinking, and the alternative — holding a level open for a word that does not
currently hold the gap that level asks for — is worse than the inconsistency.
The lower levels have no such bar and always get the full two.

**What it cost.**

- **Three tests rewritten**, each of which encoded one strike in its fixture.
  Their intent is unchanged; they now miss twice.
- **The lockstep test passed untouched**, which is the evidence that mattered
  most. What the app asks and what the screen shows are the same judgement in
  two places, and a change applied to one and not the other would have shown
  up there across three hundred and seventy-five combinations.
- **A near miss counts as a miss** for this, because `hist` records it as one,
  as every other count in the app does. Near miss then miss is two.
- **`graduated` and `mastered` were left exactly as they were.** `recognised`
  — the front-door cap from 0.154 — and `quietRows` call `mastered` directly
  and need the strict reading. A word you have just missed should still cost a
  place at the front door: that is work in hand.

---

## A card fills a list of blanks, not one

**17 September 2026** · `src/variables.ts` (`fillNames`), `src/card-editor.tsx`,
`server/api/courses.js`

`fills` was one name. That is the right shape for what a value usually is —
Raphael fills `name` and nothing else — and it stops being the right shape the
moment a teacher writes a second frame about the same word. *Marhaba* is a
greeting and a name; a city is a place and a name; a colour is a colour and a
thing that describes. The only way to say so was a second card carrying the
same word, which is the same word learnt twice, with two schedules and two
sets of recordings for it.

It is a list. Every card ever stored carries the one name as a plain string
and is read as the list of one it always meant, so nothing is migrated and no
release has to be taken in order.

**One reader, and the server uses it too.** `fillNames` is the only thing that
answers "what does this card say it fills": it takes either shape, lowers each
name, narrows it to the characters a slot may be named with, drops the
duplicates and caps the count. The server imports it rather than keeping its
own copy of those rules, which is what makes "what the editor draws is what
the server stores" a fact rather than an intention — the old copy lived in the
save handler and had already drifted apart from the client's idea of a name
being lowered.

**Absent when it fills none, not stored empty.** A stored card is built by
spreading a field object over the card as it stood, so a key left out keeps
whatever it used to hold — which would make taking the last name off do
nothing. And an empty array is truthy, so storing one would quietly turn
`if (card.fills)` true on every ordinary card in the app; there are a dozen
such readers and they all mean "is this a value". So the field is written as
`undefined` when the list is empty: JSON drops it on the way to disk, every
reader goes on testing what it always tested, and taking the last name off
still reaches the card.

**What it costs.** `Card.fills` is `string | string[]`, which is a union at
the storage boundary and one more thing a reader could get wrong by reading
the field instead of calling the function. The alternative — migrating every
card on the site in one pass — is a worse trade for a field this small: it
would need a release nobody could roll back past.

---

## The editor's Blanks section is two named halves

**17 September 2026** · `src/card-editor.tsx` (`BlanksBlock`, `BlankChip`)

The section does two opposite jobs: a card that leaves a blank, and a card
that fills somebody else's. They were one block, and only the half that
applied was drawn — so a teacher looking for where a word is offered to other
cards found either an unlabelled button or nothing at all, with no way to tell
which of the two they were looking at.

Both halves are now named and both are always on screen. On a card that leaves
a blank of its own, the second half says why it fills none — a sentence
dropped into somebody else's hole is a sentence with a gap where the point was
— rather than offering a control there is no answer to. A heading became
necessary rather than merely nice the moment a card could fill more than one
blank, because the second half then has a list of its own and two unlabelled
lists in one block is a puzzle.

**Showing beats explaining, and the examples are all three fields.** The
preview of what a student will be asked showed the English alone, which is the
one line of the question a learner is never asked to produce: a preview of an
Arabic frame that shows only "My name is Raphael" is a preview of everything
except the Arabic. Each example is now the sentence in the script, in how it
is said, and in what it means. A field the card does not use is not drawn; a
field whose filler has nothing to put in it keeps the braces standing, exactly
as the question would, which is the teacher's answer about the card they have
written rather than a gap to wonder about.

**One half is a readout and the other is a list, and making them match was
the mistake.** Which blanks a word is offered to, and which holes a card
leaves, look like the same question and are not. What a card fills is nowhere
in its words: it is the teacher's answer, nothing can be read off, and a list
is where they give it. What a card leaves is *written in its own words* — the
braces are in the text — so it is a fact about the card, already decided by
the time the section is drawn.

Two releases went into learning that. 0.160 made the fills half a list on the
screen and left the holes half behind a "+ Blank" menu; the two then read as
the same control in two places, and the first thing asked was whether the
button belonged under the other heading — the right question about two things
that look identical, and the wrong answer, since they do opposite jobs. 0.161
answered it by making both tick lists, which is where the shape broke: the
holes half became every blank in the language with the card's two ticked, so
a checkbox sat beside `{{verb}}` on a card with no verb in it, under a heading
saying *these are the blanks in this card*. Neither the heading nor the tick
was true. Symmetry between the halves was never the goal; what the section had
to do was make the two jobs impossible to confuse, and a readout beside a list
does that better than two lists ever did.

**What it costs.** Putting a blank into a card is typing braces again, and
typing braces into three fields that must agree is exactly the thing a teacher
gets wrong — which is what the button was for in 0.139. The guard that
remains is `slotTrouble`: a card whose English has a hole and whose script has
not cannot be saved, and the editor names the field that is short of one. That
is a worse place to catch it than not being able to make the mistake, and it
is the price of a heading that is true. A control that writes a blank into the
fields can come back, but it belongs beside the fields it writes into, not
under a heading that says what the card already has.

**What is offered is what somebody wrote, not what is not built in.** A card
fills `{{noun}}` by saying it is a noun and `{{word}}` by being a word — see
`fillsOf` — so offering every kind of word the language declares made the
commonest action on this screen a tick that did nothing. Dropping every
category id would have been wrong in the other direction, and this is the part
that took the thinking: Arabic declares `name` as a kind of word *and*
`{{name}}` is the oldest frame in the app, so the one blank everybody actually
uses is a category id. So a blank is offered when some card leaves it or some
card says it fills it, which is what "a blank that exists" has always meant
here — a blank being a name two cards happen to agree on rather than a thing
declared. `{{word}}` is never offered, and a card's own kind is said in one
line beneath the list instead, which is also where "why is `noun` not here?"
gets answered.

**And a blank says what is behind it.** The chip was the blank's name and
nothing else, which is the least of what a teacher wants to know about it:
whether the right words are behind it was answerable only by leaving the card
and reading the whole list. Pointing at one now lists the words that will fill
it, each in the same three fields. It opens on hover, on keyboard focus and on
a tap, because a chip on a phone has no hover and one reached by keyboard has
no pointer; nothing in it can be chosen, so it closes on the way out and takes
nothing with it. Eight words, then a count — `{{word}}` is filled by the whole
vocabulary and a panel that printed all of it would cover the card.

---

## A misspelling is marked in letters the language agrees are letters

**17 September 2026** · `src/spelling.ts`, `letter` on each pack

A wrong answer came back as "Not quite" and the right word underneath. That is
true and nearly useless: on a script a learner is still reading letter by
letter, spotting which of four characters differs is most of the work, and the
part they are least equipped for. One letter is wrong. Saying which is the
difference between a correction and a verdict.

The lining-up is an ordinary edit distance kept as a table so the path can be
walked back out of it — the distance says a word is one letter out, and what
is wanted is *which* letter. The walk prefers the diagonal, so a letter
written in place of another reads as that rather than as one missing and one
too many: the same number of edits, and the first is what happened.

**What counts as a letter is the pack's answer, not the module's.** The
caller hands in `letter`, a fold of one character, and two characters are the
same letter when they fold the same. It is the same fold the pack's own check
measures its skeleton on, and that is the whole design: a mark on the screen
can never contradict the verdict beside it. A word right in its letters and
wrong in its harakat folds identically and gets no highlight — the verdict
already has a sentence for it, and a red letter under that sentence would be
the app arguing with itself. The same holds for a Vietnamese tone, a Hebrew
niqqud, an Arabic space, and a hamza the learner has said they are not being
tested on.

**Two sides, because one of them is often empty.** A letter written in place
of another is marked in both words. A letter *left out* is marked in nothing
the learner wrote — every character of their answer is in the word — so
without the answer's side, the commonest misspelling of all would come back
with no mark at all.

**Nothing is marked when nothing of the answer is there.** Every letter wrong
is a word they did not know rather than a word they misspelt, and painting all
of it says nothing "wrong" has not said. That rule lives in the module and not
in the screen, because it is a fact about the marking and a test can reach it
there.

**What it costs.** The fold is applied one character at a time, which is not
the same thing as normalising the whole string — a normaliser that reorders
marks or collapses a run of spaces does something per-character folding cannot
see. It is used only to decide *which characters are the same letter*, never
to reproduce the comparison, and the verdict stays the pack's; but a pack
whose normalisation is not per-character would need its own `letter` written
deliberately rather than derived from its normaliser, and the field is
optional so that one can decline. The marked answer replaces the read-only
box the learner typed into rather than appearing beneath it: an input cannot
hold a highlighted letter, and the same word twice with only one of them
worth reading is worse than either.

---

## An early answer is counted and moves nothing

**17 September 2026** · `src/scheduler.ts` (`reschedule`), `tests/pace.test.mjs`

Practice is not gated on a card being due, so a learner may answer a card
minutes after they last saw it. What that answer should do to the card's
schedule has now been decided twice, and this entry is here because the
first answer looked right and was wrong in a way nothing caught for several
releases.

**What it was.** A gap grew from the time actually waited. Answer a card
halfway through its gap and it grew by half as much; answer it straight
away and it grew by nothing. The reasoning was that half a wait is half the
evidence, which is true, and it read well.

**What was wrong with it.** The half it did not say out loud was that an
early answer also re-dated the card — the next review was set to *now* plus
the gap. So the wait already banked was not merely discounted, it was
thrown away and started again. A learner coming back every twenty minutes
re-dated every card every twenty minutes, and no card ever fell due. The
wait the growth was computed from was therefore always about nought, and it
had a floor of one day, so every card was credited with a day's retention it
had not earned and grew to roughly two and a half days and stopped. The bar
that says a word is recognised is four days. Nothing ever reached it, the
front door never emptied, and no new word was ever released — permanently,
for as long as the learner kept practising. The measured case: thirty
sittings a day, every answer correct, ten words met in a fortnight and never
an eleventh.

It is worth naming the shape of this, because it is the second time the same
shape has bitten. Both of the rules that ration new words have now had a
version under which *practising harder made a learner learn less*. A rule
about pacing should be checked against the learner who does far too much,
not only against the one the design imagines.

**What it is now.** An answer given before a card is due is counted — the
reps, the right and wrong, the history, the difficulty reading, everything
the progress screen is made of — and moves neither the gap nor the date.
The card comes back when it was always going to, and grows then, from a
wait it genuinely served. A miss is untouched by this and still lapses the
card in full, above the early return, because forgetting is news whenever it
arrives.

**What it costs.** Two things. An early answer now earns nothing at all
towards the schedule, where before it earned a little when the card was
nearly due; a card answered an hour before it asks comes back in an hour
rather than growing then and there. That is a real loss and a small one,
and it buys a rule that can be stated in one sentence and cannot rot in the
way the last one did.

The second is the one to watch. Early *successes* now move nothing while
early *misses* still move everything, so for somebody drilling one card
hundreds of times a day the schedule only ratchets downward: at thirty
sittings a day a simulated learner who is right nine times in ten still
never masters a word, because the tenth answer lapses it. Whether a miss on
a card nobody asked about should count in full is a genuine question and it
is deliberately not settled here — "a miss is a miss wherever it happens" is
a rule with its own good reasons, and trading it away wants its own
decision rather than being smuggled in beside this one.

**Where it is measured.** `tests/pace.test.mjs` plays out a simulated
learner and reports what a course costs in days. It did not catch this,
because every case in it sat down once or twice a day. It now has one that
sits down thirty times.

---

## A card's ID is a second name, not the id it is stored under

**18 September 2026** · `src/variables.ts` (`cardRef`, `refClash`,
`renamedIn`), `src/card-editor.tsx`, `server/api/courses.js`

A teacher can now name a card and have a sentence ask for it: write
`{{colour-red}}` in a frame and that one card fills the hole. The obvious
implementation is to let the teacher type the card's `id` — the app already
mints one, the server already takes whatever id the client sends, and a
document key is unique by construction.

**Why it is a separate field.** Because the name has to be *changeable*, and
the id cannot be. A card's id is written into the decks that hold it, into
the `uses` of every phrase that teaches it, and into every student's
schedule on every device they own — none of which the server can rewrite
and the last of which it cannot even read. Renaming a stored document would
therefore either lose a learner's progress or need a migration reaching into
private documents the server has no key for. `ref` is a field like any
other: renaming it costs one save, and the only thing pointing at it is the
braces in other teachers' cards, which are the teacher's own text and can be
rewritten with their consent.

The cost is two identifiers for one card, and the confusion that invites.
It is held down by nobody ever seeing the first: the id appears in no
screen, and `cardRef` is the one answer to "what does this card answer to".

**Why uniqueness is checked in the editor and not enforced by the server.**
The check the teacher needs is the one made while they are still looking at
the name, and that is a client check — the editor already holds every card
they can see. A server check would mean reading the whole collection on
every card save, and the failure it prevents is mild: two cards answering
to one name is two cards filling one blank, which is what a group tag
already is. So the server narrows the string and stores it, and the editor
is where a name is refused.

**Why an ID and a group tag share one namespace.** Both are what a sentence
writes between braces, so `{{x}}` has to have one answer. `refClash` refuses
a name that either an ID or a tag already answers to — which means the
editor can say *which* card has it, rather than "taken".

**Why a rename asks rather than deciding.** Changing a name in one place and
not the other is a real intention — a card leaving a group, or a card being
given a new name while the old sentences are meant to break loudly — and so
is changing it everywhere. Guessing either way silently edits cards the
teacher was not looking at, or silently leaves sentences pointing at
nothing. So both answers are offered in words, on the modal, and neither is
the default. `renamedIn` does the rewriting, returns null for a card nothing
moved in, and is a plain function so a test can ask it without a screen; the
editor carries the answer out with the card being saved, because an editor
that could save other people's cards is an editor with the whole collection
in scope.

**What it costs.** A rename of a common tag is one save per card that
carries it, in a loop, through the same offline-safe path a single save
takes — so a rename made on a train is dozens of kept requests. That is
accepted: the alternative is a bulk endpoint, which is a second way to write
a card and a second place for the rules about what a card may contain to
live.

---

## What kind of card it is, is the teacher's answer

**18 September 2026** · `sentence` on `Card` in `src/types.ts`; `isSentence`
in `src/variables.ts`; `shapeOf`, `strayHoles` and `writtenCard` in
`src/card-editor.tsx`; `save-card` in `server/api/courses.js`

The editor asked which kind of card this was, offered three answers, and
stored none of them. The kind was worked out again from the card's own words
each time it was opened: braces in the text meant a sentence, and nothing
else did.

That reads as economy — nothing stored, nothing to keep in step — and the
comment defending it said the braces were unambiguous where two tables that
look alike had to be asked about (0.137). Both halves of that are true and
neither is the point. **Reading a card is not the same as being told.** A
question a person answers, which is then discarded and re-derived, is not a
question: it is an animation of a fact the app had already decided.

What it actually cost, in the order somebody would meet it:

- **A sentence written before its first blank was a word.** That is the
  state every sentence passes through — you type the sentence, then you put
  the hole in — and for the length of it the card was vocabulary: dealt in a
  matching grid, offered as a wrong answer beside real words, and lent out
  to fill somebody else's hole. `fillsOf` refused a card with braces in it,
  which is not the same rule as refusing a sentence, and the gap between
  those two rules was exactly that window.
- **A blank typed into a word made it a sentence.** On a plain word that is
  merely presumptuous. On a word with a table under it — a verb — the card
  reopened in the sentence editor, the table was not drawn, and the line
  under the kind said every box in it would be dropped on the next save. A
  verb's whole conjugation and every student's progress on it, one save away,
  because of two braces.
- **And the way back was not offered either.** A card that lost its last
  blank stopped being a sentence, whatever it had been called.

**So it is stored, and only `true` is stored.** A word may not carry a
blank, so a card with no holes and nothing stored has already said it is a
word; a stored `false` would be a second way of saying the same thing, and
this codebase keeps having to remove those. Absent means read it the old
way, which is the whole of the migration: every card ever written reads as
it always did, a half-migrated collection reads like one that is not, and a
card pins its answer the next time somebody saves it. Nothing is rewritten
and no pass over the collection is needed.

**The rule that makes it safe to store is the refusal.** Only a sentence
may have a blank, and `strayHoles` stops the save of any other card with
braces in one of its own forms. Without that, a stored kind and the braces
in the text are two facts that can disagree, and something would have to
decide which wins — which is the problem the derived reading was avoiding,
moved rather than solved. With it, they cannot disagree on anything that
saves, and the two readings agree everywhere else by construction.

The refusal names both ways out rather than picking one. "I meant to write
a sentence" and "I typed braces into a word" are opposite intentions with
the same symptom, the fix for one destroys the other's work, and the app has
no way to tell them apart. It had been guessing, and it had been guessing
the more destructive way.

**The card's own forms, not its cells.** A sentence a card asks *itself* in
is written on a cell — a row and no column — and `{{verb}}` there is the
card's own place, filled from its own table. That is a blank on a word card
and it is the one that belongs there, so the refusal looks at `ownForms`
and leaves the table alone.

**What it costs.**

- **A conversation is not covered.** A turn with braces in it is neither
  offered nor refused, exactly as before. Enforcing it there would make an
  existing scene with braces unsaveable, with no way to answer the
  complaint, because a scene cannot be called a sentence. Whether a turn
  should be able to carry a blank is a real question and a separate one.
- **The kind travels to the student.** `fillsOf` now asks the card rather
  than its braces, so a device has to know: `cardToItem` carries `sentence`
  and the server stores it as a boolean either way, for the reason `drill`
  is stored that way — a card turned back into a word must come back as one,
  and an absent field would leave every reader falling back to the braces
  for ever.

---

## A blank is put into a sentence, not typed into it

**18 September 2026** · `dropRail`, `withSlotAt`, `withoutSlot` and
`movedSlot` in `src/variables.ts`; `BlankField`, `BlankBar` and `BlankSheet`
in `src/card-editor.tsx`; `Overlay` in `src/shared.tsx`

Writing a blank meant typing it: the braces, the name, the spelling, and
then the same name again in each of the other two fields. A name half a
letter out from what the other cards call it matched nothing, for ever, and
looked exactly like a name that matched. Every other silent failure on this
screen has been closed; this was the last one, and it was the one the
feature is actually made of.

**The bar under each field.** A chip per blank the card knows, and a button
for one it does not. Two states, because there are two facts: this field has
it, or it does not and one tap puts it there. That is the whole of keeping
the three fields in step — the rule `slotTrouble` has enforced since blanks
existed, and which until now the editor would only ever tell you off for
breaking.

**Why the drop target is a gap between words.** A blank is dragged to where
it belongs, and the obvious reading of that is a character offset: work out
which character of the field the finger is over, and put it there. That
means measuring text the browser has already laid out — building a mirror
element with the same font, padding and direction, and asking it where each
character landed — which for a script that runs right to left and joins its
letters is measuring it a *second* way and getting a second answer. Handing
the browser real elements and asking `elementFromPoint` which one the finger
is on has one answer, and it is the right one in every script.

It is also the better target. Nobody puts a hole in the middle of a word, so
the gaps between words are the places a teacher is actually aiming at, and
they are thumb-sized rather than glyph-sized. `dropRail` cuts a field into
its words and the points between them; a blank already standing is one
piece and not the six characters of its braces, so there is no place inside
one.

**The tap is a click; the drag reads the pointer.** These are split, and the
reason is not tidiness: a chip is a button, and Enter or the space bar raise
a click and no pointer event at all. A chip that acted on `pointerup` would
have been a control nobody could reach without a mouse. `dropped` stops a
completed drag counting twice, because a pointer released over the chip it
started on raises a click afterwards.

**The string rules are pure and tested.** A blank is spaced like the word it
stands in for — a space on each side in the middle of a sentence, none
hanging off either end, one space and not two where it is taken out. That is
not cosmetic: the script is what a student's answer is marked against, so a
doubled space is a sentence nobody can type. And an offset inside an
existing blank snaps to whichever end is nearer, because `{{na{{me}}me}}` is
not something any reader here could make sense of.

**What it costs.**

- **The sheet counts through `fillsOf`.** The rows the editor already had
  keep the two halves of a name apart — how many cards *say* they are a
  noun, and how many *tag* themselves with the word — and a name can be
  both: Arabic declares `name` as a kind of word and `{{name}}` is the
  oldest frame in the app, filled by the names a teacher has tagged.
  Counting one half told a teacher that the blank they were about to write
  had nothing behind it while two cards stood ready to fill it.
- **Moving a blank between two fields is not a drag.** A chip drags onto its
  own field only. Tapping is how a blank reaches another field, which is the
  gesture that matters — the fields are meant to agree, not to trade.

---

## Being asked and being lent are two answers, and `drill` is read off them

**18 September 2026** · `src/types.ts` (`lend`), `src/variables.ts`
(`isLent`), `src/card-editor.tsx` (`askParts`, `setPartFlags`,
`writtenCard`)

A form on a card can be worth two different things, and until now one tick
answered both. `ask: false` meant "keep this, do not ask about it" — and
`lentBy` read the same field, so a form kept without being asked also
stopped standing in every sentence card that could have borrowed it. That
is the only thing one tick could have meant, and it is wrong for the
commonest case of all: a name is worth meeting inside *my name is ____* and
is no question at all on its own.

So a form carries `lend` beside `ask`, and the editor asks both under the
fields they are about rather than in a list at the foot of the screen.

**Absent `lend` means whatever `ask` says.** Not "yes", which is what every
other absent flag in this codebase means. A card written before the split
carries neither field, and reading an absent `lend` as yes would have
started lending every form a teacher had deliberately switched off — a
silent change to material already in students' hands. The fallback is the
old single answer, exactly, so nothing stored moves; the editor writes the
field out only where the two answers differ, which is why `setPartFlags`
writes both at once and is the only place either is set.

**`drill` is derived rather than asked for.** The card-wide "this is a
value, not a question" flag stays — it reaches further than the per-form
ticks, keeping a value out of the matching grids and out of the wrong
answers a learner is asked to tell apart, not merely out of the deal. But
it had a tick of its own in the Blanks block, asking the same question as
the per-form ticks in different words and in a different place, and a card
where the two disagreed was a card nobody could reason about. It is now
read off them: a card is a question exactly while something on it is asked
on its own, and a card stored with it off opens with nothing asked and
everything still lent.

**What it costs.** The "a new card that joins a group is not drilled by
default" rule was a third state of that toggle — `null`, meaning "whatever
this card looks like" — and a hidden state cannot survive being spread over
one tick per part. It is written into the ticks instead: joining a first
group on a card nobody has saved unticks "on its own" everywhere, and
leaving the last one ticks it back, so the guess is as reversible as it was
while it was derived. What stops it is the teacher touching any tick, which
is them answering; from there the app stops answering for them. The default
is unchanged. What changed is that it happens in front of them, which is
the point: a card-wide toggle nobody was shown could hold a state nobody
could see.

---

## What kind of card it is, is settled when the card is made

**18 September 2026** · `src/card-editor.tsx` (`shapeChoices`),
`server/api/courses.js` (`keptKind`)

There are three kinds of card — a word or phrase, a sentence, a
conversation — and until now two of them were fixed by accident rather
than on purpose. A conversation could not stop being one because a scene
with four turns on it has nowhere to put them. A word with a table could
not become a sentence because the table is content and the change would
have dropped it. Both were argued from what would be *lost*, so the pair
where nothing visible is lost stayed open: a saved word with no table
could be called a sentence, and back again, as often as anybody liked.

**The thing that is lost there is not visible on the screen.** A card is
the anchor for a student's whole record of it — a schedule per form per
exercise, on devices this server never hears from until they sync. It is
also what every other card's blanks are written against: a group tag and an
ID both name cards, and a sentence is the one kind that fills nothing. And
the three kinds are asked, dealt and filled by three different paths. So a
card that changes kind is a card whose past means something it no longer
is, and the damage shows up later, somewhere else, as a schedule against a
question that is not asked any more or a frame whose filler has become a
frame.

So the question is asked once, while the card is being written — the one
moment when nothing has been typed and no answer can cost anything — and
never again. `shapeChoices` answers nothing at all to a saved card, and the
block that asked says what the card is instead.

**Why not migrate instead.** A "change the kind and carry the record
across" would have to say what a word's forms become when it is a scene
with two speakers, and what a sentence's blanks become when it is a word.
There is no answer to either that is not a guess, and a guess here is
silent. Writing a new card is explicit, takes a minute, and leaves the old
one where it is until its author says otherwise.

**And it is enforced where the editor is not.** The editor is not the only
thing that can reach `save-card`: a device can queue a save from a build
that has not caught up, and a card can be pasted in. `keptKind` takes an
existing card's kind from the card as stored rather than from the request,
through the same `isDialog` and `isSentence` the app reads it through.

Kept rather than refused. A refusal would lock an older client out of cards
it can otherwise edit perfectly well, and the failure being replaced was
silent in the other direction: a client that said nothing about `sentence`
— every build before 0.176 — turned each sentence it saved into a word.
Writing the answer out also pins the kind of a card written before there
was anything to pin, which until then was recognised by the braces in its
words and stopped being a sentence when they came out.

---

## A card's own fields are not `<input>`s

**18 September 2026** · `BlankText` and `dropBlank` in `src/card-editor.tsx`

0.176 made a blank something you put into a sentence rather than type:
a bar under each field, a chip per blank the card knows, a rail of word-gaps
to drop one on. What it left alone was the field itself, which went on
showing `{{name}}` — so the blank existed twice over. The chip under the
field could be dragged and could not be moved *in the sentence*; the thing
in the sentence was six characters of Latin punctuation a teacher had to
select through their own words, and delete a brace at a time.

The blank is now a pill inside the field, where it stands. An `<input>`
holds characters and nothing else, so a sentence's three fields are
contenteditable boxes the app draws the contents of.

**What that costs, and why it was still the cheaper side.** A box the app
draws is a box the app has to keep from fighting the caret. The rule that
makes it tractable is that *nothing is repainted while anybody types*: what
is read back off the box is compared with what was last painted into it,
and on a keystroke they agree, so the caret is never moved out from under
the person typing. A repaint happens only where the app itself changed the
words — a blank put in from the bar, moved, taken off, or braces typed out
by hand becoming the pill they name — and each of those puts the caret back
by offset, counted in the same terms as everything else: `{{name}}` is
eight characters wherever it is drawn as a pill. There is one zero-width
space behind every pill, because a box you type in cannot put the caret
after something it may not edit unless there is somewhere for the caret to
be, and a blank put in at the end of a sentence is the commonest there is.

**Dragging a pill reads the caret; dragging a chip still reads the rail.**
0.176 chose word-sized drop targets over character offsets, and the reason
was that finding the character under a finger inside an `<input>` means
measuring text the browser has already laid out — a mirror element, a
second answer, and a wrong one in a script that runs the other way. That
argument is about an input. A pill is in a box the browser lays out for
real, so `caretRangeFromPoint` is the browser's own answer about its own
text, in any script, and the pill can move through the words as the finger
goes rather than hopping between gaps on a rail beneath them. Both are
drops of a blank at an offset, and both go through `withSlotAt` and
`movedSlot`, so there is one set of string rules under the two gestures.

**The bar stopped saying what the field now says.** It carried a chip for
every blank the card knew, marked as in this field or not. The half that
was "in" is the field's job now — it is in the field, it says its own name,
it is dragged by its own pill and taken off by its own cross — so the bar
keeps only the half the field cannot say: the blanks the rest of the card
leaves and this one has not got, each a tap from agreeing, and the button
for a blank nobody has written yet.

**A cross takes the blank out of the form, not out of the field.** Putting
one in is per field because a teacher may want it in a different place in
each of them; taking one off is not, because there is no such thing as
taking a blank off *somewhere*. A cross that emptied the English alone
would put the card straight into the disagreement the bar exists to keep it
out of, and leave two more crosses to find.

**The braces did not change.** They are what is stored, what the server
holds, what every other reader of a card understands, and what an older
build still reads. What changed is that no screen shows them: not the
field, not the tiles a card is listed on, not the sheet a blank is chosen
in, not the filter that narrows a list by one, and not the lines that name
a blank in passing. One picture of a blank in the app instead of two.

---

## What a card holds is a list, and reading one is drawn from it

**19 September 2026** · `src/card-facts.ts`, `src/shared.tsx` (`CardReadout`),
`tests/card-facts.test.mjs`, `tests/card-readout.test.mjs`

A card in the teaching space can be opened to change it or to look at it,
and the second is meant to be the first with the typing taken away. It was
not. The view-only screen was a second, hand-written description of a card
— the rows somebody thought worth showing on the day they wrote it — and
every feature since had to be added to it again by somebody remembering to.
Nobody did. By 0.191 a teacher looking at a card could not see what kind of
word it was, what its ID was, which blanks it left, what stood in them,
which of its forms were asked about or lent out, what a number part was
worth, or which cell of a verb's table any of its forms sat in; and it was
the one screen left in the app that printed the braces a blank is stored as.

Nine missing rows was not the problem. The problem was that two
descriptions of a card existed and only one of them was kept up to date, so
fixing the nine would have got us to that day and left the next one exactly
as fragile.

**The rule adopted instead: the saved card is the contract between the two
screens.** Everything the editor does ends as a card being saved — that is
what the editor is — so a read-out that says everything a *saved card* can
hold cannot fall behind it, whatever is added later. A feature that stores
nothing has changed nothing to show. That turns a promise about discipline
into a question about data, and a question about data is one the build can
ask.

So `card-facts.ts` describes every field a card, a form, a turn or an
accepted answer can carry: its heading, who it is worth showing to, and
what the screen says for a given value. `CardReadout` draws that, panel by
panel, in the order the editor asks for the same things.

**A field nothing describes yet is shown anyway.** The screen walks the card
in front of it rather than a fixed run of fields, and whatever the list does
not name is drawn at the foot under its own internal name with its value as
it is stored. Deliberately plain: it reads as a thing nobody has got round
to, which is what it is. This is the half that makes the guarantee hold
before anybody notices — the default for a new field is *shown, badly*
rather than silence, and the only way for something to be invisible is for
a person to put it in `NOT_SHOWN` with a line saying why.

**Two tests, failing in the right order.** The first takes the keys
`writtenCard` actually emits and the fields `types.ts` documents, and fails
when one of them is described nowhere or carried by no example card. The
second renders the read-out over those cards and fails when a value on one
is not on the screen, naming the field and the card. Add a field: *no
example card carries this*. Add it to the corpus: *the read-out does not
show this*. Write its heading: green. At no point can the work look finished
while the parity is quietly broken.

**Why not one screen with the inputs switched off**, which is what "one
implementation of a thing" would suggest. The editor is not a list of
fields: it is drag rails, pills pulled along a sentence, contenteditable
boxes, recording overlays, a grid that mints cells. Locked down it reads as
a form somebody took the buttons off, and it is not what a student should
ever be shown. One description of a card and two drawings of it is the
convergence that was available; what did converge is everything underneath
— the blanks a card leaves, the words behind them, the filled-in examples,
whether a form is asked or lent, and the two speeds a word is recorded at
are each one function now, read by the editor and the read-out alike.

**What it does not cover.** Some of what the editor shows is not on the card
— how many words are behind a blank, the sentences it comes out as, the
warning that a name is taken. Those are worked out while a teacher looks,
so no walk of a stored card can find them, and the guarantee above says
nothing about them. They are on the read-out because they were written
there, not because anything makes them stay; what keeps them honest is that
both screens now compute them with the same functions.

**A reader, not a flag.** The student's card screen is the same component
with `reader="both"`, and each field says whether it is the teacher's
business or everybody's. It replaced `whereItLives`, which was one panel's
worth of the same question. Nothing is a student's alone: there is no fact
about a card its teacher may not see.

---

## A sentence says which tenses its blanks want, and it says it per blank

**19 September 2026** · `src/verbs.ts` (`slotRows`, `standsInRows`),
`src/languages.ts` (`tensedOf`, `blankAdmits`), `CardForm.tenses`

Every form a card carries lends itself to somebody else's blank, and for a
verb that means every cell of its table. So "Yesterday {{name}} {{verb}} an
apple" was met as the present, then the past, then the command, and two of
those three say something nobody means. Nothing about the verb card was
wrong — a verb *is* all of its tenses — and nothing about the blank could
be read off the words either: when the sentence happened is a fact about
the sentence, and the sentence was the one thing with no way to say it.

So a frame may narrow a blank to some rows of the table, and the answer
lives on the form beside the blank it is about.

**Per blank rather than per card.** A sentence with two verbs in it can
want two different tenses — "while" is a whole class of sentence — and the
subsection that asks this already lists one chip per blank, so the question
lands beside the thing it is about. One answer for the whole card would
have been fewer ticks and a sentence nobody could write.

**Nothing ticked is every tense.** There is no "any" to choose, because an
empty list and an absent answer are the same answer: a card written before
this is read exactly as it was, nothing has to be migrated, and unticking
the last tense is how a teacher takes the narrowing off. The alternative —
storing "all" explicitly — buys nothing and needs a migration to mean it.

**A narrowed blank reaches a word through its table and nowhere else.** A
verb's dictionary form sits in no row: Huế cites the bare verb, and Arabic
cites a cell the table already lends. Letting it stand in a blank asking
for the past would put the headword in "Yesterday …" on every language and
print Arabic's past-he twice, so it does not. The cost is a verb card
somebody wrote with no table at all: it has no past to offer and drops out
of a past-only blank, which is true and is visible — the blank's own chip
says how many words are behind it, and the examples below say what they
make.

**And only words that have tenses are narrowed.** A name standing in the
same hole is in no tense; dropping it would answer a question nobody asked.
Which kinds of word have tenses is the pack's answer, not a name this code
knows — `tensedOf` is "a table with more than one row", which is the exact
mirror of `agreementOf`'s "one row and a column that picks". A pack whose
verbs take one form declares no such table and is asked nothing, which is
the whole of "for languages that have different forms for different
tenses" in code.

**Offered by what is behind the blank, not by what it is called.** A
teacher who gathers their verbs under a tag of their own has a hole full of
verbs and a name that says nothing about it, so the ticks follow the words
(`tensedBlanks`). It costs a walk of the collection per card opened, which
the same screen already does twice over to count what is behind each name.

**What it cost elsewhere.** `valuesFor` grew a second predicate. It already
took "which of a card's forms does it lend", which is a fact about the
card; this is "which of them will this hole have", which is a fact about
the hole, and the two are asked at different moments — so they are two
arguments rather than one with more parameters. The session reads it in a
third place, because its pool of values is indexed once for the whole
collection by the blank's name: what the *index* holds is what fills
`{{verb}}` for anybody, and what *this frame* wants is asked as the frame
is filled.

---

## A verb is listed as its name, and no cell of its table is required

**19 September 2026** · `src/card-editor.tsx` (`canSaveVerb`), `src/verbs.ts`

Where a pack names a cell as the form a dictionary lists — Arabic's and
Hebrew's he-past — that cell stands in for the card's own word: the editor
does not ask for the word a second time, and the card is saved carrying
what the cell holds. That much is right and stays. What came with it was
not: the cell was the card's *face*, so the editor refused a verb until
that one box and its English were filled in, and a deck of verbs read as a
column of he-pasts.

Both fall to the same answer. **The card's `name` is what a verb is listed
as** — the field a sentence has had since 0.177, and the only thing on a
verb that can stand for the whole of it. So it is asked for rather than
offered on a verb whose table stands in for its word, and the cell a
dictionary lists is an ordinary cell that may be left blank.

**What a save is held to instead**: a name, and one form of the verb
written with its English. The second is the old rule about inert cards —
a form carrying only the script supports one exercise nobody could
practise — asked of the table as a whole rather than of one named box.
Which box it is, is the teacher's, which is the whole point: a course that
has reached the present tense and not the past writes the present tense.

**Why not drop the citation instead**, which was tried and reversed within
the hour as 0.199. Taking it out gives a verb an ordinary word block at the
top on every language, which asks a teacher for a word Arabic does not
have, and then drills whatever they type beside the very cell that says the
same thing. The citation is a true fact about those languages. What was
wrong was never that a cell stood in for the word; it was that standing in
for the word had been allowed to mean *required* and *listed as*.

**What it costs.** A card whose teacher leaves the cited cell blank is
saved with an empty word of its own — it is its name and its table. Two
readers had to learn that. `isDrillable` asked the card's own word whether
there was anything to practise, and now falls through to the card's forms
where that word has nothing to ask, the way it already does for a scene
and for a word nobody is asked about; without it the whole verb would have
been dropped from every session while its table sat there full. And a
teacher opening a verb written before this is asked for a name before they
can save it again, which is that card being given something to be listed
as instead of its he-past.

---

## The ladder is climbed by answering, and kept by coming back

**20 September 2026** · `src/scheduler.ts` (`solid`, `climbed`, `passesMade`,
`learnt`, `cameRound`), `src/grade.ts` (`markedState`), `src/languages.ts`,
`tests/pace.test.mjs`

A level used to open on a *gap*: through the learning steps for the three
cued levels, four days of interval before the app would ask a word to be
written from its meaning alone. It is now two right answers in a row, on
every exercise below, for all four levels alike — and the gap is asked
afterwards, as two returns a card makes before it counts as learnt.

**Why.** The gap made the ladder a clock. The four-day bar under the
writing and the four-day bar on the writing ran end to end, so the fastest
anybody could finish a word was about eight days however hard they worked,
and an evening spent on one word bought nothing that a week of doing
nothing would not have given them anyway. For an app people open when they
happen to have an hour, that is the wrong bargain: effort has to show on
the day it is spent, or there is no reason to spend it.

**What was kept.** Everything the gap was actually protecting. A word is
still not *learnt* until it has come back twice of its own accord and been
right, and a pass is counted only on an answer given when the question was
genuinely due — `cameRound`, which is the same test `reschedule` already
made before growing an interval. So the climb can be crammed and the
keeping cannot, which is the whole shape of it: **effort buys the climb,
time buys the keeping.** What lets a new word out of the front door was not
touched at all and still asks four days of the bottom level (`recognised`),
so no amount of practice empties the front door faster than it ever did.

**Passes are counted on the top of the ladder alone.** The alternative was
every question the card has, and it makes the badge hostage to the deal: a
session hands a card two of its eight questions, so "learnt" would arrive
whenever the last straggler happened to come up rather than when anything
was proved. Writing a word from its meaning is the question that subsumes
the others. What makes it safe rather than merely shorter is that the rest
of the ladder is still asked and still counted — missing one of those
twice running un-climbs the card and takes the badge back, and the passes
are still on it for when it recovers. (Since 0.453 the rest of the ladder
is no longer asked of a card past it — see "A card past its lower levels is
asked its top", at the end.)

**What it cost.** Three things, and the third is the one to watch.

The rule is looser than what it replaced. "Learnt" used to mean every
exercise on the card had matured; it now means the card is up its ladder
and its top question has been kept twice. A card can be learnt with a
listening question that has only ever been answered twice. That is a
deliberate trade for a badge that arrives when the learner has done
something rather than when the shuffle gets round to them, and it is
guarded by the lapse rule above rather than by the badge itself.

Easing moved with it. A word's grammatical cells are thinned to one
question a level once the word is known, and "known" used to be read as
the top of the ladder being open — the same thing, while the ladder itself
waited four days. It is read as `learnt` now. Left alone it would have
started thinning the questioning of eight endings on a word met that
morning.

And the pace file is noisier than it looks. `buildSession` shuffles what
its ranking calls equal using the real random rather than the clock handed
in, so every number that file prints moves between runs — two identical
runs of the ninety-day case differed by eight on "mastered" and by two days
on the median. The measurements added for this release are therefore
directional: that a keen learner climbs faster than a steady one, and that
nobody's passes take less than two days. Reading any single figure it
prints as a result is a mistake, and was nearly made while writing this.

---

## One letter out is a typo, and gets a second try

**20 September 2026** · `src/spelling.ts` (`typoed`, `spellDistance`),
`src/ArabicTrainer.tsx` (`submit`)

An answer one letter off a word of four letters or more is not marked at
all. The question is asked again, once, and the second try is what counts.

It exists because of what a miss now costs. A wrong answer puts a card's
passes back to nought, which is four days of a learner's progress — and a
mistyped letter on a script keyboard is not forgetting a word. The three
shapes a slip takes are all of them: one letter wrong, one missing, one too
many, which is an edit distance of one and not a count of marks, since a
letter written in place of another marks both sides and is still one
mistake.

**Where the doubt runs out.** Four letters, measured in the language's own
fold and on the *answer* rather than on what was typed — a letter left out
of a four-letter word leaves three on the screen, and asking the typed word
to be long enough would throw out the very case this is most for. Under
four it is off: this is a script full of three-letter words a letter apart
that mean different things, and forgiving those would be forgiving somebody
for writing a word they did not mean. Judged against the accepted spelling
the learner came closest to, and against *that* spelling's length, so a card
taking a long word and a short one cannot lend the long one's length to a
slip on the short one.

**The retry does not say which letter.** The side-by-side marking is the
best thing this app does for somebody still reading a script letter by
letter, and putting it up before the second try would turn the second try
into copying out a correction. So the retry gets four words and no more,
and the full marking is there under the answer if the second try is wrong
too. It is also off where the answer was shown or the question skipped: a
learner who has been handed the word and copied it one letter wrong has not
made a typo.

**What it cost.** A learner who genuinely half-knows a word gets one free
look at their own attempt, which is a small amount of information — they
learn it was nearly right — for no mark. Bounded at one retry per question,
cleared with everything else the question carries, and it only applies where
the answer is typed in the script, which is where spelling is the thing
being asked.

---

## What changed, not only where things stand

**20 September 2026** · `src/scheduler.ts` (`movedTo`, `recentDays`,
`dayKey`), `src/ArabicTrainer.tsx` (`movesAmong`, `WhatMoved`, `Lately`),
`src/sync.ts`, `src/types.ts` (`moves`)

Every screen in this app was a stock-take: where each card stands, how far
the deck has got, how many are learnt. There was nothing anywhere that
said what *changed*.

That was survivable while the ladder moved quickly and fatal once it did
not. A card now takes days to reach the top and four more to be kept, so
the tiles say nearly the same thing on the evening somebody works hard as
on the day they do nothing — and the one number that does move, *learnt*,
moves about once a fortnight for a new learner. Somebody who has just
spent an hour is told, accurately and uselessly, that nothing has been
learnt.

**So the app now records movement.** One card, across one answer, judged
from the same standing every screen reads: up a level, cleared, learnt, or
nothing. It feeds the screen at the end of a session and a count per day
on the document, and those two are the same comparison rather than two
readings that could drift.

**It has to be recorded, which nothing else here does.** Everything else
in the document can be worked out again from the cards; this cannot. A
card's standing says where it is and never that it arrived there tonight,
so the comparison exists for one instant — inside the write that changed
it — and is gone. That is why `moves` sits beside the activity log as
stored state rather than being derived, and it is the only thing in this
release that adds to what a device keeps and carries between devices.

**What is deliberately not reported.** Going backwards. A card missed
twice running loses the levels above it, and that is on the card's own
screen, said as *paused*, where somebody looking for the reason will find
it. Putting it here would answer an evening's work with a loss, on the one
screen whose job is to say what the evening came to. The owner and I
settled this explicitly; it is not an oversight.

And nothing at all when nothing moved. For an established learner that is
most sittings, and a heading with nothing under it lands as a reminder
that nothing happened — which is precisely the complaint this was built
to answer. The line already there is true and better: the gaps grew.

**Two faults that only the running app showed**, both found by driving it
in a browser rather than by any test:

The level names are headings — two of them questions, two instructions —
and the summary borrowed them for prose. The screen read *"airport — you
can now which word it is"*. They now have a second form written for a
sentence (`LEVEL_REACHED`), and the sentence says what a card is *up to*
rather than what the learner can now do: reaching a level means the app
has started asking it, not that it has been answered.

And *Today* and *This week* said the same sentence twice, which is every
first day and every week whose work all happened this evening. The week is
left out when it would only repeat the day.

**A note that came due.** `dayKey` was UTC, and the comment over it asked
whoever first read the log back to fix it. This is that release: under UTC
an evening session west of Greenwich was filed under tomorrow, so "Today"
would have been wrong for a large share of learners. It is the local day
now, built from the local parts so a daylight-saving change cannot shift
it. Keys written before this are UTC; it affects counts already recorded
and never the cards, and no screen ever showed either number until now.

**What it cost.** One new thing stored and synced, merged by taking the
larger of two days rather than the sum — adding them would double an
evening every time a device synced twice. And the summary is fed from a
value captured beside a write rather than from a re-read afterwards, which
is sound only because `persist` runs its function there and then; a queued
updater would have made it a lie.

---

## A number system is a document, and its parts are not cards

**22 September 2026** · `src/numbers/schema.ts`, `server/api/courses.js`
(`numsys`, `timesys`, `my-material`), `src/numbers/generate.ts`,
`src/shared.tsx` (`pullCourses`)

Numbers were built from parts since 0.152, and the parts were cards: one
card per box, findable by a `value` on it, put in front of students by
being added to a deck. That made a language's lexicon fifty-five cards with
a number on each, written on two screens that agreed about nothing, and it
meant a form a numeral takes only in company — the one before a noun, the
feminine for an hour — had to be a cell of a `counted` table that only one
of the three languages read. It also meant the app could not say *three
books*, because nothing in the model could hold the form that stands in
front of a noun.

A number system is one document per teacher per language: the words, each
with the faces its language's composer asks for, and the numbers the
teacher wrote out by hand. It is teacher material, stored and delivered the
way a value card is — in no deck, bundled with every course of its
language, its revision folded into the material version so a change reaches
a student without anything else moving. The student's device generates a
card per word from it, with an id derived from the system and the box, so
the fold that refreshes course cards refreshes these too and a student's
year on *forty* survives every regeneration.

**Why not the learner document.** It has exactly one whole-object
last-writer-wins field, `settings`, and a lexicon is not a learner's
preference. A new top-level field would have needed the wire whitelist, the
merge, the size measure and the would-empty guard each told about it, and a
teacher whose document held nothing but a system would have been refused as
empty — silently, which is how `fillsrev` went wrong before it.

**What it costs.** Whole-document last-write-wins: two teachers saving the
same system across a sync lose the earlier save whole, and a save built on
a copy that has since moved is refused rather than merged. The refusal
keys on the revision the saver loaded, never on a clock, so a slow device
is refused once and not for ever. The editor says what happened and hands
back what is there.

---

## Composers live beside the pack, and hold no words

**22 September 2026** · `src/numbers/<langId>.ts`, `src/languages.ts`
(`composer`, `times`), `tests/language-isolation.test.mjs`

*Anything language-specific lives in `languages.ts`* was the rule, and how
a language builds its numbers is as language-specific as anything gets. It
is also two hundred lines a language, and the pack was already three and a
half thousand. So each language's composer is a module of its own under
`src/numbers/`, imported by `languages.ts` and by nothing else: the pack is
still the one door, and an app file that wants a number asks the pack.

The narrowing that makes this safe is checkable, and checked: **no file
under `src/numbers/` may contain a word of any language.** The lexicon is
data in the system a teacher wrote, or a golden table a speaker signed; a
composer knows box names, an order and how the joining word attaches. The
isolation test walks the directory and fails on the first Arabic or Hebrew
letter — which it did, twice, on examples written into comments.

**What it costs.** The first subdirectory under `src/`, and four guards
that resolved source files by a flat stem — the isolation test, the
component scan, the icon check and the sub-forms door — each taught to walk
it. A guard that skips a directory passes in silence, which is the failure
this codebase has already written down once.

---

## The boundary reader for a system is hand-written, as the answer reader is

**22 September 2026** · `readNumberSystem`, `readTimeSystem` in
`src/numbers/schema.ts`

The brief for this feature asked for Valibot schemas at the storage and
sync boundaries. The decision of 11 September stands, for the same three
reasons: the reader runs on every material refresh on a phone; the app has
two runtime dependencies and both are React; and the boundary has to be
*total* — a system with one bad word is a system with one gap, not a
document that fails to open. What the editor shows a teacher about an empty
box is the composer's warning and not the schema's, so the *revisit if*
clause on that entry — validation needing to report why something was
rejected — is still not triggered.

**Revisit if** a teacher ever imports a system from a file and has to be
told which line of it is wrong.

---

## A range is scheduled like a card, and what it asks is decided when the queue is built

**22 September 2026** · `src/numbers/range.ts`, `src/ArabicTrainer.tsx`
(`buildSession`, `drawRange`), `src/languages.ts` (`TYPES`)

A made-up number climbed no ladder. The practice was a button, its only
memory one integer in `settings`, and its three question types were kept
out of `TYPES` on purpose — which kept the schedule honest and left numbers
outside it, so a learner who never pressed the button never met one.

A range — 0 to 10, 11 to 99, counting things, telling the hour — is an item
with one form and a schedule per exercise, dealt by the ordinary session
builder like anything else. Which number or time is asked is drawn from a
seed of the range, the exercise and the count of right answers, which is
the rule that already rotates a sentence's fillers: a missed question comes
back as the same number, a right answer moves on to a different one. It is
drawn when the queue is built and rendered there, so the question cannot
change under the learner, and none of it is ever stored.

**What was kept.** A right answer still credits the component cards that
stood in the number, under the ordinary exercise the question was evidence
for — through `Mark.under`, because no card climbs a ladder called
"num2fig" and writing one would be a schedule nothing ever reads. What is
new is that the range climbs too, on its own key.

**What it costs.** Thirty-odd cards and up to ten ranges per language enter
the pools a session is dealt from, where before they were behind a button.
A range is offered only once the whole of it can be said, which is what
keeps a half-written system from putting an unanswerable question up.

---

## A number part is learnt only once its words are, and is steered towards them

**4 October 2026** · `src/numbers/generate.ts` (`fileIntoDecks`,
`askingsWithWords`, `steeredAsk`), `src/ArabicTrainer.tsx`
(`cardStandings`, `partsOf`, `drawRange`, `NumberParts`)

A part's own ladder said whether the learner was getting numbers right,
and a run of easy ones could say it about 11 to 99 while *ninety* had never
been kept. Nothing showed the words a part is built from, and the draw was
uniform over the number line, so *and* came up in nearly every question and
*seventy* in one in nine.

**The words are written on the part.** `fileIntoDecks` already works out
every card a part's askings stand on, to file them with it; it now leaves
that list on the part as `parts`, so nothing downstream has to render a
part's numbers again to know what it is made of.

**Validated is learnt.** The app's own standard for any card, read through
the same standings every screen reads. A word that cannot be asked at all
holds nothing back, since nothing could ever validate it.

**The part waits on them.** `cardStandings` takes the collection where the
caller has it, and a part whose top is done while any of its words is not
learnt is held at *cleared*, with `held` saying how many. Without the
collection a part reads as its own ladder, as before; only one card's own
line has no collection to hand.

**Questions lean towards them.** `steeredAsk` picks a word not yet learnt,
each as likely as the next, and then one of the part's askings that stands
on it; the ordinary draw resumes once every word is learnt. Word first, so
a word the number line is thin on is reached as often as one it is thick
with. Seeded as before, so a missed question comes back the same while the
words waiting are the same ones.

**What it costs.** One more pass over a part's askings per system, cached
per system object. A part already in a collection learns its words at the
next course refresh; until then it reads and draws as it did.

---

## A time is a number with a feminine noun

**22 September 2026** · `src/numbers/compose.ts` (`renderClock`),
`src/numbers/ar-PS.time.ts`, `src/numbers/he-IL.time.ts`

The hour is the number composer asked for a feminine referent, because the
word for *hour* is feminine in both languages that have a clock here. The
minutes, in the exact style, are the number composer asked to count the
word for *minute*. What is left over — choosing the expression for a
five-minute mark, shifting the hour where the expression counts back,
reading the part of the day off the hour the clock actually showed — is
arithmetic, and it is shared.

**So there is no agreement in a clock at all**, which is the point: a fault
in *two minutes* is a fault in the number composer and is fixed once, for
books and minutes together. A test in each language asserts that the
minutes in a time are the number composer's own string, character for
character, and that breaking the numbers breaks the clock.

**What it costs.** A time may play two recordings back to back — the hour
and the minutes — which is the one place in the app where two clips are
joined, and the player had to learn it. Nothing inside a number is ever
stitched: the joins are where a dialect's sandhi lives, and a stitched clip
teaches a sound nobody makes.

---

## Shared helpers are extracted after the second language, not before

**22 September 2026** · `src/numbers/compose.ts`

The module this replaced carried a warning in its header about three
languages wearing one coat. So the two Semitic composers were written
twice — once each, each against a golden table of its own — and only then
pulled together, with both tables unchanged across the move. What went into
the shared file is only what both were already doing character for
character: chunking into millions, thousands and the rest; which face a
gender asks for; the counted noun and what to do when the teacher has not
written the face it needs; and the whole of a clock.

What stayed out is the interesting half — the order of the pieces, the
joining word's habits, polarity, the bound form, which faces a box even
offers. Those are the languages, and they live in the language files where
somebody looking for them will be standing.

**Why the order matters.** A helper invented before the second language
exists is a guess about that language dressed up as a rule, and the guess
becomes invisible the moment the second pack is written to fit the helper
rather than the other way round. The two differences the Hebrew clock
actually has — that the word opening a time is optional, and that counting
back puts the minutes in front of the hour — are declared by the pack and
written in the teacher's own system, not decided in shared code.

---

## A word keeps its block, however well the list would read without it

**22 September 2026** · `src/card-editor.tsx` (`AgreementFields`,
`TableEditor`), `src/types.ts` (`VerbSpec.base`)

An adjective is one word and a handful of shapes of it. The editor draws
the word in a block of named fields — its accepted answers, its English,
its recordings — and the shapes in a second block of short one-line rows.
One list in two hands, with a border between them, and nothing dividing
them except which of the four the card is *about*, which the card's own
title already says.

So for one release they were merged: four rows of the same thing, a name
and three boxes each. It read better, and it was wrong. A row cannot hold
what a block holds, and the two things it dropped were the button that
accepts a second spelling and the list of the word's recordings. A card
accepting two answers is not an edge case here — it is the case this app's
answer model was built around, and *write them yourself with a slash
between* is not the same offer as a button.

**So the rule.** Fields are not dropped to make a layout read as one
thing. If the word and its shapes should look like one list, that is a
question of how the two blocks are drawn — spacing, borders, headings —
and it is answered there.

**What survives from the attempt.** `base` on the table: what the card's
own word is where the cells are shapes of it. Arabic and Hebrew both say
*masculine*, and it is what the word's own section is headed, because
three boxes named feminine, plural and dual over a block called "the main
form" was the screen naming its own layout instead of the language. A
table that says nothing keeps the app's own name rather than guessing,
which is the rule the dual column follows too.

**And the way it was settled, a release later.** The revisit this entry
asked for — give the shapes the fields the word has, and the two really
are the same kind of thing — is what happened. Every shape is a section
of its own now, written by the same component, with its own accepted
answers and a recording per answer. The four are drawn alike because they
*are* alike, rather than by taking the word down to the smallest of them.

What made that affordable was the boxes getting short first. The reason
full blocks failed in 0.208 was that three shapes took three screens; at
43 pixels a box they do not. Every attempt in between was trying to buy
that with something else.

**The rule stands either way.** Fields are not dropped to make a layout
read as one thing. When two things should look alike, the answer is to
give the lesser one what the greater has, or to make both smaller — never
to take the greater one's away.

---

## A recording belongs to an accepted answer

**22 September 2026** · `src/answers.ts`, `src/card-editor.tsx`
(`ScriptAnswers`), `server/api/courses.js`

Gender and number moved onto the answer in September because two accepted
answers are two words: مبسوط from a man and مبسوطة from a woman, one thing
to know and two right answers. The recordings stayed on the form, which is
the same mistake one field later — a card with both spellings had one set
of clips over the pair, so the question that asked for the feminine played
whichever voice happened to be there, and there was nowhere to put the
other.

They are on the answer now, beside its grammar, and the button that makes
one is under the answer it is of rather than in a field of its own level
with the English. A recording is not a third thing a card has beside its
word and its meaning; it is the word, said out loud.

**How it stays compatible.** The form keeps `clips` and `slowClips`, and
they are now every answer's put together — the same rule `ar` and `lat`
follow, and for the same reason: the form is what the server, an export
and every card list read, and it is what says which recordings a card
still points at, which is what decides whether a stored blob is deleted. A
card written before this has its clips on the form and none on its
answers, and every answer reads the form's, which is what they meant when
there was one set of them. A card with one answer is unchanged in every
particular.

**What it costs.** `withAnswer` — which narrows a card to the answer a
question is about — now narrows `recs`, the shape a device keeps audio in,
by matching clip names. That is a second place that has to know the two
are the same thing, and it is guarded: a card whose answers name no
recordings keeps the ones it had, so no existing card goes quiet. The
server sieves an answer's clip names the way it always sieved a form's,
and reads them when collecting what a card points at — the form's list is
derived, and answering "is this blob still wanted?" off a derived field
loses audio the day something writes a card without deriving it.

**Revisit if** a third thing turns out to belong to an answer and not to
the form. The pattern is now established twice, and the third time it is
worth asking whether the form should hold anything about the words at all.

## A sentence is shown once a teacher has read it

**24 September 2026** · `src/review.ts`, `src/review-sheet.tsx`,
`server/api/courses.js` (`review-card`, `my-reports`, `dismiss-reports`,
`sign-system`), `fillFor` in `src/ArabicTrainer.tsx`

Sentence cards are filled by rule from the rest of the collection, and a
rule that is right in general is wrong in a language's exceptions. The
owner asked for every card a student practises to be read by a teacher
first, whatever combination of frame, filler and form made it.

**Approval is kept as fingerprints of the words shown, not as a flag or a
list of combinations.** A flag on the card would have to be cleared by
every edit to the card *and* every edit to any word that fills it, which
is edits to other cards, and missing one shows a student a sentence nobody
read. A list of which cards filled which blank survives a filler being
retyped, which is the edit most likely to introduce the error. A
fingerprint of the script, pronunciation and meaning a student sees has
neither problem: what changed is different text, so it is simply not on
the list. It also fails shut — a sentence made from a word the teacher's
screen did not know about is not approved — and it means the device needs
no rule of its own beyond "is this on the list".

**The teacher's list is built by the device's own walk.** The editor's
preview filled blanks without the agreement step, so it showed the word as
lent where a student saw the agreeing form. `agreeTook` moved out of the
trainer into `review.ts` so both sides take it, and `reviewPool` builds the
fillers with their grammar and oldest first, the way `valueIndexOf` does.
One test approves a sentence from the teacher's list, carries the card
through `cardToItem`, and checks the device asks exactly that sentence.
Tense narrowing on a blank never reached devices before this (`cardToItem`
dropped `tenses`); it does now, because the two lists have to agree.

**A turn is where the walk starts.** A reviewed frame walks forward from
its turn to the next approved sentence, so the same count is still the
same question and a few waiting sentences do not stop a frame being asked.

**What was live stays live.** Every card written before this carries no
review and is asked as before; it is on the teacher's list, and the first
edit to its words, or the first saved review, turns the gate on. Shipping
the gate shut on every existing card would have emptied every course the
day it deployed.

**A ceiling, and narrowing instead of approving.** Approval means *I read
these*. Above `REVIEW_CEILING` (300) the screen offers no approval and
offers to narrow a blank to a group of words the teacher ticks.

**Numbers are signed off, not reviewed sentence by sentence.** A number
system renders up to 9,999,999 in several forms each. The numbers screen
already shows one number of every shape a language gets wrong; a teacher
signs that off, and students get the signed version whole until the next
sign-off. The first edit of a system since this shipped records the
version before it as signed, so nobody loses the numbers they had.

---

## A pronoun reads three ways, chosen after the pronoun

**26 September 2026** · `READING_SLOTS`, `beReadings` and `readingsOf` in
`src/variables.ts`; `BlankScreen` and `PRONOUN_READINGS` in
`src/card-editor.tsx`; `src/pronouns-editor.tsx`

Arabic and Hebrew drop *to be* in the present and ask a question without
moving anything, so one pronoun answers to *I*, *I am* and *am I*. 0.250
made those three blanks — `{{pronoun}}`, `{{pronoun-is}}`,
`{{is-pronoun}}` — filled by the same cards and differing in the English
alone.

**Names in braces, not a setting on the blank.** A blank can already be
narrowed to some tenses by a setting stored beside it, and the reading
could have been one more. It was not, because the frame would then not say
what it reads as: two frames with the same words would read differently
and look the same in every list. A name is how every other distinction a
blank makes is written, and the pill in the field says which reading it is.

**Worked out, and stored only where changed.** Which verb *to be* takes
after *I*, *he* or *you* is a fact about English, the language every card
is explained in, so the readings are worked out from the pronoun's own
English. A teacher's own wording goes on the card as `enIs` and `enAsk`,
beside `person`, only where it differs; a pronoun written before 0.250
therefore reads correctly without anyone opening it.

**One pronoun on the list, then how it reads (0.251).** 0.250 listed the
three as three rows among the kinds of word, where a teacher had to tell
them apart before knowing why there were three. The list has one pronoun
again, and choosing it turns to the three readings; typing a reading's name
in the box puts it straight in. That second step is what moved the picker
from a bottom sheet to a screen rising over the card: a sheet would have
needed a back button of its own, the list had grown past what a sheet
shows on a phone, and a screen brings Back, Escape and the full height
with it.

**A noun's pronoun endings, narrowed like a tense (0.253).** The same
second step asks, of a blank some word in which has its attached pronouns
written out, whether the sentence uses the word or those forms. Unlike a
pronoun's reading this is *not* a name in braces: the words differ, not
only their English, and a blank can be any name — `{{noun}}`, a group
tag, one card's ID — so a second name per reading would have doubled
every name there is. It is stored as the narrowing a verb blank already
had, in the same list as its tenses: the attached table's row for "with",
and `BARE_ROW` for "without". That list already reaches the server, the
student's device and the review list, and `blankAdmits` is already the one
rule all three fill a blank through, so nothing new travels. The cost is a
list named `tenses` holding two things that are not tenses, which
`blankAdmits` and the editor keep apart by asking which rows are the
attached table's.

---

## Arabic's *I* is two columns, and the old one keeps its name

**26 September 2026** · `AR_SUBJECT_PERSONS` in `src/languages.ts`

The verb table had one column for *I*, shared with Hebrew through
`SUBJECT_PERSONS`. Palestinian Arabic's finite verb does not mark the
speaker's gender, but the participles it uses for much of its present do
— رايح and رايحة, عارف and عارفة — and to a learner those are the verb.
One box meant the teacher wrote the masculine and a woman learnt the wrong
word about herself.

**Two columns, not a flag on the cell.** A cell is a sub-form carrying
where it sits and nothing more, and everything downstream — scheduling,
recordings, sync, the pronoun that names a column — reads it that way. A
second column is one more place to sit; a "feminine variant" on the *I*
cell would have been a second kind of thing for every reader to learn.
The cost is that a verb whose two forms coincide is typed twice, which is
already what بتاكل costs under *you (m)* and *she*: a cell carries the
words it was given, and the app does not know which forms coincide.

**The masculine keeps the id `i`.** Renaming both would have orphaned
every *I* cell ever written and every pronoun card the Pronouns screen
saved as `"i"`; keeping the id and changing the label to *I (m)* moves
nothing. The feminine is `i-f`, declared right after it, so a teacher
reading down the table meets them together and the Pronouns screen gets
its row in the same place. That row is the one visible cost: أنا is the
same word for both, so a teacher who fills it in has two pronoun cards
that read alike. They need not fill it in — a row left empty makes no
card — and filling it in is what lets `{{pronoun}} {{verb}}` produce
أنا رايحة.

**Arabic's own list, not the shared one.** Hebrew's present tense varies
by gender in every person, singular and plural, which is not one extra
column but a different table, and deciding it here would have been
deciding it by accident. So Arabic spreads its own nine and Hebrew stays
on the eight until that is looked at.

---

## What a question cannot tell apart, it does not ask a learner to

**26 September 2026** · `twinsOf` in `src/ArabicTrainer.tsx`; `familyOf`
on `matchGroups` and `matchSet` in `src/chance.ts`

A card's forms are asked on their own, and two of them can answer one
question: a phrase and its feminine both mean *Not good*. 0.171 and 0.220
answered that by naming the form, as a tag. That works where the card says
what each form is, through an adjective's table or the grammar written on
an answer. A phrase says neither, so there was no tag to show and the
masculine was marked wrong for knowing it.

**Accept, rather than invent a label.** Inferring *masculine* from a
phrase's letters would be guessing about a dialect. What the screen
actually shows is known exactly: the prompt reads the same for both forms,
and no tag is up. In that case, and only then, every such form is a right
answer, and none is offered as a wrong one. Where a tag is up, the form
named stays the only answer, because that is what the tag promises.

**In a grid, keep them apart rather than tag them.** A tag on only the two
tiles that needed one showed the learner which two went together. So
`matchGroups` never deals two forms of one card into a grid, and `matchSet`
draws no spare meaning from one. `kinTags` stays as a backstop for a grid
that reaches the screen some other way. The cost is that a card's two forms
are never asked against each other in a grid. The typed and *choose*
questions ask that wherever a tag can say which is wanted.

**The gap shows the phrase's meaning.** Showing the missing word's own
meaning was chosen because *close the ___ please* read with the phrase's
English has more than one defensible answer. In practice the Arabic around
the gap settles which word it is. The word's own meaning repeated what
that word's own questions already ask, and a learner found the exercise
pointless for it. The owner decided to show the phrase's meaning. The
heard version keeps the word's meaning, because it has no gap on the
screen.


---

## A scene is one kind with two subtypes, and its blanks are cast

**26 September 2026** · `src/cast.ts`; `sceneKindOf`, `pickedLine` in
`src/dialogs.ts`; `lineGate` in `src/review.ts`; `sceneFill` in
`src/ArabicTrainer.tsx`

A teacher wanted a *text*: several sentences read together, built out of
sentence cards so each keeps the variety its blanks give it. Three choices
made it one feature rather than three.

**A text is a scene, not a fourth kind of card.** A conversation was
already lines in order, read through and drilled a line at a time; a text
is that with nobody speaking. The two things a text needed — lines picked
from sentence cards, and blanks that agree across lines — a conversation
needed just as much, so building them for a separate kind would have been
building them twice or leaving conversations behind. So `sceneKind: "text"`
is a subtype, asked the way a word's is and changeable the way a word's is:
it moves which questions the scene is asked (a text is read as a whole and
nothing else, `dialogNeedMet`) and leaves every line's progress where it
was. Absent means conversation, so every scene written before is unchanged.

**A picked line keeps a copy, refreshed wherever the sentence can be
read.** Pointing at the sentence alone would leave a scene with holes in it
for any reader that cannot see the sentence card — a student whose decks do
not hold it. Copying alone would leave the scene stale the moment the
sentence was edited. So the line carries `from` and the sentence's words,
and three places read the sentence afresh through `pickedLine`: the editor
on opening, the server on every save of the scene, and the server on every
material download. A sentence saved or reviewed moves its teacher's
revision (`bumpFills`), because the scenes it is in are in other decks. A
sentence that has gone leaves the line as typed words, reviewed with the
scene.

**Blanks are cast, not matched by name.** Filling each line alone made a
conversation greet one person and answer another. Matching by blank name
alone fails the other way: a reusable sentence cannot know whether its
`{{person}}` is this story's first character or its second. So each blank
of each line *plays a member* (`roles` on the line), defaulting to the
member named after the blank — which is what most scenes want and costs
nothing — and a member draws one **card**, from which each line takes the
form its own blank admits (`blankAdmits`, as within one sentence). Two
members never draw the same card. The walk is an odometer over members,
like `valuesForTurn` over blanks, forward from the turn to the first
casting every line's review allows.

**Review is reused, not repeated.** A member draws only what each of its
blanks would have taken alone, so every filled line is a sentence its own
review already covers. A typed line answers to the scene's review; a picked
line to its sentence card's (`lineGate`), which the server hands the device
on the line. `holedParts` therefore leaves picked lines off the scene's own
list.

**What it costs.** A scene's blanks are filled at the bottom level whatever
is asked (`SCENE_KEY`): every scene question is reading, and holding a
choice question to words the learner can write left names, which have no
ladder, out of every turn. And the casting is fixed by the scene's own
read-through count rather than the question's, so it changes only when the
scene is read through again — the price of never introducing Sami and then
answering Rami in one session.

---

## A verb drawn into a blank agrees, once per tense

**26 September 2026** · `agreeTook` in `src/review.ts`; `partnerOf`,
`drawnOf`, `rowLead` in `src/verbs.ts`; `blankAdmits` in
`src/languages.ts`; `examplesOf` in `src/card-facts.ts`

The 0.141 entry above left a verb from the pool unable to agree, because
"nothing on a sentence card says which tense". Since 0.192 a sentence card
does say — a blank is narrowed to the tenses it wants — so the reason had
gone while the gap stayed: "{{pronoun}} {{verb}}" was met as every cell of
the verb beside every pronoun, and twelve sentences in sixteen were forms
nobody says. The owner noticed it on exactly that card.

**The rule is the verb card's own, moved to where the cell came from.** A
verb card's own sentence has always read its subject: the row is the
frame's, the column is what filled the subject (`personFor`). A verb drawn
into an ordinary blank now does the same in `agreeTook`, beside the
adjective's swap: the row is the *drawn cell's* — which is what the blank's
narrowing already chose — and the column is the first other blank's, a
pronoun naming it by `person` and a noun or name picking it by number and
gender. The same two refusals as the frame: a partner that names no column,
or a column whose cell is blank, is a sentence not asked. Nothing is
inferred, and no card had to be touched.

**Why "the first other blank" and not a menu.** The rule an adjective and a
verb's own place already follow, and for the same reason: the teacher who
wrote the sentence said which came first. It is wrong for a sentence whose
subject is typed out and whose first blank is an object — "هو {{verb}}
{{noun}}" agrees with the noun — and it was wrong before as well, seven
times in eight. The way to write that sentence is with the subject as a
blank, which is what the Pronouns screen exists for.

**Once per tense, or the count lies.** With every cell lent, four pronouns
by eight persons made thirty-two combinations of four sentences: the odometer
asked each four times over, the card said "met as 32 sentences" and the
review sheet reached its ceiling eight times sooner. So a blank that agrees
with another admits one cell per row — `rowLead`, the first filled cell the
card lends, in the pack's person order — through the same `blankAdmits`
every reader already goes through, which now takes "does this blank have a
partner" beside "which rows does it want". A blank with no partner takes
every cell in turn, which is every sentence written before this and every
"{{verb}}!" since. The card's own word stands aside there too where the
language cites a cell for it: Arabic's *to eat* is the he-past, already lent
by its row, and beside *she* it read as *she he-ate*.

**The preview walks the same list.** `examplesOf` filled the drawn words in
as lent, so a card's own example list showed "سيارة كبير" while the review
sheet and the session showed "سيارة كبيرة" — the pre-existing gap the owner
saw the verb through. It is now `sentencesOf`, the review walk, and can
show nothing the student is not asked.

**What it costs.** A hole is gated on the lead cell's climb rather than on
the cell shown, as an adjective is gated on its word: the swapped cell may
be one the learner has not met on its own. It is credited on the cell
shown, as before, because the owner index knows every form. Which sentence
a given count lands on moved for every card with a verb beside another
blank, once. And a language whose verb table has one column — Huế — is
left out on purpose: its subject has nothing to pick, and running it
through the rule would have dropped every one of its sentences as
"nobody named a person".

---

## Demonstratives are a subtype of their own, not adjectives

**27 September 2026** · `src/languages.ts` (`WORD_CATEGORIES`)

هاد, هاي, هدول change with the noun beside them exactly as an adjective
does, and the adjective's agreement table already chooses between them. So
the obvious move was to file them as adjectives. The cost was the blank: a
card fills the blank its subtype is named after, so هاد went into every
`{{adjective}}` hole — "the house is هاد". A way for one card to opt out of
its subtype's blank was weighed and dropped: it would be a rule a teacher
has to remember, and the card would still say Adjective.

So Demonstrative is its own subtype pointing at the same `agreement` table.
Nothing new happens in the trainer. `agreementOf` reads the table off
whatever subtype names it. A saved adjective can be moved across because
both lay out the same table, as a noun and a preposition can.

One change outside the subtype was needed. A word agrees with the first
other blank in the sentence. In "{{demonstrative}} {{noun}} {{adjective}}"
that blank is هاد, which has no gender of its own to give, and verbs have
read the same way since 0.262. So the blank an agreeing word or a verb
reads now skips blanks filled by words that themselves agree (`leadsOf` in
`src/review.ts`), and falls back to the first other blank where nothing is
left.

**What it costs.** It inherits the adjective's rule that a plural of things
takes the feminine. Palestinian speech often says هدول الكتب instead. A
teacher who wants that marks the noun as a person. If that becomes common,
demonstratives want a table of their own.

---

## A locked deck fixes its membership, not its cards

**27 September 2026** · `server/api/courses.js` (`lock-deck`, `save-card`, `delete-deck`), `src/spaces.tsx`

A teacher can lock a deck so that which cards it holds cannot change. The
lock is a flag on the deck (`locked: true`, absent when unlocked), set by
anyone who may already edit the deck.

**Enforced in `save-card`, not only hidden on screen.** Every way a card
joins or leaves a deck — the editor's deck list, the bulk add and remove
screens, a new card from inside a deck — ends in one `save-card` with the
card's full list of decks. So the server compares that list against a
locked deck's and leaves the locked deck as it was, the same way it treats
a deck the person may not edit. The save itself still lands: a card's words
are not locked, and a save queued offline before the lock would otherwise
be thrown away whole. The answer carries `locked: [{ id, title }]`, and the
client says which deck kept its cards.

**Deleting a card is allowed; deleting the deck is not.** Deleting a card
takes it out of every deck, locked or not — the owner chose a warning in
the confirmation over a refusal, because a card that has to go should not
need every deck unlocked first. Deleting a locked deck is refused
(`deck-locked`, 409) until it is unlocked.

**Deleting an account now takes its cards out of other people's decks.**
`wipeAccount` deleted the account's old-style cards (`owncards:`) and left
any deck holding them pointing at nothing. Those ids are now pulled from
every remaining deck, locked or not, as a card deletion would. Library
cards (`mycards:`) were never deleted with an account and still are not.

---

## A word leaves the front door recognised or cleared, and a card just asked rests

**28 September 2026** · `src/scheduler.ts` (`throughDoor`, `restingNow`),
`src/ArabicTrainer.tsx` (`handCounts`, `buildSession`)

The complaint was the same cards in every practice session. Two things
made it, and they compounded.

**The front door drained on a clock.** A word held one of its ten places
until its first level stood at a four-day gap, however many times it was
answered right tonight. A learner who cleared ten words in an evening
was holding exactly ten words for the next four days, and every session
in between was dealt from them.

**The rule meant to rotate them never reached them.** A card answered in
the last two hours already went behind one that was not — but only among
cards that were not due, and a card being learnt is almost never that: its
learning steps bring it back in a minute and in ten, a miss in minutes,
and every level it opens is a row of questions due the moment they exist.

**What changed.** A word is now through the front door when it is
cleared *or* recognised, whichever comes first. Cleared alone was built
first and measured: it doubled what a keen learner met (26 to about 45
words in ten days of thirty sittings) and *halved* what a once-a-day
learner met in ninety days (44 to 22), because at two questions a card a
sitting the top of the ladder comes long after the four-day gap on the
first level. Either route lets a word through, so no pace got slower: the
once-a-day learner in `tests/pace.test.mjs` now meets about 46 in ninety
days and masters more of them sooner.

And a card asked in the last half hour rests — dealt after everything
else, not refused — when nothing on it was already due before that
asking. That qualifier is what keeps backlog first: a question due since
yesterday stays due however recently another question on the same card
was answered, which an existing test already held the builder to.

**What it costs.** A ten-minute learning step effectively becomes "ten
minutes, or when you run out of other cards" for anyone holding more than
one session's worth. That is the point, and a missed question is still
retested inside the session it was missed in. The home screen's count of
cards ready is unchanged: a resting card is still ready, only later in
the order.


---

## An exercise names grammar in whole words, and only what tells a form apart

**28 September 2026** · `src/languages.ts` (`askLabel`, `answerLabel`, `spelledGrammar`)

Exercises named a form three ways, by where the grammar was stored:
`labelFor`'s abbreviations on a noun ("sg. f."), an agreement table's
column on an adjective ("feminine"), a person label on a verb ("you (f)").
The learner is the reader least able to decode shorthand, and the screen
has room, so exercises now go through one function, `askLabel`, and
`labelFor` is left to the editor, whose rows are narrow and whose reader
is a teacher.

**Fewest words that tell it apart.** The label names the smallest set of
axes that separates the form from every other form and answer on its card
(`fewestTelling`), gender before number. A plural beside two singulars is
"plural"; only a card holding all four is "feminine plural". That is what
drops "singular" and "masculine" wherever nothing on the card needs them,
without a list of default values to maintain.

**What it costs.** The tag now depends on the card's other forms, so the
same form can read "plural" on one card and "feminine plural" on another.
That is the point — it is the answer to "which of these is wanted?" — but
it means a label cannot be computed from a form alone.

---

## Words in hand grow with how much the learner practises

**29 September 2026** · `src/scheduler.ts` (`inHandCap`, `typicalDay`,
`roomForNew`, `IN_HAND_MAX`, `PRACTICE_WINDOW_DAYS`), `src/ArabicTrainer.tsx`
(`inHandFor`, `buildSession`, `countReady`), `tests/pace.test.mjs`

The owner practises ten to twenty times a day and kept seeing the same
cards. The session builder was not the cause. The ceiling of sixty words
in hand was: a word leaves it only on reaching a three-week gap, a gap
grows only when a card is answered on the day it falls due, and an early
answer is counted and moves nothing — deliberately. So the pool drains at
calendar speed however much anybody practises, and a day of fifteen
sittings, which deals about 135 cards, dealt them out of the same sixty.
The pace simulation, run at fifteen sittings a day on a 400-word course,
showed each card dealt 2.2 times a day once the pool had filled, and
eleven days in a row with no new word.

**The pool is sized to what a day of this learner's reaches.** Questions
answered on a typical day — the last seven days of the activity log, idle
days as nought, days before the first one logged not counted — over
`PER_UNIT`, the two ways a form is asked in a sitting. One word in hand for
each, never under the sixty that was measured for a once-a-day learner and
never over `IN_HAND_MAX`, two hundred. The log was already written on every
answer and already merged across devices, so nothing new is stored.

**Measured, days 31 to 60 of fifteen sittings a day:** each card dealt 2.2
times a day became 1.9 to 2.0; the longest run with nothing new went from
eleven days to two; words met in sixty days went from 86 to about 103. A
once-a-day learner's allowance is exactly sixty, as before, and every
existing pace test passes unchanged.

**What it does not fix.** Most of what a keen learner's day still repeats
is the front door — the ten words still being got to know — which stays
full for them and lets a newcomer in only as each one clears. About 85% of
their deals are cards asked before they are due. Scaling the front door in
the same proportion was tried: 1.6 a card a day and 138 words in sixty
days. It is left out because it changes how many *strangers* a learner
holds at once, which is a teaching decision rather than a load one.

**The simulation now builds sessions at the simulated moment.** It used to
build them against the real clock while dating the cards to its own
calendar, so every card looked overdue and the resting rules never
applied. Every figure it prints is now what a learner at that moment would
be dealt; the existing tests' figures moved a little and all still pass.

**What it costs.** A keen learner holds more half-learnt words, so each is
met a little less often and takes a little longer to feel solid. The log
is one count over every language, so somebody splitting their time between
two is read slightly generously in each.


---

## A keen learner's climbing words go first, and their pool doubles

**30 September 2026** · `src/ArabicTrainer.tsx` (`KEEN_DAY`, `KEEN_POOL`,
`inHandFor`, `buildSession`), `src/scheduler.ts` (`IN_HAND_MAX`),
`tests/pace.test.mjs`, `tests/session.test.mjs`

0.280 let the pool of words in hand grow with practice, and the owner found
what it bought too little: about 110 words met in two months at fifteen
sittings a day. The pool was no longer what held it. The front door was,
and not because it is ten wide: because a word took six days to get
through it. Everything waiting ranks together and is shuffled, so the ten
words still climbing drew lots for nine places a sitting with twenty-odd
reviews that had come due, and a new word was dealt in about a third of
the sittings of somebody sitting down fifteen times a day.

**The climbing words go first among what is waiting — for the keen.** A
word then clears in about a day, and the front door turns over five or six
times as fast without holding more than ten strangers at once. Widening the
front door was measured as the alternative and was worse on both counts:
twenty or thirty wide met about 140 words and cost a once-a-day learner
most of what they learnt, because they were holding strangers they could
not get round to.

**Only past `KEEN_DAY`, two full sittings' worth of questions on a typical
day.** Applied to everybody, the rule took a once-a-day learner's nine
places for the climbing words every day, and the reviews that turn a
cleared word into a learnt one were never reached: in sixty days they
learnt none, against about a dozen. The keen learner's reviews passed over
now are reached later the same day. Alternating climbers and reviews was
tried and failed the once-a-day learner the same way. A rule read off
whether reviews are keeping up would be better founded than one read off
volume; the one tried — a day's practice against the reviews waiting —
barely switched on for anybody, because a word answered right comes back a
day later and so there is always more waiting than a day covers. Volume is
what was asked for, and it is what the simulation bears out.

**The pool doubles with it (`KEEN_POOL`).** At one word in hand per word a
day reaches, a word clearing in a day meant the pool filled at about 130
and stopped the front door instead. At two, fifteen sittings a day meet
about 255 words in sixty days and learn nearly all of them. Nothing changes
under about three sittings a day, where the pool was already the floor of
sixty; `IN_HAND_MAX` went from 200 to 400 so the doubled figure is not cut
off.

**The simulation now marks every word in a grid**, as the app does. It
marked only the first, so every other word in a grid climbed as if unasked;
0.280's figures re-measured this way read about 110 met rather than 103.

**What it costs, and what is still true.** A keen learner's reviews wait
behind their climbing words, so a review may be answered a few hours later
than it fell due; the simulation shows no cost to what is learnt. And the
larger pool fills too: about eight new words a day for the first month,
then around day thirty-two new words slow to a trickle until the earliest
words stand at three-week gaps everywhere. A word counting against the pool
until it is that settled is the next thing to question if new words matter
more.

---

## An English near miss has to be the same words, and a lent word is named only where its English is shared

**30 September 2026** · `src/languages.ts` (`checkEn`, `lentLabel`), `src/ArabicTrainer.tsx` (`lentTags`)

A learner reported "Their name is Zatar" marked *nearly right — the right
word, not quite spelt* for "Your name is Zaʿtar". The English near-miss band
is a quarter of the whole answer's letters, and in a sentence the words that
are right pay for the one that is not. So where the answer and the expected
English have the same number of words, each differing word must now be
close to its counterpart (one letter up to three letters, two up to six, a
third beyond). The cost: a short function word swapped for another — *he*
for *it* — is now wrong rather than near, which is the point, and an answer
with a word dropped or added is still judged on the whole-answer measure,
because there is nothing to line up.

The same report asked which *your* the sentence meant. The frame's own
grammar says nothing about that; the word lent into the blank does. It is
named — through the same whole-word grammar as `askLabel` — only when
another form of its card reads the same in English, so that "My name is
Shams" carries no tag and "Your name is Shams" says *plural*. It depends on
the teacher having marked the forms; forms marked alike get no tag rather
than a guess.
---

## A deck's forecast is the rules played forward, and the simulation's clock moves

**30 September 2026** · `src/ArabicTrainer.tsx` (`deckForecast`,
`earliestForecast`, `ModuleScreen`, `buildSession`'s `elsewhere`),
`src/scheduler.ts` (`REAL_CLOCK`), `tests/forecast.test.mjs`,
`tests/pace.test.mjs`

The owner asked for each deck to say how soon it could all be learnt — at
their own pace, named in sittings, and at the fastest possible — and then
asked that the two dates stay right whatever the scheduling comes to do.

**Played forward, not worked out.** A formula would have to restate the
ladder, the front door, the pool, the keen ordering and the passes, and
would be wrong the day any of them changed. The forecast instead sits the
learner down at a pace, deals with `buildSession`, and asks the Progress
screen's own `standing` when every card is learnt. There is nothing in it
that knows a rule.

**What an answer marks is decided in one place.** It used to be written
inside the question screen's answer handler — the grid's other words, the
words standing in a sentence's blanks, the words a number is made of, and
the options handed to `gradeInto` — where a forecast could only have
copied it. It is now four functions both of them call: `resolveQuestion`
(the question as shown), `gridFor` (the words a grid puts up),
`marksForAnswer` and `gradingFor`. A change to any of them reaches the
answer and the forecast together, and a test holds the forecast to
`marksForAnswer`. Its own assumptions are only about the learner: every
answer right, practising this deck alone, sittings spread over a sixteen-
hour day.

**The earliest date is searched for.** No pace is written down as "the
most anybody could do": the deck is played at 16 sittings a day, then 32,
64, up to 256, until doubling stops bringing the day closer. Whatever the
rules come to allow, the search finds where practice stops helping.

**Only the deck is played, and the rest is counted once.** Practising one
deck is the fastest way to finish it, and every other card then stands
still, so what they hold in the front door and the pool is counted once
and handed to `buildSession` as `elsewhere`. That made a forecast about ten
times cheaper without changing what it deals.

**The indexes are the app's, every simulated day.** What a question may
ask depends partly on progress — a sentence's blanks, a verb's rows — so
each simulated day installs the full indexes (`installIndexes`) over the
simulated cards and the rest of the collection. A narrower refresh would
be faster and would silently go wrong the first time somebody adds a
progress-dependent index. After every slice of work the real indexes are
put back, and a test holds that.

**The clock could not be moved, and the pace figures were off.** The
scheduler's default clock captured `Date.now` when the module loaded, so
setting the time for a simulated sitting reached the session builder's own
readings but not the scheduler's — what is due, what rests. Every figure
the pace simulation printed since it began stubbing the clock was measured
with half the app reading today's date. `REAL_CLOCK` now reads `Date.now`
at each call. Re-measured at fifteen sittings a day over sixty days: 120
words learnt under 0.279, 248 under 0.280, about 275 under 0.281, and a
card dealt 5.4, 3.8 and 2.5 times a day. Those are larger gains than first
reported. But three sittings a day, just past the keen line, learns about
60 under 0.281 against 78 before: the climbers-first rule admits words
faster than the pool of sixty can settle them, and new words then stop for
about a month. That is reported to the owner rather than changed here,
because where the keen line sits is theirs to decide. The 0.281 figures in
the entry above were measured under the old clock.

**What it costs.** A forecast takes about a second for a small deck on a
laptop and several on a phone, most of it the daily index refresh. It is
done in slices of a tenth of a second, the pace date first, and kept until
the cards change.

---

## The earliest date names the practice that reaches it

**30 September 2026** · `src/ArabicTrainer.tsx` (`earliestForecast`,
`deckForecast`'s `giveUpAfter`, `seededDice`, `leastWords`)

"No amount of practice gets it learnt sooner", printed above a date, read
to the owner as a mistake: a dead end followed by an answer. They asked
for the line to say how much practice the date takes instead.

**Found, as the date is.** Doubling from sixteen sittings a day finds the
day and brackets the practice: one pace that reaches it and one that
falls short. The gap is then halved until it is under a sitting a day (a
tenth of one below two a day), and the least pace that got there is what
is said, rounded up so the pace named really does. A run that is only
asking whether a pace gets there by that day gives up once it is past it
(`giveUpAfter`), so the search costs little more than the doubling did.

**A forecast rolls its own dice.** The session builder shuffles what its
ranking calls equal, and two runs of the same pace could finish a day
apart on the shuffle alone — which would make "the least pace that gets
there" a matter of luck, and a deck's date move each time it was opened.
Each forecast now sets `Math.random` to a seeded roll for the length of
each sitting, as it sets the clock, and puts it back.

---

## Prep mode: decks to have learnt by a date

**30 September 2026** · `src/ArabicTrainer.tsx` (`Prep`, `prepOf`,
`prepStatus`, `readyForecast`, `PrepScreen`, `PrepLine`, `begin`'s `only`)

The owner asked for a way to prepare for a set date — a name, a day, the
decks that must be fully learnt by then — with a home-screen button that
opens a session to prepare, and for the prep to be editable.

**One prep, in the settings.** Several at once would compete for the same
practice, and "about six sessions a day gets you ready" would stop
meaning anything. The settings already sync across devices, last change
winning, which is the right rule for something the learner edits; a
malformed or half-written prep reads as none (`prepOf`).

**Ready means before the day starts.** An exam at nine is not something to
be learning for on its morning, so the deadline is midnight at the start
of the prep's day, and the screen says "before".

**A prep session is an ordinary session over fewer cards.** `begin` takes
the prep's decks in place of the deck chosen on the home screen, so the
front door, the pool, the keen ordering and the spacing all hold — the
prep chooses which cards, never how learning works. Practising only those
decks is also exactly what the forecast assumes.

**The advice is the rules played forward.** `readyForecast` finds the
earliest the decks could be learnt (`earliestForecast`); if that is after
the day, that date is the answer, and otherwise the least pace that
finishes before the day is found by halving, each run giving up once past
the deadline. The home screen's "on track" line is one run at the
learner's own pace, stopped at the day.

**What it costs.** Working out the advice takes a few seconds on a phone,
done a slice at a time; the prep screen waits a moment after each change
before starting, so a date being typed does not start one per keystroke.


**And a smoke check that failed on the shuffle.** The walk through
pictured words tapped a tile by position and then expected the answer
screen to show the picture that was wanted, which it only does after a
wrong answer. Whether any tapped tile was wrong depended on the order the
session dealt its cards in, so the check failed about one run in three
while prep mode was being tested, on this change and the one before it.
The first picture question is now answered "I don't know", which is wrong
whatever the order.

---

## Deck dates and prep advice by arithmetic, not simulation

**1 October 2026** · `src/ArabicTrainer.tsx` (`workloadOf`, `LEARN_DAYS`,
`PROGRESS_SHARE`, `learntAtPace`, `earliestOf`, `readyFor`); removed
`deckForecast`, `earliestForecast`, `readyForecast` and their slicing,
caching and index swapping; `tests/forecast.test.mjs`

**Why.** Prep mode said "Working out how much practice it takes…" for
about forty seconds on a laptop for a 50-card deck, and a phone is two to
four times slower. An audit found two causes: every simulated grid ranked
the learner's whole vocabulary for spare meanings marking never reads
(over half the time), and the search played the deck forward twelve times
to produce one sentence. Fixes for both brought it to about five seconds.
The owner judged the machinery too complicated for what it says and asked
for simple arithmetic instead, and for all of the simulation to go.

**What it is.** Per card not yet learnt, per question on its ladder: no
right answers owed if it is already right twice running, one if its last
answer was right, two if not; plus the passes still owed at the top of
the ladder. Sessions are those questions over a session's eighteen,
halved (`PROGRESS_SHARE`) because about half of a session goes on cards
asked ahead of time and on reviews. The fewest days is a floor: four
(`LEARN_DAYS`) for a card not yet learnt, the wait for its next pass and
two days for each after for a cleared one, and cards never met coming in
ten at a time (`FRONT_DOOR_CAP`), a day apart.

**How close.** Against the simulation it replaces, on synthetic decks:
twelve cards at one sitting a day, 19 days against 21; at three, 7 against
9; earliest, 5 against about 4½. Fifty cards to be ready in thirty days,
about 2.6 sittings a day against 2.9 (both said "About 3"); in ten days,
7.8 against 8.6 ("About 8" against "About 9"). Close, and a little
hopeful, which is why the screens now call them estimates.

**What it costs.** This reverses the owner's earlier requirement that the
estimates follow any change to the rules by themselves. They now restate
the rules in three places — what a card owes, the four-day floor and the
half-a-session share — and nothing fails when the rules move and they do
not. The note over `workloadOf` says so to whoever changes the rules, and
so does the README. The owner asked for no simulation at all, so there is
no test comparing the arithmetic with the rules; the two constants were
taken from the pace simulation's measurements before the forecasts were
retired.

**Kept.** The shared answer marking (`marksForAnswer`, `resolveQuestion`,
`gridFor`, `gradingFor`) stays: the question screen uses it and nothing
about it was a simulation. So do the scheduler clock that reads
`Date.now` at each call, and `tests/pace.test.mjs`, which measures the
scheduling rules themselves rather than any estimate the app shows.


## A form is named in the question only where the question needs it

A learner reported three times in one sitting that the question was
telling them the answer: "you · masculine" under عندَك, "feminine" under a
noun shown in the script, and "Your name: plural" under اسمكم شمس — the
last being, word for word, the English they were asked to write.

**Before.** The prompt's form tag was shown on every sub-form whatever
the question (`isSub || tellForm`), because "the plural of" seemed worth
knowing on its own; and a kin form among the tiles counted as ambiguity
even under a prompt showing the word in the script. The sentence-blank
tags (`lentTags`, 0.282) were shown under every prompt and again beside
the answer.

**Now.** `formTagsAt` decides both places. Under the prompt: the form tag
only where `formIsAmbiguous` holds, and that no longer counts tiles when
the prompt shows the form itself (`PROMPT_SHOWS_FORM`: script,
transliteration, recording) — there only two forms reading the same in
that field leave it open. The blank tags likewise only under a prompt
that does not show the form. Beside the answer: the form tag on every
question about a card with more than one form (`answer-form-tag`), and
the blank tags as before.

**Kept, deliberately.** The owner's caveat: some questions cannot be
answered without the tag — English → script, where cells share their
English — and those keep it. `twinsOf` is unchanged: where a tag could be
shown it is, under exactly the prompts where twins could arise.

The report that "Their name is…" was marked nearly right (0.273) was
already fixed in 0.282 (`sameWords`).

## Forms that share one meaning answer the same prompt

A learner asked "I am hot / I feel hot" (k59562641e79c, شَوْبان) wrote the
feminine شَوْبانة, "I am hot", and reported — the second time for a missing
tag — that nothing had said the masculine was wanted. `formIsAmbiguous` and
`twinsOf` compared the prompt field as whole lines, so two forms whose
English differed only by an extra meaning were treated as told apart.

**Now.** Both go through `readAlike`: in English, forms read alike when
any one meaning is shared, split on a slash or semicolon and compared by
`normEn`, as `lentLabel` already did for sentence blanks. Not on a comma,
which sits inside a phrase as often as between meanings. The script and
transliteration are still compared as whole lines.

## An adjective said about a person is one sentence per form, not per person

The owner asked for adjective cards to carry *I am tired* as well as
*tired*, so a sentence could say تعبان اليوم — *I am tired today* — with no
pronoun. `{{pronoun-is}} {{adjective}}` already made أنا تعبان اليوم; what
was missing was the sentence with nothing in it saying who.

**Not written on the card.** Nine *I am tired*, *you are tired*… on every
adjective would be typing the same English rule into every card. The
English is worked out instead, from the person's label and the adjective's
own English — the same `beReadings` the pronoun's readings use — and the
form from the agreement table, so nothing on an adjective changes.

**One value per form, with every person it fits as alternatives**, rather
than one value per person. Without the pronoun, تعبان is *I (m)*, *you
(m)* and *he* at once; nine values would have made three Arabic sentences
three times each, listed three times for the teacher to approve and
marked as wrong whenever a learner gave a different person from the one
drawn. The owner chose "accept any person that fits". As alternatives,
the existing machinery does the rest: `checkEn` accepts any of them,
`castMeaning` shows one at a time where English is the prompt, and a
review sees three sentences, which is what there are. The cost is that a
verb in the same sentence cannot follow `{{adjective-is}}` — it carries no
single person, so a verb beside it finds no column and that sentence is
not asked, as beside a plain `{{adjective}}` before. The blank itself is
asked nothing about agreement. A sentence that needs a verb too writes
the pronoun.

**A person note may be left off in English.** "I am (m) tired today" is
how English → script says which form to write, and nobody types "(m)"
going the other way. `checkEn` accepts the expected English with a gender
or number note removed, and only such a note: "close (the door)" still
wants the door.

## A Person is one person unless it says more, and always a person

A Person card is asked its number and gender, and agreement needs both:
the feminine adjective picks *feminine singular*, the verb's *she* the
same. A teacher who answered the gender of ليلى and left the number blank
got ليلى تعبان and no verb sentence at all, with nothing to say why. And a
Person card is never asked whether it is a person or a thing — the answer
is obvious — so one marked plural matched neither the plural adjective,
which wants a plural of people, nor the feminine, which wants a plural of
things, and fell to the masculine singular.

**Now.** A kind of word may declare what it implies (`implies` on a
category); Person implies *singular* and *a person*. Filled in where the
card says nothing, when the word is lent to a sentence — `lendsInto`,
which the session, the review list and the preview all go through — and
never written to the card, so what a teacher answered always wins.
Gender is not implied: a name says nothing reliable about it, and a
sentence not asked is better than one asked wrong. Place is left alone
for now; the owner asked about people.

---

## New cards are mixed by kind, evenly rather than in proportion

**2 October 2026** · `src/scheduler.ts` (`byVariety`), `src/ArabicTrainer.tsx` (`varietyOf`)

Which new cards a learner meets used to be the front of the due list,
where every never-met card ranks the same and chance decides. That is a
draw in proportion to the material: eighty nouns and twenty sentences
meant roughly four nouns to every sentence, and nothing stopped a dozen
strangers held at once being all one kind.

Now each place at the front door goes to whichever kind is least
represented among what is already there, which is an even mix rather
than a proportional one.

**Why even.** A proportional draw is what chance already gave on average;
the complaint was that it gave nothing better than average, and on a deck
that is mostly one kind the average is the problem. Even is what "mixed"
means to a learner looking at a session.

**What it costs.** A kind with few cards is used up early: five sentences
in a deck of a hundred all arrive in the first day or two, and the deck's
last weeks are whatever it held most of. A proportional rule would have
avoided that and given the learner much less of what they asked for.

**What counts as a kind** is what the teacher says a word is — noun,
verb, name — and otherwise the card's own kind: phrase, sentence,
conversation, text, number skill. A word nobody gave a part of speech is
one kind of its own. Nothing finer: tags were considered and left out,
because they are a teacher's filing, not a kind of thing to learn.

---

## Numbers reach a learner only through a deck

**2 October 2026** · `src/numbers/generate.ts` (`fileIntoDecks`), `server/api/courses.js` (`set-deck-parts`)

A teacher's numbers used to go to every student of the language, outside
any deck. That meant they could not be handed out a part at a time, and a
student could not prep for them, since prep is by deck.

A deck now names the parts it holds, and a part in no deck is sent to
nobody. The other choice was to keep sending parts in no deck to everyone
and file the rest under their decks. That would have changed nothing for
anyone on the day it shipped, which was its appeal; it was turned down
because it leaves two ways for numbers to arrive, and a teacher who put
0 to 10 in Week 1 would still find 11 to 99 on every student's device
before Week 2.

**What it costs.** On the day it ships, students of a teacher who has
not put numbers in a deck stop being asked them. Their progress is set
aside, not deleted, and comes back with the part.

**Why parts, not words.** A deck names ranges — 0 to 10, telling the
hour — rather than the words for *forty* and *seven*, because a number
is built out of words, and a teacher picking words would have to know
which ones each number needs. The words come along with the part.

---

## A reading belongs to any name an adjective or pronoun answers to

**2 October 2026** · `readingNames`, `readingOf`, `readAs` in `src/variables.ts`; `aboutPersons` and `lendsInto` in `src/languages.ts`; `BlankScreen` offers in `src/card-editor.tsx`

The owner asked why "I am tired" was offered only on the general adjective
blank. There was no reason in the language: `{{adjective-is}}`,
`{{pronoun-is}}` and `{{is-pronoun}}` had been added as three names of
their own, reached only through the kind of word, so a blank built from a
group tag or a card's ID had nowhere to say it.

**Now the reading is an affix on any name.** `{{feelings-is}}` is the
adjectives tagged *feelings* said about each person; `{{tired-is}}` is the
one card with that ID; `{{is-ana}}` asks with one pronoun. `fillsOf`
adds the readings for every name that reaches an adjective or a pronoun,
so the three old names are this rule applied to the kind and read exactly
as before. A value carries its reading under the blank's own name
(`readAs`, and `aboutPersons` given the slot), which is the key `fillText`
already read, so nothing downstream had to learn about it.

**A tag with more than adjectives in it** lends only its adjectives to the
reading. The owner chose that over offering the choice only when every
card in the tag is an adjective. It falls out of the rule: only an
adjective or a pronoun fills a reading.

**What it costs.** A name ending in `-is` or starting `is-` could be a tag
of its own. Where somebody has tagged a card with it, it stays that tag
(`readingOf` asks the card's own names first), and the editor refuses a
new tag or ID that an adjective or pronoun would already read that way.
A reading may run three characters past the 24 a name is cut to, so an ID
of full length can still be read. A tag with both pronouns and adjectives
is offered the adjective's question; each card still reads its own way.

## What a language has is the language pack's to say

**2 October 2026** · `grammarOptions` on a pack and `dimsOf` in `src/languages.ts`; `HE_SUBJECT_PERSONS`; `aboutPersons`; `tests/language-isolation.test.mjs`

An audit of what the packs hold against what the app holds, asked for by
the owner after two weeks of sentence, verb and number work, found the
packs already carried every question's wording, every hint and the
marking — and found grammar still half outside them. The owner asked for
all of it to be fixed.

**The values of an axis are the pack's.** GRAMMAR was one list for every
language, and a pack only chose which axes it used, so Arabic and Hebrew
teachers were offered a *neutral* gender neither language has. A pack now
declares the values each axis offers and what each is called
(`grammarOptions`); GRAMMAR stays the superset a stored card is checked
against, so a value outside a pack's list is still kept and still read.
The second copy of the abbreviations (`NUMBER_SHORT`, `GENDER_SHORT`)
went: a tag reads the axis's own `brief`, with `short` for what stays
silent.

**Huế names who a form is said to.** The addressee axis was retired in
the first weeks because addressee is not a property of a word — *chó* is
*chó* whoever is listening — and greetings that do vary became plain,
unlabelled forms of one card. Unlabelled was the cost: asked for *hello*,
a learner had no way to know which of three was wanted, and a grid could
pair them only by chance. It is back, asked only where the old objection
does not reach: every kind of word declares the axes it is asked about
and none declares this one, so it is offered on phrases and sentences and
never on a noun. Its labels are Huế's own, in its address terms.

**Hebrew has a feminine for every person.** Its present tense varies by
gender in every person, and the table had one box each for *I*, *we*, the
plural *you* and *they* — the same fault 0.261 fixed for Arabic's *I*, in
four places. Twelve columns, the masculine keeping each old id so nothing
written moves; cells that do not differ are typed twice, as Arabic's
already are. *They (f)* picks a plural of women, and wins over *they (m)*
by being the more specific.

**A person is named beside a sentence, not inside it.** `{{adjective-is}}`
read *I am (m) tired*, the one place left where an exercise put grammar as
shorthand into the middle of English, against the rule that exercises say
it in whole words. The English is now *I am tired* and the value carries
which form it is — *masculine*, *feminine*, *plural* — by the name its
agreement table gives that column. It is shown where the words in a
sentence's blanks are already named (`lentTags`), and in the teacher's
sentence review. Marking accepts the note typed as well as left off.

**The guard reads the whole app.** The test that keeps a language's words
out of app code listed twelve files, and none of the sentence, verb,
pronoun or number modules written since was among them. It reads the
directory now, ignores comments (an explanation that أنا is *I* is not a
rule), and looks for Vietnamese as well as Arabic and Hebrew. Two strings
it had allowed went: the card sheet's placeholder comes from the pack, and
the first screen's wordmark is the app's own name rather than an
Arabic word every learner met whatever they were learning. Sentence-ending
punctuation is read off Unicode's classes rather than a list naming one
script's question mark.

**What it costs.** Hebrew's verb table is half as wide again for a
teacher to fill. The addressee tag on a Huế form is long beside a word
in the card list. Feedback lines that name a form are whole sentences with
gaps (`src/wording.ts`), which changes nothing on screen today and is
there for the day the app's own wording is translated.

## Counting reads the noun cards, and a number lends itself like a name

**3 October 2026** · `src/numbers/nouns.ts`; `countable` in `src/numbers/range.ts`; `homesOf` and `fillerCards` in `src/numbers/generate.ts`; `PartScreen` in `src/number-system-editor.tsx`

Three choices made together, because the number screen was rebuilt around
the parts of the numbers (0 to 10, 11 to 99, counting things…) and each
part needed somewhere to stand.

**The nouns a counting question counts are the teacher's noun cards.** A
system used to carry its own short list, because no card could say a word
was a pair; one can since 0.207. The stored list is no longer read and is
dropped on the next save. A system's `nouns` is filled in wherever it is
rendered — from the teacher's cards on their screen, and from the course
cards a learner holds on theirs, so a learner is only asked to count words
they are being taught. The cost: a teacher whose nouns lack a plural, a
pair form or a gender has counting parts that stay shut until those cards
are finished, and the part's screen says which. A noun is judged per part
by rendering it (`countable`), so a noun without a pair form still counts
from three; judging the whole list at once, as before, would have let one
unfinished card hold every counting part shut for good.

**Which part a box sits on is worked out, not declared.** Each part's
numbers are built from a stand-in system with every box filled in with its
own slot name, and a box goes to the first part whose numbers use it. A
composer that changes how it builds a number moves its boxes with it, and
Huế's 11 to 99, built only out of the words for one to ten, ends up with no
boxes of its own — which is the truth, and its screen says so.

**A part fills a sentence's blank the way a name does.** A part answers
to fixed tags (`partTags`: its own, like `0-10`, and `number` or `count`) —
chosen names on the system were tried in 0.316 and replaced in 0.317,
since a tag a teacher has to invent is one more thing to get wrong and
the same tags in every language can be written into any sentence without
setting anything up. A sentence with one of them is filled with
a number from that part, written out by the composer, and a counting part
fills it with a number and a noun in agreement. The numbers are made into
cards that are borrowed and never asked (`drill: false`), so they climb
with the sentence through the frame's own record of having met them — the
rule `valuesAt` already had for names — rather than through the part's own
schedule. Reading the part's schedule instead was considered and turned
down: a sentence answered right would then have had to credit a skill whose
questions it did not ask. Each part lends at most `FILLERS_PER_PART`
numbers, spread over it and the same on every device, so the sentences a
teacher reviews are the ones a learner is asked.

---

## A noun is laid out in boxes, and a person or an animal has two sides

**3 October 2026** · `nounLayoutOf`, `nounBoxes`, `placeNounForms`,
`stampNounForms`, `leadFirst` and `NounEditor` in `src/card-editor.tsx`;
`GRAMMAR.human` in `src/languages.ts`; `genderUnsaid` in `src/verbs.ts`;
`readNounCard` in `src/numbers/nouns.ts`

The owner asked why a noun card was not preset the way an adjective is.
Not with an adjective's boxes: an adjective changes with the noun beside
it, and a noun does not change gender — كتاب has no feminine. What a noun
changes is its number, so a noun card is one box per number the language
offers (singular, plural, dual), already marked. A person or an animal is
the exception the owner raised next: معلم and معلمة, قط and قطة. Those
get the same boxes twice, a masculine side and a feminine one.

**The question that decides it was already on the card.** Person or thing
was asked of every noun in Arabic, for agreement. It gained a third answer,
an animal, which agrees as a thing does (a plural of animals takes the
feminine singular) and is laid out as a person is. Hebrew is asked it too
now; nothing in Hebrew agrees with it, so there it only chooses the layout.

**Nothing new is stored.** A box is read off the number and gender a form
already carries, on every render, so a stored card opens with its marked
forms in their boxes and a form marked plural moves into the plural box
the moment it says so. What a box adds is written onto the form on save
(`stampNounForms`), and taken off its answers, where an answer's own
grammar would otherwise win. A form whose answers disagree with each other
is left exactly as it was, in a box or not: marking it would be saying one
thing about two words. A form that fits no free box is shown under the
boxes with its grammar still asked, so nothing a card carries is hidden.

**An empty box is not a form.** It is drawn from a blank and becomes a form
on the first keystroke (`fillBox`). Six empty forms on every person, each
with a table of pronouns, would have been six things for the save to drop
and for every list of the card's parts to step over. The block is keyed by
its box rather than by where its form sits, so it is not redrawn under the
teacher's fingers when it becomes real.

**Either side alone is a card.** The card's own word is the first form and
has to be written. Where it is empty and a box further down is not, the two
change places (`leadFirst`), pronouns and all; the empty one stays in its
box and is not saved. On an existing card this only happens if the teacher
empties the card's own word, which moves that word's progress to the form
that takes its place — the one case where this can shift a schedule, and
an unusual thing to do to a card that is in use.

**"Add a form" went, for the reason an adjective never had it**: the boxes
are the forms, and a second spelling is a second accepted answer. A
one-of-them word (تفاحة beside تفاح) was kept as its own card until 0.888
gave it a box — see "The word for a kind and the word for one" — and the
form a noun takes after the numbers three to ten belongs to counting.

**A gender nobody said is not guessed.** An adjective beside a singular
noun with no gender took the word itself — the masculine — so an
unfinished feminine noun was met beside the wrong form. Now, where saying
either gender would have picked a different form, the sentence is not
asked with that word (`genderUnsaid`), which is what a verb beside it
already did. Where the gender changes nothing — a dual, a plural of things
— nothing waits. This reaches a Person card with no gender as well: رامي
with none used to take تعبان and now takes nothing until he is given one.

**Counting reads the right side.** A card holding both plurals was counted
with the first plural written, which could be the other side's;
`readNounCard` now takes the plural and pair of the singular's own gender.
Counting the feminine side as nouns of its own was left for later.

**Revisit if** a language turns up whose nouns change for something the
boxes do not cover, or if teachers start writing unit nouns (تفاحة) on the
same card as their collective — that would be a case for a box of its own.

---

## Palestinian three to nineteen have one word before a noun

**3 October 2026** · `src/numbers/ar-PS.ts`, `src/numbers/nouns.ts`, `src/languages.ts` (`optionRules`), `src/number-system-editor.tsx` (`TwoWordsBlock`)

The number screen asked for three to nineteen twice before a noun: once
before a masculine noun and once before a feminine one, and picked between
them by the noun's gender. That is the written language's rule — ثلاثة
كتب, ثلاث بنات — and not the dialect's, which says خمس ولاد and خمس بنات
with the same word. A teacher writing the dialect typed it twice and their
students saw it twice, under two labels that suggested a difference; a
teacher writing the written forms had the written language's agreement
taught as the dialect.

**One box.** Three to nineteen take `standalone` and `construct.m`, and
`construct.m` is labelled *before a noun* through `SlotSpec.faceLabels`, so
Hebrew — whose three to ten do change with the noun's gender, and which
shares the face — keeps its own labels. The word stays stored where it
was, so a learner's progress on that face of a number card carries over.

**What was written in two is not guessed between.** Most systems hold the
same word in both boxes, or one box only, and read as one word with no
question asked (`beforeNoun`). One that holds two different words is not
settled by the app: under the written rule the box before a *feminine*
noun held the dialect's word, so keeping the masculine one by default
would usually keep the wrong one. The teacher is shown both and taps
theirs (`twoWordsBeforeNoun`, `keepOneWord`), and until they do, their
students are asked exactly what they were asked before. A correction
written for one gender (`3|construct.f`) is the same question about a
whole number. The number screen opens on the system with everything that
is not a question folded into the one box (`tidyBeforeNoun`), so a word
kept only in the old feminine box shows where it is used, and a stale copy
cannot turn into a question when the box it copied is changed later.
Nothing is migrated on the server; a system nobody opens keeps its old
behaviour indefinitely, which is the cost.

**The t of days and months is the noun's.** A few nouns take a t after
three to ten that they have nowhere else — خمس تيام beside أيام, تشهر,
تلاف. Historically it was the numeral's feminine ending; in the Levant it
is heard as the start of a special plural, and where it is written in
Arabic script it is written on the noun. Some textbooks transcribe it on
the numeral in Latin letters (*ḫamest‿iyyām*), which is the same sound. So
it is a box on the noun's card, *Special plural after 3–10 (days,
months)* — *Plural after 3 to 10* until 0.399, see the note below — Arabic only and
offered on nouns only (`GrammarDim.optionRules`), read by counting as
`CountedNoun.plCounted` and used for three to ten alone. A form in it
starts out of practice and out of sentences: it is said inside a counted
phrase and nowhere else. Thousands were already handled: the thousands box
is only used after three to ten. This replaces 0.320's note that such a
form "belongs to counting".

**Until 0.892 no learner was ever asked it.** What an answer may hold was
read off the shared list of numbers, and this one is only on Arabic's own,
so it was put back to "does not apply" on the learner's device and counting
fell back on the plural. Stored values are now read off the shared list and
every pack's together. Two things follow. A device that already holds the
cards would not have asked for them again until a teacher changed the deck,
so it now remembers which reading made its cards (`MATERIAL_READING`) and
asks once when that moves on. And the form is never asked on its own, so it
can never be cleared: what has to be known before three of something is
counted is still its ordinary plural.

**Not done.** A counting question still expects one answer — the first
spelling in each box — so a second accepted spelling of the plural or of
this box is not accepted in a counted phrase. That was true of the plural
before and is unchanged. And the t can only be written on the noun; a
teacher who wants it on the numeral in Arabic script would need a second
box, which was weighed and left out until someone asks.

**Revisit if** a teacher asks for خمست أيام spelt that way, or for a
counted phrase to accept more than one spelling.

**Renamed in 0.399.** The owner read the four boxes — Singular, Plural,
Plural after 3 to 10, Dual — as four ways of counting, which left the
plain plural to be the one above ten, and asked why Arabic was not counted
with the singular there. It is; the names said otherwise. A noun's boxes
start folded where they are empty, which this one nearly always is, so the
line under it that says which nouns want it was never read. The box is
now *Special plural after 3–10 (days, months)*, from `optionRules.box`,
since a radio has no room for the example; the radio says *special plural
after 3–10*, and the abbreviation on tags and narrow rows is *special pl.*
rather than *pl. 3–10*, which beside *pl.* made the same suggestion. The
line under the box says what every other noun does instead. Nothing
stored changes: the value is still `counted`.

**Reordered in 0.401.** The owner asked for the boxes in the order
singular, dual, plural, special plural — one, two, several, which is also
the order a number counts them. The boxes follow the axis's options, so
the options moved, and with them the radios on every kind of word, which
is wanted: one order wherever number is asked. `normDimValue` does not
depend on the order, since no two values share their first letters.

---

## Five stretches of the number line, and a save that publishes

**4 October 2026** · `NUMBER_RANGES` and `partsNow` in
`src/numbers/types.ts`; `partTags` and `handOnSplit` in
`src/numbers/generate.ts`; `save-system` in `server/api/courses.js`;
`src/number-system-editor.tsx`

**0 to 10 and 11 to 99 are 0 to 9, 10 to 19 and 20 to 99.** The owner
asked for smaller parts, and the lines are where the work is: the
digits, the teens (a pattern of their own in every language here), and
the tens with the joining word. Ten went with the teens rather than the
digits because it is the first number of two figures, and where a
language builds its teens on it, that is where they start. One list now
serves all three languages, since the stretches never differed.

**Nothing anybody had on the old parts is lost, through one field.** A
new part names the part it came out of in `was`, and three things read
it: `handOnSplit` gives a learner's schedule on the old part to each new
one (onto a device that has never held the new one, as with counting),
`partsNow` reads a deck that stored the old id as holding the new parts,
and `partTags` keeps answering to the old blank, so `{{11-99}}` in a
sentence is filled from 10 to 99. Decks are not rewritten on the server;
they are read through `partsNow` wherever a deck's parts are read, and
store the new ids the next time a teacher changes them. The cost:
`{{0-10}}` now never draws 10, and a sentence approved under the old
draw may meet numbers the teacher has not seen and wait for review.

**Save publishes.** There was a Save and a Publish, and students got the
version last published. The owner asked for one button. The record of
what students get is unchanged — `save-system` now writes it — so a
device or a server from before this reads it as it always did, and
`sign-system` is kept for a build that still calls it. What is given up
is a teacher saving work in progress without students seeing it.

*0.348:* students are now sent the saved system itself, and the signed
record is no longer read. While it was, a system last saved before Save
published, and never published, reached no student. It held a "nothing
published" record that only the gone Publish button could replace, and
a deck holding only numbers arrived empty. A system published and edited
since before the change is sent as last saved too, because a save is
what students get.

**The number screen lists; other screens edit.** Its only control was
Save, and everything it saved was edited somewhere else. Each part, the
clock, and the numbers written out by hand ("Correct how a number is
said", which was the list called *What a student will be asked*) is a
screen with Save at its top right. Leaving one with unsaved changes asks
Save / Don't save / Cancel, because the screen it goes back to has no
Save to keep them with.

---

## What a number answer credits, word by word

**4 October 2026** · `tokenCards` in `src/ArabicTrainer.tsx`;
`cardsOfToken` and the clock's cards in `src/numbers/generate.ts`

An audit of progress on the numbers found the range side sound — each
part has its own schedule, is held at Cleared until the words it is built
of are learnt, and carries across the split — and the word side short in
four places, all in the line that turns a rendered answer into the cards
it credits. It looked every word up under the numbers document alone, so
a time's clock words (the time document's cards, and minute expressions
named `minute.N` in a rendering but `min.N` as cards) were never credited;
it credited the lead form, so a face with a schedule of its own — the
feminine, the word before a noun — never was; it skipped counted nouns,
which are the teacher's noun cards; and a time written out by hand was
not a card at all. `tokenCards` now resolves each token through
`cardsOfToken`, the mapping `wordsOfRange` already used to file the same
words into decks, so what a part brings into a deck and what an answer
credits are one answer. The rules for how far a credit moves a word are
unchanged (`fillerMarks`): right answers only, never starting a word's
own schedule, moving it only where it was due.

---

## A number waits on its words, one number at a time

**4 October 2026** · `askingsKnown`, `askKnown`, `wordsOfAsk` in `src/numbers/generate.ts`; `knownNumbers`, `keptToNumbers`, `gridCompany`, `companyOf` in `src/ArabicTrainer.tsx`; `within` on `Question` in `src/types.ts`

A range used to be asked from the day it arrived, beside the words it is
built of, so a learner met *forty-seven* before they had met *forty*.
Now each number waits until every word in it is recognised (level two
of the word's own ladder, through `reachedLevel`), which is the test a
word's attached pronouns already wait on.

**Per number, not per range.** The other choice was to hold a whole range
until all its words were known. That is simpler, but it shuts 11 to 99
until *ninety* is learnt, even though 47 could already be asked. So the
draw is filtered. `steeredAsk`, which leans towards a word of the part
not yet learnt, now chooses only among the askings whose words are
recognised; failing that, the plain seeded draw is kept when every word
in it is recognised, and otherwise the seed picks among the askings that
are. A learner who recognises every word is asked exactly what they were
before.

**Recognised, not learnt.** `partsOf` judges a part's words by whether
they are learnt, which is the bar for calling the part learnt. Waiting on
that before asking a number at all would hold 47 back for days after
*forty* and *seven* could be read, and the number is one of the places
those words go on being learnt. A
range none of whose askings can be put is left out of the pool, and out
of the home screen's count.

**What does not wait.** A word card the learner does not hold, cannot
practise, or that has nothing to ask does not hold a number back, because
it could never be recognised. An asking written out whole by a teacher,
such as noon on the clock, has no card behind it; it is asked once the
range has opened on some asking that is built of words, never before.

**A session of numbers alone keeps to numbers.** When every card in it
comes from a number system, no exercise that stands the word in a phrase
is dealt, no phrase is attached to the others, and each question carries
`within: "numbers"` so that its wrong answers and grid company are drawn
from number words alone. It is judged per session rather than per card,
so a mixed deck still borrows sentences as before.

**What it costs.** Learners part-way through a range whose words they
have not climbed see it pause. Reading what is known walks every asking
of every range (tens of milliseconds), so the result is cached against
the system and the set of words known, and is only read again when a
word crosses into recognised.

---

## What a sentence's blanks admit is worked out once, and kept

**4 October 2026** · `filledRow` behind `rowLead` in `src/verbs.ts`; `ASKED_IN` and `askedIn` in `src/ArabicTrainer.tsx`; `TABLES_OF` behind `tablesOf` in `src/languages.ts`; `reviewPool` in `src/review.ts`; `fillersFor` and `whyStarved` in `src/card-facts.ts`; `tests/blank-pools.test.mjs`

**Why.** The owner found the app much slower over a few days. Timed on a
generated collection of about 750 cards (nouns, adjectives, verbs with
their tables, phrases, two-blank sentences, conversations, numbers and
times), moving on from an answer took 1.29 s against 0.40 s a week before,
starting a session 1.69 s against 0.35 s, launch 1.56 s against 0.69 s and
Progress 0.49 s against 0.15 s. Every release was timed back to 26
September, and the step is one commit: 0.262, a verb in a sentence agreeing
with the blank beside it. `askedIn` lost its early return, so every
sentence with two blanks now filters every word that could fill them, and
each verb cell asks `isRowLead`, which rebuilt the verb's whole table to
answer — once per cell, per sentence, per question type, and again after
every answer, since an answer changes the cards and every index is rebuilt
from them. About seventy per cent of moving on from an answer was spent
there. The cost grew faster than the collection: half the cards was 2.3
times slower than before, all of them 3.2 times.

**What it is.** Three answers kept rather than worked out again. The
filled cells of each row of a card's table, held against the card object.
Which of a blank's words each sentence admits, held against the sentence's
form, the list it was filtered from and the language a card with none of
its own is read in, and thrown away whenever the indexes it reads are. And
each pack's tables, held against the pack. The teacher's lists read a
frame's blanks once per call where they read them once per word. Moving on
from an answer is now 0.34 s on the same collection, starting a session
0.27 s, launch 0.71 s and Progress 0.18 s.

**Why keeping them is safe.** A kept answer goes wrong when what it was
read from changes underneath it, or when it depends on something it was
not kept against. Nothing in the app writes into a card where it stands:
the editor, an answer, a sync and a course refresh all hand back a new
object, so a changed card is one the row cache has never seen. A pack's
tables are declared once and never written, and nothing that reads a
blank's words changes the list it is handed. The one thing found that the
blanks' answer was not kept against is the language on screen, which a
question in another language moves part-way through a render without any
index being rebuilt; it is kept against that, as `TYPE_CACHE` already is.
The fixed build was compared with 0.330 on the same cards — what every
form can be asked, every card's standing, every kind of session and every
sentence filled, as loaded, after edits, after answers and across a
language switch, and the teacher's lists — and nothing differed; the same
comparison does catch a build without the language check. A full session
walked on both, with the clock held still, asked the same questions and
saved the same progress. `tests/blank-pools.test.mjs` fails if an edited
verb stops reaching its sentences, if the language check goes, or if
dealing a large collection takes a second again.

**What it costs.** The rule that nothing writes into a card in place was
a habit; the row cache now depends on it, and says so where it is kept.
Memory is a few small maps per verb and per sentence, released with the
cards.

**Found and left alone.** How far each word has climbed (`valueReachOf`)
is worked out part-way through setting up the indexes, before the verb
cells still behind their row's gate and the owners of the lent words are
set, so it reads those as the previous setting up left them. The indexes
built when the app opens can therefore fill a blank a little differently
from the same cards set up a second time. It has only been seen in a
collection made up to look for it. And `TYPE_CACHE` is kept
against a form's own language rather than the one a card with no language
is read in, which matters only to a learner of two languages holding cards
saved before cards said which language they were in. Both are the same in
0.330 and unchanged by this; each would be a change to what is dealt, not
to how fast, and is left for a decision of its own.

## Palestinian three to nine hundred are boxes, not corrections

**4 October 2026** · `src/numbers/ar-PS.ts` (`AR_SLOTS`, `tidyHundreds`), `src/numbers/migrate.ts`, `src/numbers/generate.ts` (`homesOf`)

Three hundred to nine hundred are one word each in the dialect and cannot
be built from *three* and *hundred*. Until 0.334 they had no box: a teacher
wrote each one out under the part's samples, where it was kept as a number
written out by hand. That is where a correction goes, not where a word is
looked for, and the teacher who asked for this went to the words and found
only 100 and 200.

They are now seven optional boxes, `hundred.3` to `hundred.9`, beside the
other two. The composer says a written-out number first, as it always did,
then the box, and builds from `hundred.n` only where the box is empty and
the bare word is written; neither written, it asks for the box. Opening the
editor moves anything written out for 300 to 900 into its box with its
transliteration and recording, and `migratedFrom` names the written-out
card so `handOn` carries a learner's schedule to the box's card. Old number
cards for those values now fill the boxes on migration too.

**What it costs.** Hebrew and Arabic no longer ask for the same boxes;
seven more rows on the 100 to 999 screen. The bare *hundred* is never
reached for once the seven are written, so `homesOf` now puts a box no
number reached for beside the others in its group, rather than on the last
part. The thousands, which fuse the same way, are left as they are; nobody
asked, and it is the same change again if they do.

## A number is filed under its decks and nothing else

**4 October 2026** · `generate` and `fileIntoDecks` in `src/numbers/generate.ts`, `pullCourses` in `src/shared.tsx`

The owner asked why students had a deck called "Palestinian Arabic
numbers". Every card a number system made was tagged with the language's
name and "numbers", so a learner looking for the word for forty would find
it where they look for words. That was written when numbers went to every
student outside any deck, and the tag was the only filing they had. Since
numbers reach a learner only through a deck (see *Numbers reach a learner
only through a deck*), `fileIntoDecks` files each card under the decks
that hold it, and the old tag stayed beside those as one more deck on the
learner's side: every part a teacher had handed out, whatever deck it was
in.

**Now `generate` tags nothing** and the decks are the cards' only tags.
The fold takes a course card's tags from the fresh copy, so devices that
already hold the old tag lose it on the next refresh; progress is kept by
the fold as for any other change of wording.

**What it costs.** A learner who had picked the old tag to practise, or
named it in a prep, finds it gone; a prep that named only it reads as
empty, which is what a prep says of a deck a teacher has deleted.

## Counting is a question a stretch asks

**4 October 2026** · `src/numbers/types.ts` (`COUNTING_STRETCHES`, `countingOf`, `MERGED_INTO`), `src/numbers/range.ts` (`RangeCheck.counting`, `countingWarnings`), `src/numbers/generate.ts` (`handOnCounting`, `anyOfKind`), `src/shared.tsx` (`foldForms`), `src/number-system-editor.tsx` (`WordGrid`)

Counting things was three parts of its own beside the stretches — 1 and 2,
3 to 10, 11 to 20 — drawn where the counted word changes shape. A teacher
thinks in stretches, and of counting as one more thing a number does, so
the owner asked for it to go inside them. Each stretch now asks *How would
you say this? · 3 books* with its own numbers, from one rather than nought.

**One skill, two families of question.** The stretch's form carries both
markers, so the counting exercise is one more on its ladder, at the top
beside writing the number out — counting comes once the stretch can be read.
The draw is the stretch seen through `countingOf`, which is the same range
marked as counting, so every probe, draw and filler that already knew how
to count a noun works unchanged on it. **Counting never holds a stretch
back**: whether it can be asked is `counting` on the stretch's check, apart
from `open`, and needs the stretch open and one noun card countable across
the whole of it. Nor does it hold back the stretch above: whether the one
below is cleared, which 10 to 19 waits on, is read off its number
questions alone (`stretchOpen`).

**What a learner had is moved, not copied.** The stretch is usually already
on the device with schedules of its own, and the fold keeps a held card's
schedules over a fresh one's — so a hand-on written into the fresh card
would vanish. It rides as `carried` instead: the fold adds those beneath the
learner's own, never over one, and never stores the field. 0 to 9 takes 3
to 10 before 1 and 2, because it holds more of it; 10 to 19 takes 11 to 20.

**Nouns are judged by kind.** Every stretch counted with is a probe of forty
numbers, and every noun card a teacher holds is a noun to check: two hundred
cards made the editor ten times slower per keystroke. What stops a noun
being counted is its gender and which faces are written, never its words,
so one noun of each kind is rendered and the rest share its answer — held
to the slow way in a test. For the same reason a counting asking is worked
out with one noun per gender, and the noun asked is any of that gender,
drawn on the question's own seed.

**What it costs.** The teacher can no longer put counting in a deck, or
leave it out, apart from the numbers; a deck that held a counting part now
holds the whole stretch. 0 to 9 counts only once a noun card has its plural
as well as its pair form, where "1 and 2" used to start without one.
Counting now reaches past twenty, which the Palestinian golden table
checks to a thousand; Hebrew's has no counting rows, as it had none
before. `{{count}}` in a sentence may now be any number of things, not
one to twenty; the old `{{count-3-10}}` tags are filled from the
stretch's counted phrases that fall inside them.

## A number's word waits with its stretch

**4 October 2026** · `src/numbers/generate.ts` (`homeStretch`), `src/ArabicTrainer.tsx` (`quietUnits`)

0.338 made the stretches wait on one another and left their words alone,
so a beginner's first custom session was the digits beside *nine hundred*,
*two thousand* and *a million*: every word the teacher had written, from
every part. The owner, practising as a beginner, read that as the numbers
not being bottom up at all, and from a learner's chair it is not.

So a word card waits with the stretch it belongs to — the one whose
screen it is on, which `homesOf` already works out — and a number written
out by hand with the stretch its number is in. It is quiet while that
stretch is, through the same `stretchOpen`, so it keeps its schedule and
opens the moment the stretch does. A word whose stretch the learner does
not hold waits on nothing, as the stretch would not; the clock's words are
another system's and wait on nothing either.

**What it costs.** A word now has a second gate beside "recognised
before its numbers are asked", and the two point the same way: a stretch
opens, its words come in, and its numbers follow as the words are
recognised. A learner whose 0 to 9 slips back off cleared loses the
teens' words from their sessions as well as the teens, until it is
recovered.


## A number in figures is typed on the number pad, and marked as a number

**4 October 2026** · `src/languages.ts` (`answersInFigures`, `numeralMeanings`, `checkAnswer`), `src/ArabicTrainer.tsx`

The owner asked that an answer that is only a numeral — 5, 81, 10384 —
bring up a phone's number pad. Two questions have one: writing a number
in figures, always; and the meaning of a word whose meaning is a number,
which every word card a number system builds has (`en` is the slot's
label, "40" or "1,000", or the digits of a number written out by hand).
The second is read off the card: every accepted meaning must be figures,
digits alone or grouped in threes, so "five / 5" keeps the letters it can
be answered in. A time is left out because a number pad has no colon.

Looking at it turned up the marking under it. Those meanings went through
the English marking, which splits on commas — so *1* was right for
*1,000* — and forgives one letter in four, so *3000* was a typo of
*2,000* and marked right, and *7* for *8* was "very close". That is the
fault the figures mode was made to stop, never carried over to a word
whose meaning is a figure. A meaning `numeralMeanings` accepts is now
marked the way figures are: exact or wrong, with the notation forgiven.

**What it costs.** On a word's meaning, the pad coming up says the answer
is a number before the word has been read — a small hint, taken on the
owner's request. A meaning that only might be a number ("1, 2") is read as
words, so it keeps the English marking and the full keyboard.

## A session fills to its length, and the one reason it may not

**4 October 2026** · `src/ArabicTrainer.tsx` (`buildSession`, `buildManualSession`, `buildWeakSession`, `cutAtLength`, `MAX_ASKS_PER_UNIT`), `tests/session-fill.test.mjs`

A session took a number of cards worked out up front from its length and
the average card, and never went back for more. A card with fewer
questions open than the average left it two or three short in twenty; a
grid counted as one question though it asks five words; and a beginner,
whose new words come ten at a time, got half the session they chose. Twice
in one day a short session reached the owner before any test noticed.

**Now every builder fills to its length.** Cards are taken one at a time
until their questions reach it, and the next is taken while a question
falls out as it is dealt. When every card the session may use is in and it
is still short, each form is asked more — whatever else it has open, then
the same questions again, a round at a time — up to `MAX_ASKS_PER_UNIT`
(four). The ten-new-word limit is kept;
the owner chose asking each new word more over letting more words in.

**Short is agreed in one case: not enough material** — every card the
session may use, each asked four times. Fix mistakes and Weak skills, whose
material is what is going wrong, are covered by it, and so is Not seen
lately. `tests/session-fill.test.mjs` walks every session against five
learners, four kinds of material and three lengths, and fails on any short
session not in its `AGREED` table. Each entry there is an exact size with
its reason, so a bug cannot shelter under one, and an entry nothing matches
fails too.

**What it costs.** Weak skills used to ask a failing question once and
stop, on the grounds that padding a short session was the button lying
about what was wrong; it now asks only what is wrong, but asks it again to
the session's length. A beginner's long session repeats each new word up to
four times in a sitting. A skill is never asked the same exercise twice in
one sitting, since its number is drawn once and the repeat would be the
same number.

## A number is learnt in its own figures

**4 October 2026** · `src/languages.ts` (`own2ar`, `own2num`, `own2time`, `unless`), `src/numbers/generate.ts` (`inOwnFigures`), `src/offers.ts`

The owner's rule: a number, or a number skill, counts as learnt only once
the learner knows it in the figures the language writes it in — ٣, not 3.
Since 0.315 a number card had carried those figures and shown them on its
screen, and nothing ever asked them, so "learnt" could be reached without
ever reading one.

"Learnt" is the top of a card's ladder answered right twice more on its
own schedule, so the top is where the figures go. In a language whose pack
has `numerals`, the question that writes a number out from figures shows
the language's own and nothing else — the word from ٣, a stretch from ٤٧,
the clock from ٠٧:١٥ — and the question it replaces declares `unless` the
card carries them, so a card is never asked both. The questions further
down that show figures show both, ٤٧ · 47, so the figures are met on the
way up rather than first at the top.

**A key of its own rather than the old key with a new prompt.** The old
key's passes were made reading 3. Keeping it would have counted a learner
from before this as having proved ٣, which is the one thing the rule says
they have not; the owner asked for those to be proved again. So a number
learnt before this goes back to its top level not started: cleared once
the new question is right twice running, and learnt once it is right twice
more on time — the usual few days.
Nothing else on the card moves, and the old key's state stays on it,
unread.

**What it costs.** A range question still credits the words that stood in
it, now under `own2ar` for a word that is one number, and under `en2ar` for
a word with no figures of its own — *hundred*, *and* — through
`NUMBER_FALLBACK`. Counting things (*3 books*) stays in English figures:
the noun beside it is English, and the figure question at the same level
is what the passes wait on. Hebrew and Huế have no `numerals` and are
untouched.

## A session's length is screens, and a grid is one

**4 October 2026** · `src/ArabicTrainer.tsx` (`cutAtLength`, and the filling in `buildSession`, `buildManualSession`, `buildWeakSession`), `tests/session-fill.test.mjs`

For one release a session's length was counted in questions, with a
matching grid as the five words in it: twenty questions was twenty
questions whichever exercises they came as, but a session of twenty with a
grid in it read "1 / 16" on its counter. The owner chose screens: a
session of twenty is twenty on the counter, and a grid is one of them.

A grid takes several planned questions onto one screen, so a session
filled to its length in questions comes out short in screens. Each
builder now deals its grids, sees how many screens they took, and fills
again by that much — on top of what it already has, not on top of the
length, which it may already be past — until the screens reach the length
or there is nothing more to add. A session with grids in it asks a few
more words than one without; that is the cost of the counter meaning what
it says.

## Which decks a course holds is the course's say

**4 October 2026** · `server/api/courses.js` (`linksOf`, `withLinks`, `dropFromCourses`, `canEditModule`, `attach-deck`)

A deck being in a course is written twice: the course lists the deck's id,
and the deck lists the course with the day it was added. Every write to
either was a read, a change in memory, and the whole record written back,
so two requests touching one course at once each wrote over the other.
Several decks taken out together, or one taken out while somebody joined,
left decks that no longer named the course while the course still sent
them. The two lists were read by different screens: students are sent
the course's list, and the teacher's course page, Manage decks and a
deck's settings read the deck's. So the owner's course page said one deck
while the same course gave its students seven, and Manage decks had no way
to take out decks it did not show.

Two changes, because either alone leaves the bug half there.

**Every write to a course or a deck goes through `updateJson`.** That is
adding and removing decks, membership, joining, renaming, language, codes,
and renaming, locking and setting the numbers parts of a deck. Each changes
the record as it is when the write lands, so none can undo another. Only a
record being made for the first time, and a restore, which writes a backup
back exactly as it was, still write whole.

**The course's list answers, and the deck's own list is kept only for the
date.** Every deck the server hands a screen has its `courses` worked out
from the courses that list it (`withLinks`), carrying the date the deck
recorded where there is one. Who may change a deck, who may read its cards,
and which courses a deck that is deleted comes out of are all read the same
way. The course's list wins because it is what students are sent: making
it the answer changes nothing any student has, and only makes the
teacher's screens show what is really there. Taking the deck's list as the
answer would have silently withdrawn decks from students on the strength
of a record already known to be unreliable.

**What it costs.** Nothing repairs the stored deck lists. A deck that forgot
its course stays that way until it is next added or removed, and nothing
reads that list for membership any more. Working the links out means
reading every course, so who-may-change-this checks, saving a card that
is in a deck, and reading a deck's cards each now read the course records
too. A teaching site has few courses, so this costs less
than the deck reads around it. The lists of which ids exist (`index:`) are
still written whole and can still lose an entry the same way; nothing has
been seen to go wrong there, so they are left for another time.

## A deck's number parts are said with whether they reach anybody

**4 October 2026** · `partsWaiting` in `server/api/courses.js`, `deckSize` in `src/shared.tsx`, `BACKUP_PARTS` in `src/spaces.tsx`

A deck names its number parts, and each student's device builds them out
of the teachers' words. A part is built only once every word it needs is
written, and one gap holds every later part shut. So "5 number parts" on
a deck could mean nothing at all reaching a student. That is what the
owner met after a restore that brought back no numbers, because no part
of a backup held them (they were in the server's manifest and in no
`BACKUP_PARTS` entry, so the app dropped them both ways). They now ride
with Cards, as clearing already had it.

**Worked out on the server, by the device's rule.** `partsWaiting` reads
the numbers of everyone whose material reaches a student of a course that
holds the deck — its owner, and each such course's teachers and the
owners of its other decks — in the deck's language. A part counts as
ready if `rangeChecks` opens it in any of them. my-decks and
admin-overview carry the answer, and set-deck-parts answers with it; it
is never stored. The teacher screen fetches its decks again after
numbers are saved, since that is what moves it.

**What it costs.** A student in several courses can be sent numbers by a
teacher of another course too, which this does not count, so in that
case a part can say "not ready" when it does reach them. Working this
out renders each part's sample numbers once per teacher and language on
every deck list. That is a few hundred numbers, less than reading the
cards beside them.

## A number waiting on its stretch counts towards a percentage

**5 October 2026** · `towardsLearnt`, `ladderedOnceOpen` and `climbOf` in `src/ArabicTrainer.tsx`; the Progress tab's deck rows

The owner's rule for every percentage: how far along the learner is in
fully learning all the cards it covers. A number's words wait with their
stretch, and a stretch waits on the one below (`quietUnits`), so a
waiting number has nothing to ask and stands on no level. Every
percentage left out cards on no level, so a deck of all the numbers was
measured over the stretches reached so far. It read 90% to a learner who
knew 0 to 9's words (10 of 49 cards), and fell to 50% when 0 to 9 was
learnt and 10 to 19 opened.

**A card on no level still counts if it is only waiting.**
`towardsLearnt` reads such a card through the quiet gate
(`ladderedOnceOpen`), as it will stand once its stretch opens. A number
nobody has begun is then on level one, not started. One a slip below has
shut again keeps what it had earned, and its part reads its words the
same way, so a slip costs the part that slipped and nothing more. A card
that can never be asked, with no material or nothing the teacher asks,
is still left out. The ring, the saved-session tiles, the prep tile and
the Progress tab's decks all read `towardsLearnt`, so they cannot count a
waiting number differently.

**What it costs.** Only the percentages, and the "learnt of n" beside the
ring, change. Everything that deals a question or puts a level on a card
still reads `laddered`, which keeps a waiting number quiet. So the
Progress tab's level tiles show fewer cards than its decks count, and the
ring's band draws waiting numbers on level one with the other cards
nobody has started. Verb tables also open a row at a time, but the word
on a verb's front (or the cell that matches it) is met the day the card
is and never waits, so a verb always stands on a level and this change
does not touch it.

---

## A building block is cleared before anything is built from it

**5 October 2026** · `valuesAt` in `src/variables.ts`; `valueReachOf`,
`standsAsShown`, `fillFor`, `knownNumbers`, `waitsOnBlocks`, `CLEAR_DAYS`
in `src/ArabicTrainer.tsx`; `askingsKnown`, `askKnown` in
`src/numbers/generate.ts`; `shown` in `src/cast.ts`

Supersedes "A value stands in a hole only as far up as it has climbed
itself" (14 September), and the recognised bar on a number's words (0.330).

A **building block** is any card used inside another card: a word in a
sentence's or a conversation's blank, a word of a number or a time, the
noun a number counts. The name was chosen for being plain and unused;
*component* already meant the number words and the screen's own pieces.

**The bar was "as far as the question", and it let the word be the
question.** A word answered once — and missed — stood in a sentence asking
what it meant; a word never yet written from its meaning stood in one
asking for the whole sentence to be written. Numbers asked 47 once *forty*
and *seven* were recognised, which put the writing of *forty* inside the
number. The sentence and the number are meant to practise what is built
from the words, and cannot while the words are what is unknown.

**Cleared, not learnt.** The owner chose cleared — up every level of the
block's own ladder — over learnt, which adds two reviews on separate days.
Cleared can be bought in an evening, so a keen learner waits a day or so;
learnt would have added at least four days to every sentence and number,
for everybody.

**In the form shown.** The feminine an adjective agrees into, the person
a verb is drawn in, the face a numeral wears, the plural a number counts:
each is a form with its own ladder, and it is what the learner reads. The
pool still holds the lent word; the form actually put up is checked where
the sentence is filled, and a combination that fails is passed over for
the next one rather than waited on — the turn moves only on a right
answer, so waiting would have held a frame on a combination that could not
be asked. The same walk a reviewed card already took.

**What has no ladder is introduced by what it stands in.** A name, a card
not practised on its own, and now a form lent and not asked on a card that
is otherwise practised — which used to read as never met, and so never
stood anywhere. Their record is the frame's `met`, as before.

**What it costs.** Sentences and numbers arrive later, by the time it
takes to clear their words: about a day for a keen learner, several for
one who sits down once a day. A sentence or a number part already met and
now waiting holds no place among the new words, or a learner part-way
through a course would find new words held back by cards that cannot be
asked. The deck's earliest date adds `CLEAR_DAYS` for a sentence whose
words are not cleared; that figure is the pace simulation's measured day
and a half, rounded up, not a new measurement, because the simulation
models words alone. Number parts waiting on their words are not yet
counted into that floor.

---

## The ten figures are cards, and writing in them waits on them

**5 October 2026** · `numeralCard` and `fileIntoDecks` in `src/numbers/generate.ts`; `dig2fig`, `fig2dig`, `fig2own`, `ar2own`, `clock2own`, `time2own` and the `own` answer mode in `src/languages.ts`; `numeralsKnownOf`, `numeralsOf` and `NumeralPad` in `src/ArabicTrainer.tsx`

The owner asked that learners can both read and write numbers in Eastern
Arabic numerals (١٢٣), and that progress counts it. Until 0.363 only reading
was asked: the top of every number's ladder showed ٤٧ alone.

**The ten figures are ten cards, not a question on every number.** Written
figures are positional — ٤٧ is ٤ then ٧, in the order 47 is written — so
writing any number in them comes down to the ten. A question per number
card (40 → ٤٠) would be dozens of near-identical questions; a card per
figure is a schedule per figure, which is what comes back to ٤ and ٦, the
pair that get confused. Each has `digit` on its form, so only its two
questions can be asked of it: read (`dig2fig`, level one) and write
(`fig2dig`, level three). Generated from the pack's `numerals`, so a
language without its own figures has none. Filed under every deck that
holds any part of the system.

**Full numbers are written on the ranges.** `fig2own` (47 → ٤٧) and
`ar2own` (the number in words → ٤٧), and the clock's `clock2own` and
`time2own`, all on level three: writing from a cue. A range draws a
different number each time, so this practises whole numbers without
repeating one. The owner chose words → ٤٧ specifically, as practice in
both. It tests two things at once, so it is asked only once the ten are
cleared (`afterNumerals`, read by `availableTypes` through
`numeralsKnownOf`). After that, a miss is a miss on the words. Before
that, the four are not on the ladder at all, so nothing waits on figures
never met. The early level-one question still accepts 47 or ٤٧.

**A range is learnt only once the ten are.** `cardStandings` holds a range
at Cleared while any of its system's figure cards is not learnt, as it
already did for its words, and `heldFigures` lets the screen say
"numerals" rather than "words". The Progress tab's Numbers section has the
ten as a tile of their own.

**Marked on the figures.** The `own` mode accepts only Eastern Arabic (or
Persian) digits, forgiving notation as `fig` and `clock` do. The right
number in Arabic numerals is not wrong: it comes back `western`, and the
screen asks once more, the way a one-letter slip does. Reading a figure
(`dig2fig`) can't be answered by copying it back.

**The pad is always up.** A laptop keyboard has no ٤ and a phone's number
pad only has 4, so for most learners the keys under the box are the only
way to write the answer. The box asks the phone for no keyboard.

**Names.** Eastern Arabic numerals for ١٢٣ (`numeralsLabel` on the pack,
with an example where an instruction has room) and Arabic numerals for
123, everywhere a learner reads them. `numeralsNote` carries "Indian
numerals", the name Arabic speakers use.

**What it costs.** One more question per range, and ten more cards. The
first time the ten are cleared, each range gains two level-three
questions, so the level above shuts, and so does the stretch that waits on
it, until those are answered right twice in a row. Learners usually do
that in a sitting. "Learnt" on a range now also waits on the ten figure
cards' own reviews.

---

## A number is asked for in one wording

**6 October 2026** · `WRITE_FIGURES`, `HEAR_FIGURES`, `figuresInstruction` and `instructionFor` in `src/languages.ts`; the question line in `src/ArabicTrainer.tsx`

Three questions asked for the same thing — type this number in 123 — in
three wordings: a range said "Read the number, then write it…", one of the
ten figures said "Write this numeral…", and a number word (ثلاثة, meaning
"3") said "Write in English", although its answer is marked as a number
(`numeralMeanings`). Now the written ones all say "Write the number in
Arabic numerals (123)" and the heard ones "Listen, then write the number
in Arabic numerals (123)" (since 0.367 both say "Write in Arabic numerals
(123)": the owner asked for the shorter line, and the play button already
says to listen). The two strings are constants, used by
`num2fig`, `dig2fig` and `rec2fig` directly, and by `ar2en` and `rec2en`
as `figuresInstruction`, which `instructionFor` picks when every meaning
of the card is a number. Only the line changes: which questions a card
gets, how they are marked and their levels are as before.

---

## A session syncs when it stops, not after every answer

**6 October 2026** · `syncAfterChange`, `SYNC_SOON_MS`, `SESSION_SYNC_MS`,
`SESSION_END_SYNC_MS` in `src/sync.ts`; `owed`, `armSync` and the effects
beside them in `src/ArabicTrainer.tsx`

The owner asked whether the app was what made their phone warm. A sync is
the whole document both ways: pulled, merged and pushed back, uncompressed.
On generated collections with a handful of answered exercises a card,
that measured about 2.3 KB a card, so roughly a megabyte each way at a few
hundred cards. It ran four seconds after every change, and every answer is
a change. A session was therefore a round trip per question, and the
radio, one of the hungriest parts of a phone, never got to rest.

**Answers wait, and the moments that matter send.** While a question is
being put, the first change after a sync arms the next trip three minutes
out (`SESSION_SYNC_MS`). Later changes leave that trip where it is rather
than pushing it back. The session stopping (finished, out of time or left)
sends after a second and a half (`SESSION_END_SYNC_MS`), and the app being
put away (`visibilitychange` to hidden) sends at once. Those are the
moments another device is likely to be picked up. Outside a session
nothing changed: a change goes up four seconds after the last of a run of
them.

**What it costs.** During a long session the shared copy, and so a second
device, can be up to three minutes behind instead of seconds. The device
itself loses nothing, because every answer is written there as it is
given, as before. A trip cut short when iOS suspends a hidden page goes at
the next launch.

**`owed`, not `unsaved`.** Whether a change still has to go up used to be
read off the count of changes not yet on the disk. That count drops to
nought when the disk write lands, so a change made while a trip was in
flight was usually written down, counted as sent and left for the next
answer (finding 11 in `docs/AUDIT-progress-durability.md`). With answers
no longer each starting a trip, that hole would have held them for
minutes, so it is now a flag of its own: cleared as a trip sets out, set
by any change after that, and set back if the trip fails. A failed trip
does not retry by itself. The next change, the session's end, putting the
app away or the connection returning sends it.

**Why not send less instead.** Sending only what changed, or skipping the
download when the server holds nothing new, would make every trip smaller.
Both reach into the server and the merge. Fewer trips was the bigger saving
for the smaller change, and the other is still worth doing if collections
grow into the thousands.

---

## The numeral pad's figures are shuffled per question

**6 October 2026** · `NumeralPad` and its `deal` prop in `src/ArabicTrainer.tsx`

In counting order, the phone-keypad layout of 0.366 gave the answer away:
the fourth key was ٤, so a learner could write ٤ by position without
recognising it. The twelve-key shape stays; which figure is on which of
the ten figure keys is shuffled with the app's one `shuffle`, memoised on
the question number (`qi`) so the keys do not move while the learner is
typing. The cost is the phone-dialler familiarity 0.366 argued for, which
the owner judged less important than having to read each figure. A
keyboard that has the figures still types them directly.

---

## Practice can no longer only cost: one slip keeps the passes, and cleared opens what is next

**6 October 2026** · `markedState` in `src/grade.ts`; `knownCard`, `cardStandings`, `stretchOpen`, `stretchCleared`, `wordsCleared` and `quietRows` in `src/ArabicTrainer.tsx`

The owner practises numbers only, in a custom session, gets nearly
everything right, and was stuck on 0 to 9 with the same questions coming
round. A simulated learner on the golden Arabic system, in that set-up
(four sittings a day, one answer in twelve wrong), showed why: 0 to 9
reached Cleared in about a week and was still there after three, waiting
on more cards in week three than in week two. Three rules made that, and
each changes here.

**One miss keeps the passes; two running take them.** A wrong answer put
a card's passes back to nought. Practice before a card is due can never
make a pass (`cameRound`), so every extra sitting could take passes and
never give them, and a small set drilled all day lost them faster than the
calendar handed them back: half the answers in the simulation were early,
four in five in Ultimate. The ladder forgives one miss and shuts a level
on two (`missedTwice`); the passes now follow the same line.

**A number part is held at Cleared on its words being cleared, not
learnt.** 0.324 and 0.363 held it until every word and all ten figures
were learnt, which for 0 to 9 is twenty cards with their passes made at
the same moment, with any slip taking one back. Each word still has its
own way to learnt and the Numbers section still counts them by it; the
part asks that they are known. `partsOf` and `numeralsOf` carry `known`
beside `validated`, and steering still reads `validated`.

**A stretch opens when the one below is through: its own questions
cleared, or every word it is built from cleared, whichever comes first.**
The stretch's own questions were the only way. A stretch shares its
session with every word it is built from, so it is about one question in
thirty and its questions alone held the next stretch shut for days, and
shut it again when the ten figures added two questions to it. Words alone
were tried first and measured slower: a stretch asks only numbers whose
words are cleared, so it often clears before the last spelling of the
last word does, and 10 to 19 opened on day 6 to 12 instead of 4 to 7.
Either way through, as the front door's `throughDoor` does, is never
slower.

**A verb's next tense opens on the one above being cleared, not
mastered.** Mastered is a four-day gap on every cell, which no practice
brings forward. The owner asked for "cleared opens what is next" in
general, and this was the other place a wait was on time rather than on
work. Pronoun cells already open on their word reaching level two.

**Measured.** Six seeded runs each, custom Regular, 0 to 9 and 10 to 19,
four sittings a day, 8% wrong, 21 days: 0 to 9 learnt in 4 of 6 (none
before), the rest waiting on one word (3 to 8 before); 10 to 19 opened
on the same day as before. Ultimate: 1 of 6 learnt and the rest waiting
on one or two (14 to 17 before). The simulation is not a test in the
suite; the rules each have one.

**What it costs.** Learnt is easier to reach: a card with a single slip
in its passes still gets there, and a number part is learnt with some of
its words still making their own reviews. The past tense of a verb can
come the same week as its present. The deck estimate (`workloadOf`)
already counted passes owed and nothing it restates changed.

**Revisit if** learners report cards marked learnt that they do not know:
the first thing to look at is a miss that is not followed by a second.

## A comma in a meaning is part of it, when marking too

A learner reported three times that "He is cold, he wants a jacket"
(k5b6526eedb99, بردان بده جاكيت) was marked wrong, typed out in full with
or without the comma. `checkEn` split the expected English on `/`, `;`
and `,`, so the meaning became "He is cold" and "he wants a jacket" plus
the whole field with every alternative in it: the full sentence matched
nothing, and either half was marked right.

**Now.** `checkEn` splits on a slash or semicolon only, as `readAlike`,
`meaningsOf` and the other checkers already did. `normEn` drops the comma,
so the phrase is right with or without it. The comma split had been kept
on purpose, as generosity to a hand-written card listing two meanings with
a comma; the owner chose the slash as the only separator.

**What it costs.** A card written "big, large" no longer accepts "big"
alone. It wants a slash. The transliteration check still splits on a
comma; nothing has been reported there, and it was left as it was.

## A prep can aim at Cleared, and the deck picker moved to shared

**6 October 2026** · `src/ArabicTrainer.tsx` (`PrepTarget`, `workloadOf`,
`climbOf`, `towardsLearnt`'s `reach`), `src/shared.tsx` (`ModuleSwitch`,
`PickSheet`)

The owner asked for a prep to aim at Cleared as well as Learnt, with the
home tile's numbers following. The target is on the prep, defaulting to
Learnt so a saved prep means what it meant. One number decides "far
enough" everywhere (`reached`), so the tile's ring, its sessions a day,
the forecast on the prep screen and whether the prep is done cannot
disagree. Aiming at Cleared drops the passes from the work and puts the
floor at `CLEAR_DAYS` (twice that for a card whose words come first)
rather than `LEARN_DAYS` — the same measured figures, not new ones; the
estimate is no better checked than the Learnt one was.

The prep's decks are chosen with the card editor's `ModuleSwitch`, as
asked. It and `PickSheet` moved from `card-editor.tsx` to `shared.tsx`
rather than the trainer importing the card editor, which loads on its own
and would otherwise be pulled into every student's first load. The
picker's sentences, which spoke of putting a card in a deck, became
overridable (`words`).

## Numbers are followed through their decks, waiting ones included

**6 October 2026** · `src/ArabicTrainer.tsx` (`ModuleScreen`, `workloadOf`)

The owner asked for the Numbers section on Progress to go: a deck that
holds numbers is the place to follow them. Its word-by-word view went with
it. The deck tile already counted a number waiting on its stretch (see
`towardsLearnt`), but the deck's own screen and `workloadOf` read only
`laddered`, so they left those out: the screen listed the parts being
worked on and none of the rest, and the forecast and a prep's sessions a
day counted no work for them. Both now read a waiting card through
`ladderedOnceOpen`, as the percentages do. On the deck screen it is listed
last, under "Opens later". In the forecast it carries its whole ladder,
with the floor of a card whose building blocks come first
(`CLEAR_DAYS + LEARN_DAYS`) — a stand-in, not a measurement.

## Matching recordings is the word grid with sounds on its tiles

**6 October 2026** · `src/languages.ts` (`recmatch`, `isGrid`,
`isListening`), `src/ArabicTrainer.tsx` (`MatchGrid`, `withGrids`,
`gridFor`), `src/offers.ts` (`heard`)

The owner asked for a matching exercise with recordings on the left and
words in the script on the right, and set two things against the proposal
that came before it: five pairs, not three or four, and tiles that look
and behave exactly as the word grid's do — the empty circle, the numbers,
and a tap on a paired tile freeing it, which on a sound tile means that
hearing it again frees it too. So it is the grid with a flag on it rather
than an exercise of its own: one `MatchGrid`, one dealing (`withGrids`,
now per kind of grid), one marking. The play icon is drawn inside the tile
rather than being a button, because the tile is the button and one inside
another is not allowed; one player serves the whole grid so a second tile
stops the first.

It stands on level 2, beside the word grid. **What that costs:** a card
with a recording now has one more question to pass before level 3 opens,
and a card already past level 2 has it to answer too — the same price the
picture exercises charged in 0.244. Cards without a recording are asked
exactly what they were.

At the same time, "Learn more" and the card's note are gone from under
every grid. They spoke of the first word only and never said which; the
owner preferred nothing to five times as much.

## A number blank is a run of stretches

**7 October 2026** · `src/numbers/spans.ts` (`spanTag`, `readSpan`, `spansThrough`, `mixed`), `src/variables.ts` (`fillsOf`, `valuesForTurn`), `src/card-editor.tsx` (`RangeTicks`, `BlankTap`, `renameBlank`)

The blank list offered every stretch's tag, the old tags kept for sentences
written before the split, and the general `number` and `count` — a dozen
rows for one question. The owner asked for two rows, Numbers and Counting
things, and ticks for the stretches, any number of them making one blank.

**Ticks that touch, named bottom to top.** A run is written from its first
stretch's bottom to its last one's top — `0-99`, `10-999`, `20-plus` — so
the name reads as what it holds. One stretch is its own tag and all five is
`number` or `count`, so nothing written before means anything new. Runs
with a gap were ruled out with the owner: the name would have to list them.

**Nothing is written on the fillers.** `fillsOf` adds the runs a filler's
own stretch is inside, off the name alone, so a filler carries no more
`fills` than it did (they are capped at twelve) and a run nobody writes
costs nothing.

**Stretches in turn, not numbers.** The rotation walks a blank's values in
order, and they arrive a stretch at a time, so `{{0-99}}` would be ten
digits before any teen. `mixed` deals the stretches round in turn, the same
order for the same list, so a count is still a sentence — and each stretch
comes up about as often as the others, which the owner chose over every
number equally (eight times in ten 20 to 99).

**Changed by renaming.** Tapping a number pill opens its ticks; the new run
replaces the old name in every field, and the tenses and agreement said
about it move with it.

## Eleven digits, and the billions a part of their own

**7 October 2026** · `src/numbers/types.ts` (`NUMBER_CEILING`, `NUMBER_RANGES`), the three composers, `src/numbers/range.ts` (`askFor`)

Check a number read the first seven digits of whatever was typed, so a
teacher who typed 800,413,901 was shown 8,004,139, said in full, as if
that were what they had asked. The owner asked for numbers under twelve
digits to be said as typed, by the check and in what students are asked.
The ceiling is now 99,999,999,999.

**Why a sixth part rather than a longer fifth.** Up to 999,999,999 is
said with the words for a million and below: the count in front of
*million* is just a number under a thousand. Past that needs a word no
system had: *billion*. A part opens only when everything in it can be
said, and its probe always includes its top number, so stretching
"1,000 and over" to eleven digits would have closed it for every
language until a teacher wrote that word, and taken it away from every
learner on it. So 1,000 to 999,999,999 keeps its id and stays open.
1,000,000,000 and over is new, and waits on its words the way any part
does.

**What it costs.** A part is a stretch drawn evenly, so most questions in
the thousands part are now nine-digit numbers, where they were mostly
seven. Because its top changed, every question already drawn from it
comes back as a different number once. Neither is new in kind: the part
was already mostly its biggest numbers.

**What a sentence calls it.** A stretch's tag was read off its id, and
the thousands keep the id `numbers:1000+` so nobody's progress or deck
loses them. Read that way, its tag and the run of it with the billions
would both have been `1000-plus`. Tags are now read off a stretch's ends
(`stretchTag`): the thousands answer to `1000-999999999`, and
`1000-plus` is the run from 1,000 to the top, which is what a sentence
written with it before meant. Such a sentence is now filled from the
billions too.

**The draw.** One draw from the seeded generator is 32 bits, about four
billion values, and the billions span about a hundred billion. Taken
alone it would only land on every twenty-third number or so. A range
wider than one draw takes a second one below it. Every range that fits
in one draw does exactly what it did, so no other question changes.

**The words in the golden tables.** مليار, מיליארד and tỷ were added to
the three golden systems so the tests can reach the ceiling. No reviewer
has read them, and no table row says how a billion should come out. They
are the tests' words, not the app's: each teacher writes their own.

## A face that counts things is asked with a thing

**7 October 2026** · `src/numbers/generate.ts` (`countedAt`, `faceAsk`),
`src/offers.ts` (`COUNTED_FACE_TYPES`), `src/ArabicTrainer.tsx`
(`castFace`, `withFacesWaiting`, `KnownNumbers.face`)

The owner's rule: the counting-things version of a number is never
practised without a noun. Each such face is asked as a small sentence made
under the hood — the number and one of the learner's noun cards in the
shape the number puts it in — and shown to nobody as a card. The owner
chose: a noun the learner has already cleared in that shape (the bar every
building block meets), a different noun each time round, nothing asked
while no noun fits, and the progress earned on the bare face kept.

Which faces count is read off the composer, not declared: a face counts
wherever rendering a number with a noun reaches for it (probed with a
stand-in noun of each gender), at its own number, or failing that twenty
above it — Arabic and Hebrew two's gendered words meet a noun only inside
22, which the owner agreed is where they are asked. Hebrew's bound three
to nine before *thousands* is reached for by no noun and is asked as it
was. The card's own word is never a counting face.

The face stays on its card with its own id, so its schedule is where it
was: no new item, and nothing to hand on. It is asked only the keys it
climbed when bare that still make sense for a phrase made fresh each time
— read it (`ar2en`) and write it (`en2ar`, `own2ar`) — and not the
recordings, transliterations or grids, since nobody recorded or spelled
out the phrase whole. The ask is drawn as a range's is, on a seed that
moves on a right answer; the cast form carries the other words as tokens,
so the noun is credited the way a counted number credits it, and the
face's own word is left out of them so it is not marked twice.

A face with no noun to pair with is quiet, as an unopened row is: no
question, no place among the new words, its schedule kept. And it no
longer stands among the words whose clearing opens the next stretch,
since counting never holds a stretch back.

## The play button in the grid of recordings is a target of its own

**7 October 2026** · `src/ArabicTrainer.tsx` (`MatchGrid`), `src/index.css`
(`.at-matchplay`)

Reverses the 6 October call that a sound tile is one target. The owner
asked for the play button to be its own tap target, drawn wider than tall:
it plays and does nothing else, and the rest of the tile picks the tile up,
pairs it or frees it as a word tile does. Listening along the column to
find a word should not disturb the pairs already made.

A button cannot hold a button, so a sound tile is a `div` with
`role="button"`, focusable, taking Enter and Space as a tap; the play
button stops its click and keys reaching the tile. Word tiles stay plain
buttons. Pressing play on the tile already playing stops it.

## One card per meaning, and which cards share a side is never stored

**7 October 2026** · `src/meanings.ts`, `src/ArabicTrainer.tsx`
(`siblingStateOf`, `siblingsAsked`, `availableTypes`, `submit`),
`src/card-editor.tsx` (`MeaningsBlock`, `CarryAsk`), `src/spaces.tsx`
(`MeaningSplits`), `src/shared.tsx` (`splitFromHeld`)

The owner wants each meaning learnt, scheduled and put in decks on its
own, in both directions: one Arabic word with two English meanings (صَبِر:
cactus, patience) and one English word with two Arabic words (right: صح,
يمين). Meanings inside one card, sub-cards under a parent word, and a
dictionary of words and meanings were weighed and turned down: the first
cannot put a meaning in its own deck without rebuilding decks, the second
is a new kind of card, the third rebuilds everything. A card is already
one schedule and one set of decks, so a card is one meaning.

**Linked by what they say, not by a stored link.** Two cards *collide*
when the side a question shows reads the same: the word (script,
transliteration, recording) or one accepted meaning. Nothing on a card
names its siblings. The owner intends to teach from languages other than
English later, and on the meaning side whether two cards collide depends
on the learner's language — right collides in English and not in French
(juste, droite) — so a stored link would be wrong for one of them, and
stale after any edit. The index is built from the learner's own cards,
so a sibling they don't study changes nothing. Vowel marks and tones are
kept when comparing words: صَبْر and صَبِر can be told apart on screen.

**What a collision does.** A typed question gets a line under the prompt,
in the spot the form tag uses: the card's `clue`, else "not <the other
card's answer>" (the owner's pick over saying nothing). The other card's
answer is asked again unmarked, as often as it is given. A pick question
drops the sibling's units from its pool instead and says nothing. A
sibling answered the same way (both صَبِر read *sabir*) is no ambiguity
and is ignored. Matching grids needed nothing: they already keep two
tiles reading alike apart, which is exactly a collision.

**Reading and spelling are asked once.** Questions that show and want the
target language (`onlyAboutWord`) are about the word, not the meaning.
Among cards sharing a word, the one made first (then lowest id) keeps
them; the others drop them in `availableTypes`.

**Teachers.** "Another meaning of this word" saves the card and opens a copy
with every form, spelling and recording kept, every meaning emptied, and
no ID, clue, pictures or decks: the owner picked "no deck" so a meaning is
placed on purpose. "Another word for this meaning" opens a card with the
meaning only. The editor is keyed on an `opened` stamp so it remounts for
the next card. A change to the spelling, transliteration or recordings of
a form that another card still has identically (the card's own word by
place, other forms by name, which is how a copy lines up) asks whether to
carry it; empty and missing count as the same.

**Splitting** narrows each form whose meaning count matches the card's own
word, keeps pictures on the first card only, puts the new cards in the
same decks, and stamps them `splitFrom`. A learner's device seeds a newly
arrived card from the card it was split from, form by form, and only into
forms with no progress of their own. `splitFrom` and `together` are only
ever set by a save that sends them, never cleared by one that does not.

**Cost.** The word is stored on every meaning's card. A verb's second
meaning means writing its English again for every cell. Word counts go up
by one per meaning. The learning language is named in one constant,
`LEARNING_LANGUAGE`, for the day it is not English.

## In and at: بالشغل is taught, and every everyday spelling counts

**7 October 2026** · `checkArPS`, `checkTrPS`, `arInAtSpellings`, `trInAtSpellings`, `taughtInAt`, `alsoAcceptedInAt` and `meansPlace` in `src/languages.ts`; `taughtForm` and `castTaught` in `src/ArabicTrainer.tsx`; `AskedScript` in `src/shared.tsx`

Palestinian says "at work" as بالشغل more often than في الشغل, says both
with the article swallowed (biš-šuġl, fiš-šuġl), and writes the second as
فالشغل about as often as in full. The owner asked that all of this be
accounted for, that بالشغل be the form taught wherever a question shows the
Arabic, and that في still count, with a note giving the everyday form.

**Marking.** The pack's checker tries the card's forms, then the other
ways of writing its في and بـ. فالـ for في الـ is spelling and is accepted
everywhere, dictation included. بـ for في, and back, is a different word,
so it waits on the card's English: بـ is also "by" and "with", and في is
also "there is". Where the English reads as a place, the swap is made; في
before the article goes to بـ unless the English says otherwise; a heard
question never swaps. فالـ on a card is not read as في, because it is just
as often ف ("so") on the article.

**What is shown.** `castTaught` rewrites في الـ to بالـ on the question
(and on the tiles beside it) where the English is a place, and keeps the
card's wording as `taughtFrom`, which checkAnswer adds to the accepted
answers. Not on a heard question and not on a card with a recording,
because text that disagrees with the voice next to it teaches neither.
Only before the article: في بيتي and ببيتي are both everyday.

**The teacher's lists.** Examples and the review show the taught form, and
an "Also accepted" line underneath. Review fingerprints are still taken of
the card's own words. The taught form is a fixed function of them, so an
approval still covers exactly what the student sees, and no sentence
already approved has to be approved again.

**What it costs.** "A place" is read off the English, which is a guess. A
card whose English doesn't say "in", "at" or "on" is shown as written and
not swapped. That is the cautious side of the guess.

## A counted noun's English is the card's, never made up

**8 October 2026** · `src/numbers/range.ts` (`englishFor`),
`src/numbers/nouns.ts` (`readNounCard`, the `plural-english` gap)

The English a counted phrase is asked in used to guess a plural by
putting *s* or *es* on the singular wherever the plural box said nothing,
or said the same as the singular. A card whose singular read *Books*
came out *10 Bookses*, and 0.397 only patched the guess. The owner's
rule: plurals come from the cards alone. So a noun whose plural has no
English is not counted, and the numbers screen names the gap; a plural's
English is used as written, even the singular's own word. The one choice
left to the app is which of the two the English takes: the singular for
one, the plural for every other count, whatever the language's own noun
does after eleven.

## Which English words keep their capitals is the teacher's tick, not a list

**9 October 2026** · `src/capitals.ts`, `src/variables.ts` (`fitEnglish`,
`keepsCase`, `SPEAKER_COLUMNS`), `src/languages.ts` (`aboutPersons`)

0.408 cased a word dropped into a sentence the way English is written and
kept a list of words English always capitalises — I, the days, the
months, seven language names. The owner had the list taken out: it could
never be complete, and the teacher knows their own words. A word card
(not a person, place, verb, preposition or demonstrative) carries
`capitals`, the teacher's tick; ticked, its English is left exactly as
typed and only raised at the start of a sentence (the owner chose this
over "always starts with a capital", which would write "On Monday"
mid-sentence). The English only; the learnt language is cased as before.

*I* is kept by position, not by a word: a verb form typed in an *I*
column, the pronoun the Pronouns screen wrote for one, and the *I am* the
app writes in `{{adjective-is}}` (owner's choice over ticking verbs, which
nobody would remember). The abbreviation guess — a second capital letter —
stays. Cards the old list caught were ticked once (`tickCapitals`, in the
same stamped pass as the tag lift, now at v2); an explicit no is stored as
`false` so the pass never puts it back.

## Reports from students are the administrator's alone

**9 October 2026** · `server/api/courses.js` (`my-reports`,
`dismiss-reports`), `TeachSpace` in `src/spaces.tsx`

0.246 sent each report to every teacher who could change its card, so the
person who could fix it would hear. The owner reversed that in 0.412:
reports are for the administrator only. A report is a learner's word about
the course, and sometimes about its teacher.

**The endpoints stay and answer non-administrators with nothing** — an
empty list from `my-reports`, `deleted: 0` from `dismiss-reports` — rather
than a refusal, because builds from before 0.412 call `my-reports` when the
teaching space opens and should show no reports, not an error. The teaching
space hides its reports button and banner unless the account is an
administrator, so an administrator who also teaches keeps the screen.

**What it costs.** A teacher no longer learns directly that a card is
wrong, nor strikes a reported sentence from the report; the administrator
has to relay it.

**Revisit if** teachers are to see reports again, perhaps without the
student's name — the gate is the first line of each endpoint.

## The pace simulation has a learner who forgets

**9 October 2026** · `tests/pace.test.mjs` (`forgetter`, `mixedCourseOf`,
`honestLife`)

Every limit on new words was set by `tests/pace.test.mjs`, whose learner
answered everything right on a course of identical words. That shows what
letting more words in gains and never what it costs, and the claim that a
struggling learner is protected had never been measured. The owner chose to
measure honestly before changing any limit.

**The learner.** Each form has a hidden strength in days; recall falls off
as exp(-days / strength); a success grows it, by more the nearer it was to
being lost; a miss weakens it, never below where it started, since the
answer is shown and asked again. Calibrated to common figures (a word got
right twice in one sitting is recalled about two times in three the next
day), not fitted to anything here, and seeded. **The course** is mostly
nouns, half with a plural, some adjectives with a feminine, and every tenth
card a sentence built from them.

**What it found** (400-card course, 90 days, the limits as they stand):

| | met | learnt | answers right | known a month after |
|---|---|---|---|---|
| 1 sitting a day | 32 | 18 | 89% | 22 |
| 3 a day | 95 | 68 | 97% | 79 |
| 15 a day | 400 | 366 | 98% | 389 |
| 3 a day, struggling (half the memory) | 64 | 49 | 79% | 24 |

The perfect learner meets 46 words once a day on the same course, so
forgetting costs the steady learner about a third of their pace, and what
they meet they mostly keep. The keen learner is not harmed by the wide
limits — in this model. **The struggling learner is the finding:** new
words slow by only a third, they clear 61 words and keep 24 a month later.
Clearing — two right in a row, which one sitting can supply — lets words
out of the front door that memory has not held, so the claim that a
struggling learner "falls out" of the caps is only partly true.

**What it cannot see.** Nothing in the model makes one word harder because
many others are in play, so the cost of a wide pool shows only as each word
coming round less often. A real keen learner may do worse than this one.

**What it costs.** About six minutes more on the test run, mostly the
fifteen-a-day life; each life is lived once and shared between the tests.

## Every answer on a screen is one shape

**9 October 2026** · `src/chance.ts` (`lookAlikes`, `matchGroups`,
`matchSet`), `src/languages.ts` (`answerShape`), `src/ArabicTrainer.tsx`
(`pickChoices`, `nearNumbers`, `unitShapesOf`, `matesFor`),
`src/offers.ts` (the `mates` need)

The wrong answers beside a right one, and the tiles of a grid, were drawn
from anything the learner held, so a number among words or a sentence
among single words was chosen by its shape. The owner's rule: everything
on one screen is one shape — a number, or the card's kind (word, phrase,
sentence; the teacher's word type first, as `kindOf` reads it) — and
sentences within half and double each other's length where enough are.

Of the fixes offered the owner chose (1c) to make up a number's wrong
answers from `confusablesOf`, as the range questions do, rather than wait
for other number cards; and (2a) to hold grids to the same rule. Where a
word lacks company of its shape, the question is not offered at all
(the `mates` need counts by shape, and `ctx2pick` now asks for it too)
rather than asked with a give-away: the app already prefers a question
that waits to one that answers itself. Made-up numbers pass that need on
a number system's own cards, except in a grid, where every word is a card
somebody is marked on. A made-up number on the script side is kept only
when said in as many words as the right one.

## The session mix

**10 October 2026** · `src/session-mix.ts`, `src/session-layout.ts`,
`buildSession` and `mixCardsOf` in `src/ArabicTrainer.tsx`,
`tests/session-mix.test.mjs`, `tests/pace.test.mjs`

The owner replaced every rule about which cards a session practises with
one, worked out over a long conversation and measured on the forgetting
learner first (see the entry above). **One rule for every session**: a
pool (all cards, a prep's decks, the cards picked); three shares of 40%
cards in learning, 30% Cleared due, 30% Learnt due; empty places to
overdue Cleared, overdue Learnt, learning, then not yet due; cards
practised in the last three hours sit out unless overdue; new cards only
to fill the learning share's gap, never past 20 in learning in the pool,
none while overdue reviews pass three days' practice; asked-for cards on
top; a digit card rides with its word.

**What it replaced.** The front door (10, widening to 20 with practice),
the hand (60, growing to 400), `KEEN_DAY` ordering, `KEEN_POOL`,
`byVariety`, the half-hour and two-hour rests, `throughDoor`, and
`newWithin` — counting a custom session in its pool is now what every
session does. The Build screen's modes and Weak skills are the same rule
over a narrower pool or set of questions. Sessions went from 18 questions
to 20, so the shares divide ten cards exactly.

**Why two files.** The mix (which cards) is the part a future learning
mode would swap, so it holds nothing but that and reads nothing of the
app: the caller says where each card stands. The layout (length, how much
of each card, order) is everything else about a session's shape. Building
a question — the phrase, the number, a grid's partners — stays in the app.
The pace simulation runs the very rule the app does.

**Decisions inside it, and why.**
- *A question never asked on a card already met reads as due now*, not as
  never due: it is a level that has just opened. Read as never due, a
  learner's due cards sorted behind ones a week off.
- *Recent cards come last, not never*, so a pool with nothing else is still
  a session — the reason "being due" stopped refusing sessions.
- *Ultimate keeps no length*: the Build screen asks none, so it asks every
  question of every card the mix lets in, rather than 20.
- *Ultimate lets every new card in and leaves out reviews not yet due*
  (0.450, the owner's call): `everyNew` lifts both the 20-in-learning limit
  and the catching-up pause, and buildSession drops Cleared and Learnt rows
  that are not `dueAt`, unless asked for by name. Cards in learning stay,
  due or not. Nothing left gives the reason `none-due`.
- *The home screen's count reads a met card with a newly opened level as
  waiting*, not new: a learner with 88 number cards at the top of their
  ladder was shown nothing ready under the 20-in-learning limit.
- *`NEW_PER_DAY` for the prep forecast is 30*, measured at fifteen sittings
  a day never wrong (29–31), because the forecast's floor is the fastest.
- *Weak skills no longer leads with the worst-going card*: the universal
  order is easiest first. Within a card, what went worst is still asked
  first.

**Measured** (forgetting learner, mixed 400-card course, 90 days, two runs):

| | met (was) | known a month on (was) |
|---|---|---|
| 1 a day | 25–28 (32) | 23–24 (22) |
| 3 a day | 74–80 (95) | 67–75 (79) |
| 15 a day | 387–392 (400) | 376–378 (389) |
| 3 a day, struggling | 42–51 (64) | 22–36 (24) |

The prototype that chose the numbers predicted the struggling learner
keeping about a third more; the real rule varies too much between runs to
say that yet. The figures move because the session builder shuffles with
real chance; the pace file reads them as directions.

**Revisit if** keen learners find sessions repetitive (each card about three
times a day at fifteen sittings), or the struggling figure settles below
the old one over more runs.

## A stretch of the number line opens on most of its words below (0.416)

**What was wrong.** The stretch above 0 to 9 waited until every word for 0
to 9 was cleared at every exercise in every face, or until 0 to 9's own
questions were, and both were read afresh. One weak digit on one exercise
held everything above it shut, and one slip shut it again. The owner saw a
learner who knew almost every digit with nothing higher to do.

**What changed.** The word route now asks for most of the words below, 80%
rounded up (eight of ten; every word where a stretch has three or fewer),
and a word counts once it has been through its first learning on every
exercise, so a slip back to relearning keeps it counted. The stretch's own
questions still open the way they did.

**Why this is safe.** Each number is still asked only once every word in it
is cleared (askingsKnown). The stretch gate decides when the new words of
the stretch above start coming in; it was never what kept a learner from
being asked a number built on a word they did not know.

**Measured alternatives.** Dropping the gate (new words at the top of the
number line from day one) and opening on recognised words alone (still
all-or-nothing) were offered; the owner chose this one.


## The count at the top of a session holds its length (0.420)

**What was wrong.** A wrong answer puts its question back at the end of the
queue (requeueMissed), and the count read `qi + 1 / exercises.length`, so
every miss added one to the total. And when sound or the connection went,
requeueUnaskable dropped any question whose card had no other way to be
asked, so the total shrank too.

**What changed.** The session carries `missed`, bumped beside each requeue,
and the count (sessionCount) takes it off both sides: the total is the
length the session started with, and the number moves only on a question
got right. buildSession now also deals `backups`: one question each from
the pool's met cards it did not take, never listening, a grid, a scene or
a number range, up to one per question. requeueUnaskable puts the first
backup that can still be asked in place of a question it would have
dropped; the session keeps the ones not yet used. Same-card swaps still
come first. Only once the backups run out does the session get shorter.

**Also.** The offline re-check compared lengths alone to decide nothing
had changed, which skipped same-length swaps; it now compares question by
question. A miss on the last question no longer plays the end-of-session
sound, since the question comes straight back.

**Choices the owner made.** A connection dropping is handled the same as
"can't listen right now"; the button's own note stays; with no backups
left, the session gets shorter rather than ending.


## A scene's missing word can be a short word with its own card (0.429)

**What was wrong.** A scene's missing word was any word of three letters
or more (hideable), and nothing shorter, whatever the course taught. A
word card's own phrase question (ctx2pick, ctx2ar) blanks the card's word
at any length. So بس, taught on its own card, was asked in its phrases but
never in a scene, and a learner asked whether the two rules agreed.

**What changed.** gapsOf also takes a short word when a card the learner
holds, in the scene's language, is that word: the language's context
matcher asked both ways round, so harakat are set aside but a peeled
prefix is not (بك is not the card for بِ). Worked out per language by
taughtShortOf in the trainer, alongside the context index, and held in
dialogs.ts (setTaughtShort), since dialogNeedMet is asked of a card alone.
Long words are asked exactly as before, card or no card.

**Also.** Adding words to a scene's list moves which word each later
asking lands on; the walk still reaches every word in turn.

**Choices the owner made.** Of: leave both rules as they are; blank only
carded words in scenes; keep the long words and add short carded ones;
put the length limit on word cards' phrases too, the owner chose the
third.


## "Words this teaches" looks for every form of a card (0.430)

**What was wrong.** The editor's list of words a phrase or sentence
teaches (WordsUsed) offered a card only when the word on its front was
found in the text (findWordSlot on leadOf). A sentence saying "she wrote"
never offered the card for "he wrote", nor one using a plural the card
for the singular. Once ticked, buildContextIndex already looked through
every form of the card, so only the offer was missing.

**What changed.** The offer is worked out by wordsOffered in
context-index.ts, beside the index it feeds: every form of each
single-word card is tried, front word first and in the index's own order,
so the form named is the form that will be blanked. Where it is not the
front word, the row says "found as" that form with its English.

**Choices the owner made.** Showing the form found, rather than the card's
front word alone, so a card offered for a conjugation does not read as a
wrong match.


## A text is asked a sentence at a time, and read whole last (0.434)

**What was wrong.** A text's sentence questions (gap2pick, gap2ar, sen2en,
en2sen) were asked of the text's own word and walked its sentences by the
count of askings (castGap). So a sentence missed was never the one asked
again, the next one along was; and a level opened on two right answers
that could be two different sentences, leaving the rest of a long text
never asked before the text moved up. The read-through opened every text
with the whole paragraph, which the owner found long and full of unknown
words.

**What changed.** The four questions carry `bySentence`. On a text,
`dialogRoleOf` in offers.ts makes them line questions, so canAsk and
offersFor ask them of each line, and dialogNeedMet reads the gap and the
meaning off that line alone. castGap draws from the line's own words, and
the line's own id carries the schedule. Conversations are untouched: they
still walk their lines at the scene level.

The whole-text read-through (dlgwhole) stays on the text's own word, but
quietUnits holds it until every line is cleared at everything it is asked
(sentencesCleared). The introduction moved with the questions:
withReadThroughs puts a dlgread before each sentence's first question
while that sentence is unmet, showing the one sentence with its meaning
and pronunciation, and none before the whole.

**Progress is handed down, once.** carryToSentences, in liftItem, copies
the text's own state on each of the four questions onto every line that
has none, then marks the text's state `carried`. The mark is what stops a
sentence added later inheriting a standing it never earned. The text's
states are kept for the day it is turned back into a conversation.

**Choices the owner made.** Of: one exercise shown a sentence at a time;
each sentence its own exercise with the whole text read at the end; the
same without the whole-text reading, the owner chose the second. Texts
only, for now.


## A sentence of a text waits on most of its words (0.435)

**What was wrong.** A text came up whether or not the learner knew its
words, so its sentences were long reads full of words never met.

**What changed.** quietUnits holds a sentence of a text (sentenceWaits)
until the learner can say what most of its words mean. The words are the
learner's own single-word cards in the text's language found in the
sentence by sentenceWords (src/sentence-words.ts): every window against
every form, with the language's context matcher, the same one wordsOffered
uses for "Words this teaches", so the automatic matches count and not only
the ticked ones. A word counts once reachedLevel(…, 2) holds on the form
found — level one cleared, the bar "recognised" means everywhere else —
and a word with nothing to ask counts as known. The share is the number
line's STRETCH_SHARE, 80% rounded up, so three words or fewer want all.
The matches are cached by sentence and by a signature of the learner's
words, as ids looked up afresh, since an answer makes new card objects.

**Who it does not hold.** Only a sentence not yet met, and only in a text
whose own word is unmet: a sentence asked keeps going whatever happens to
its words, and a text begun before 0.434 has either handed its progress
down (carryToSentences) or carries it on its own word. A word with no card
is not counted, since nothing could make it known; 0.436 tells the teacher
which words those are.

**Choices the owner made.** Recognised rather than cleared (writing
included), because reading a sentence asks for its words to be understood,
not written.


## The text editor says which words have no card, and when a sentence is long (0.436)

**What was wrong.** Nothing told a teacher that a sentence of a text was
long, or full of words no card teaches. Since 0.434 every sentence is a
question of its own, so a long sentence is a long question; and since
0.435 a sentence waits on its words, which only words with a card can
ever satisfy.

**What changed.** SentenceCheck, under each sentence of a text in the
editor, reads sentenceWords against the teacher's own cards in the text's
language and lists the words left uncovered (`bare`), once each, and
warns when wordCount passes longSentenceOf: the language's `longSentence`
or twelve. Vietnamese gives twenty, since it writes syllables apart. A
blank is counted as a word for length, never listed as a word with no
card. Warnings, not refusals: a name or a word worth meeting in passing is
the teacher's call.


## Texts begun before 0.434 wait on their words too (0.437)

**What was wrong.** sentenceWaits passed over any sentence of a text whose
own word had a record, and any sentence with one. Every text practised
before 0.434 had both: the read-through was its first question, and
carryToSentences handed the text's records down to each sentence. So the
rule from 0.435 held back nothing a learner had already met, and the
owner went on seeing long sentences of unknown words on 0.436.

**What changed.** practisedAlone asks whether a sentence has a record of
its own: one that is not new and is not still the copy handed down, read
as a record matching the text's `carried` one in `updated` and `reps`.
Answering the sentence writes a new record, so it then counts. The text's
own read-through no longer exempts its sentences. And the text's own word
is quiet while any sentence waits, since a held sentence is no easier
inside the paragraph.

**Choices the owner made.** Of: holding back sentences of texts already
started; splitting a box of several sentences when practising; fewer
choices for long sentences, the owner chose the first. The cost, that a
text partly got through shows fewer sentences for a while, was put to
them.

---

## One answer to a box, and nothing typed inside one splits it

**13 October 2026** · `src/answers.ts` (`ALT_SEP`, `splitAlternatives`)

A card's accepted answers were kept in one string with " / " between them,
and every reader split on "/" or ";" — the checker on "," too, for a
transliteration. It dated from before the editor had a box per answer,
when a teacher typed the slash by hand. It split a text's sentence, "If it
were possible / you could only keep 3 apps…", into two halves that meant
nothing, and a learner was asked a question with nothing to choose.

The owner had the slash taken out altogether: answers are separated by
their boxes and by nothing else. What stands between them in the stored
string is now U+001F (the unit separator) followed by a line break. It
cannot be typed into a one-line box, and `oneLine` strips it from anything
pasted. It is a control character rather than plain white space because the
app trims fields on every save, and a leading line break — the place-holder
of a blank first answer, as in a transliteration written only for the
second — would have been trimmed away, handing it to the wrong word. The
line break after it is only so a raw value reads one answer to a line.

Still one string rather than a list, because the server, sync and five
hundred readers carry `ar`, `lat` and `en` as strings; changing the
separator changed what they mean without changing their shape.

**What it cost.** The owner chose not to guess which existing slashes were
meant as two answers: every slash on every card written before 0.439 is
now part of the answer it is in, including cards whose second answer was
added with the editor's + button, which saved a slash too. A teacher puts
such a card's answers back into separate boxes by hand; until then a
student has to give the whole of "office / desk". Progress recorded per
answer on the second of them is no longer read.

On screen, several answers shown together have a dot between them
(`SHOWN_SEP`), never a slash, so a slash a teacher wrote inside an answer
cannot be mistaken for the break between two.

## The subjunctive is practised in the verb's own examples, never as a word

**13 October 2026** · `src/examples.ts`, `src/variables.ts` (`verbReading`), `src/context-index.ts`, `src/offers.ts` (`EXAMPLE_TYPES`)

Palestinian Arabic's subjunctive — تاكل, the present without its b- — has
no English of its own. It only follows another word: لازم تاكل is *she must
eat*, بدي تاكل *I want her to eat*. 0.432 gave each form an English box like
every other cell, and there was nothing true to type in it: *(that) she
eat* is nobody's English, *her to eat* is wrong after *must*, and *to eat
(she)* puts brackets in the middle of every sentence it fills.

So the forms have no English box, and two things replace it.

**On a sentence card, the English says how to read the blank.** Three
words beside the blank's own name: `{{verb-who}}` (I, she), `{{verb-plain}}`
(eat, off the verb card's name) and `{{verb-to}}` (to eat, her to eat),
whose wish being the sentence's to say on `wish` where nothing in it is a
subject. They are readings of the one blank — `slotsOf` folds them onto it
— and are put together at fill time from the cell's column and the verb's
name, which a lent value now carries (`col`, `plain`). Modelled on the
pronoun's `{{pronoun-is}}`, with one difference: that is a blank of its
own in every field, and these appear in the English only, because the
Arabic has one gap where English needs two words.

**On the verb card, up to three examples with a gap.** `examples` on the
card, `{{verb}}` where the verb goes and the same three words in the
English. Each becomes a context — somewhere the form turned up — for every
subjunctive cell, through the same index phrases use, so the existing
gap-fill questions ask them with no new screen: picked out of the gap at
level 2, written into it at level 4. Level 1 is new: `ex2en`, what the
example means, the wrong answers being the same example in the other
persons. A cell of a row marked `examples` is asked those and nothing else
(`EXAMPLE_TYPES`); the example's English is on the screen from the start,
because there it is the only thing saying which person the gap wants.

**Why examples on the card rather than sentence cards.** A sentence card is
something to learn, with its own schedule and review; an example is not —
nothing schedules it, and what it costs a teacher is one line per verb.
The owner chose examples on the card, required once any subjunctive form
is written, so no form can exist that nothing asks.

**What it costs.** English that knows English: the persons' *who* and
*whom* are a table keyed by the app's column ids, as SPEAKER_COLUMNS
already is, and a test holds it to the Arabic pack. And English typed into
those boxes under 0.432 is kept on the cells but no longer read.


## A practised sentence waits on its words too (0.443)

**What was wrong.** sentenceWaits passed over any sentence with a record
of its own (practisedAlone), so a sentence practised before cards were
made for its words kept coming while its words were unknown.

**What changed.** The exemption is gone: every sentence of a text is held
by quietUnits while fewer than eight in ten of its carded words are
recognised. Quiet keeps the sentence's record, so it resumes where it
was. practisedAlone, and its reading of the `carried` mark, went with it;
carryToSentences still sets the mark, to hand progress down once.

**Choices the owner made.** Of: holding every practised sentence;
holding only those not yet cleared; teaching the missing words sooner
instead, the owner chose the first. Of: resuming where it was; starting
the sentence again, the owner chose whichever was simpler, which is
resuming (no new code). The costs, that new word cards can pause well-known
sentences for every student and a word lapsing holds its sentences, were
put to them.


## A phrase with a blank is filled before it is shown as a context (0.444)

**What was wrong.** buildContextIndex takes every card that names a word in
`uses` as a context for it, frames included, and contextsFor handed those
out as written. So "عم بتعلّم {{language}}" reached the answer screen's
"Where it turned up" box (alsoContext) and the gap-fill prompt with the
braces in it.

**What changed.** The index now carries, on a context that came from a
card with a blank, that card (`frame`) and the form it matched (`word`).
contextsFor runs such a context through filledContext: a frame is filled
by fillFor at the bottom level under its own key, starting at the frame's
total right answers so it turns as the frame is practised; a scene's turn
is filled with its scene (sceneFill). The word's span is found again in
the filled text, since a value of two tokens moves it. A context that
cannot be filled, or still holds a blank, is dropped, so the word's other
contexts stand in. Fillings are kept until forgetTypes, so the prompt and
the answer screen read the same one.

**Choices the owner made.** Of: filling the blank; leaving frames out of
the box; showing the blank as a gap, the owner chose filling.


## A verb's tense is practised as a whole, by five ordinary exercises (0.451)

**What was wrong.** A verb's table is its cells and each cell is drilled as
a word of its own, which was right about scheduling and left the thing
that makes verbs learnable unasked: nothing showed a tense laid out by
person, and the forms that look alike — بتكتب is *you (m)* and *she* —
were never put side by side. The owner found each form hard to learn on
its own and asked for practices of the tense.

**What changed.** Five exercises in the ordinary table, marked
`verbDrill`, offered where a pack's verb table lists them in `practices`
(Arabic and Hebrew; Huế lists none): `vpattern` and `vread` on level 1,
asked of the whole tense; `vwho`/`vwhorec` on level 1, one form; `vrow` on
level 2, the whole tense; `vshift` on level 3, one form. Each is keyed per
cell like any exercise, so the scheduler, sync and the progress screens
needed nothing new. What a tense needs to be asked about — two persons, a
form not spelt like this one — is a fact about the card, so availableTypes
reads it through `drillFits` with the card from a new index
(`VERB_CARDS`), set with the others. A question about the whole tense is
dealt once per tense (`withRows`) and marks each form from one answer
(`tense` in `marksForAnswer`), the way a grid marks its words: the one it
was dealt for moves as any question does, the rest where they were due.
`patternFirst` narrows what is dealt, not the ladder: until "I get it" has
been answered once, a cell is dealt `vpattern` alone.

**Choices the owner made.** No colouring anywhere, for this first version
— the pattern is the table; a root on the card was considered for it and
dropped with it. Two forms spelt the same stay two rows and two tiles,
never merged. "I get it" counts as a right answer and "I don't get it" as
a miss, re-asked in the session. Reading the forms is marked form by form
by the learner, after uncovering each pronunciation. The whole tense is
shown at once, up to twelve rows in Hebrew. The practices go on the ladder
for everybody (of: everybody; only verbs still climbing; beside the
ladder), so a verb learnt before them goes back to learning until they are
answered. All of it in one release.

**What it costs.** Four or five more questions per form, softened by the
three that mark a whole tense at once. The cited cell is asked none of
them: it is met before its tense opens, and a question about its tense
would show that tense early. The deck estimate counts the new questions
per form, so it overstates the three tense-wide ones; it is an estimate.


## The tense comes after the verb in use (0.452)

**What changed.** `afterItsUse` moves each `vpattern` question to just
after the first question in the session that uses the verb: a phrase the
context index places one of its forms in, or a question whose blank a
form of it fills (`fillersIn` over the resolved question). The verb's own
card never counts, nor its own examples. With no such question it stays
where it was dealt. Run on the cut session, before read-throughs.
"Learn more" is not drawn under `vpattern`: the table is the whole of it.

**Choices the owner made.** Of: after a phrase or sentence using the verb;
after a question about the verb's own card, the owner chose the first.


## A card past its lower levels is asked its top (0.453)

**What was wrong.** A Learnt card fell due when any of its questions did,
recognition included, and a session dealt it two of whatever was due — so
a word the learner could write from its meaning came round to have its
meaning picked out of four. The owner: a card that has climbed every level
should be reviewed on its top level only, unless a slip drops it.

**What changed.** `atItsTop` in the app: a form whose every key below its
own top level is `solid`, and that no number part's cap holds under its
top. Inside the app's `openTypes` such a form's keys narrow to its top
level, and `openTypes` is the door everything that deals or counts goes
through — `askableTypes` and so the session, the mix's due date and
standing (`mixCardsOf`), the "ready to practise" count, a card asked for
by name, and the spare tiles of a matching grid. `planOf` then keeps only
the due ones among them, and all of them where none is due (a card asked
for, a practice). The ladder, the standings and how Learnt is earned read
`laddered` and the scheduler and are untouched, as are the lower keys'
states.

**Choices the owner made.** Of: Learnt only; every form past its lower
levels (Learnt, Cleared, back on its top after a slip there) — the second,
so a slip on the top keeps it on the top rather than bringing months of
due recognition questions back at once. Of: leave such words out of other
words' grids; keep them there unmarked; as before — the first. Of: accept
that a word with no recorded phrase is never heard again once past its
lower levels; keep a listening question — accept. Of: every due top
question; two per form as now — two. Of: only the due ones; fill to two
with ones not due — only the due. Of: a review date per question; one per
climbed card; one per card everywhere — per question, as it was.

**What it costs.** The lower questions are no longer re-checked once a
form first reaches its top level, not only once it is Learnt: the top is
the only check, and a card past its lower levels cannot drop below its top
through its own reviews. Listening is not reviewed on such a word unless
its top has a recorded phrase. In a deck that is mostly past its lower
levels, matching grids have fewer spares and are swapped for another
question more often. Get started, which asks recognition alone, has
nothing to ask such a form, so on a deck mostly past its lower levels it
comes out short (agreed in `tests/session-fill.test.mjs`). One question
per such form where it was two means it comes round in more sittings for
about as many questions: at fifteen sittings a day, about 4 sittings and
4 questions a day where it was about 2.8 and 4.2; the pace test now holds
the questions. And "met" in `mixCardsOf` and the ready count is read over
the whole ladder, or a form just on its top, its one askable question not
yet answered, read as new and slipped past the twenty in learning. Its
"mastered" is the questions a card is still asked at a four-day gap.
Tests: `tests/top-level.test.mjs`.


## One new tense a session, practised in it (0.454)

**What was wrong.** Any number of `vpattern` tables could come in one
session, each a whole tense to take in, and nothing else about a tense was
asked until a later session — so a table only read was half forgotten by
the time its questions came. The owner: never more than one new verb a
session, and always practised in the same session beyond reading.

**What changed.** `oneNewTable`, run on the cut session after
`afterItsUse` and before read-throughs, keeps the first table that fits
and drops the rest, topping the session back up from the questions dealt
past the cut. It deals `vwho` (or `vwhorec`) of the same form,
`FOLLOW_GAP` questions after the table, in place of the session's last
question; `follows` on the question marks it. Too near the end, the table
moves back just far enough; a session too short for the whole gap closes
it up. A table with no "Who is it?" to ask is still shown, alone.
The practice is dealt while `patternFirst` still has it locked, so
`requeueUnaskable` treats a `follows` question that `openPastPattern`
allows as waiting rather than unaskable, and after a miss
`behindItsTable` moves it to just after the table's second showing.

**Choices the owner made.** Of: a known verb's next tense counts as new;
only a verb never seen — counts. Of: "Who is it?"; "Fill the row"; either —
"Who is it?". Of: right after the table; a few questions later — later.
"I don't get it": the practice waits for the table again — yes. No room
for both: the verb waits — yes, but moving the table back makes room in
any session of five or more, and below that the verb waiting would mean a
small deck never opened its tenses (`tests/session.test.mjs`), so the gap
closes up instead. The practice takes another question's place rather than
lengthening the session.

**What it costs.** New tenses arrive one a session, so a deck with many
new verbs takes more sittings to open them. A table moved back for the gap
may now come before the phrase that uses the verb. After "I don't get it"
the practice comes straight after the second showing, with no gap, since
the table goes to the end. Tests: `tests/verb-drills.test.mjs`.

---

## One form of a card per session (0.455)

**19 October 2026** · `MAX_UNITS_PER_FAMILY` in `src/session-layout.ts`;
`planOf` in `buildSession`, `src/ArabicTrainer.tsx`

A session took two forms of a card: its own form, then the most overdue of
the rest. The cap of two was set against verbs and pronoun words taking a
session over, and nobody chose its side effect: on a word with a masculine
and a feminine, the second place always went to the feminine, so every
session that met the card asked both. The owner noticed and asked for one
form per card per session.

**The most overdue form, not the card's own first.** At one, "own form
first" would have meant the other forms were never asked. So the forms are
ranked by when they fall due, chance between the ones equally due, and the
first is taken. The exception is a card never met, whose own form leads, so
a word is introduced by its main form and not its feminine.

**Cost.** Each form is met in fewer sittings. A verb's cells and a word's
feminine come round more slowly; the places freed go to other cards.
Conversations keep their two lines, which is a different rule
(`MAX_DIALOG_LINES`).

---

## A verb has one *I* unless the teacher says it has two (0.456)

**19 October 2026** · `joins` and `alone` on a column, `keepsApart`,
`personsFor` and `foldJoined` in `src/verbs.ts`; `joinHeld` in
`src/shared.tsx`; the tick in `VerbTable`, `src/card-editor.tsx`

0.261 split Arabic's *I* into *I (m)* and *I (f)* for the participles
(رايح / رايحة), and with it every verb, though a finite verb never marks
the speaker's gender. So باكل was typed, recorded and learnt twice, and
the table told a learner a woman says it differently. The owner picked
one *I* by default, with a tick for the words that have two, worded
without reference to who is speaking: "'I' has two forms". The labels
*I (m)* and *I (f)* stay where there are two.

**Read off the cells, not stored.** A card keeps *I (f)* apart exactly
when some row has a word under it that is not the word under *I*,
ignoring marks (`\p{M}`), so a haraka typed on one copy and not the other
is still one word. That needs no new field on the server and no
migration: every verb written before this is read correctly as it stands.
The cost is that a tick with nothing different typed under it does not
survive a save. That is the right answer, since it is one word typed
twice, but it means "ticked, to be filled in later" cannot be saved.

**The column stays; the copy goes.** *I (f)* is still a column, because
the pronoun أنا the Pronouns screen writes under it is what makes an
adjective agree with a woman speaker. A sentence with that pronoun takes
the verb's *I* cell, handed back under the column asked for (`col:
"i-f"`), so whatever agrees with the verb next still reads a woman. A
word that has two and left one row's *I (f)* blank is not asked that row
for her, as before, rather than given the man's word.

**Folded at the two boundaries, not at every reader.** Dozens of places
read cells. Rather than teach each one, the copy is taken out where a
card enters the editor and leaves it (`initialCells`, `tableCellsOf`), and
where a course card becomes a learner's item (`cardToItem`). Downstream,
a verb with one *I* simply has one *I* cell. `tableOf` and `agreedCell`
also apply the rule, for a card that reaches them unfolded, and so do
the card's read-out (`ReadTable`) and the person a question names when
two cells read alike (`cellWhereUnsaid`), so a verb with one *I* is never
called *I (m)* to a learner. A recording
on the copy moves to the *I* cell where that cell has none.

**The learner keeps the better schedule.** The cell that stays carries
`joinedFrom` (never stored). The fold then gives it the copy's schedule
where the copy had more right answers, the same measure the trainer uses
to pick the form a learner knows best.

**The command row names its persons.** `persons` on a row lists the only
columns it has, and the editor offers boxes for those, plus any box that
already holds a word. Arabic's command lists *you (m)*, *you (f)* and
*you (pl)*. Hebrew is unchanged on both counts. Tests:
`tests/one-i.test.mjs`.


---

## A verb's tense is a skill (0.457)

**19 October 2026** · `src/tense-skills.ts`, `src/skills.ts`; `HELD_UNITS`,
`castTense`, `personFor`, `quietTenses`, `heldStands`, `TenseLadder`,
`tenseCardsOf` in `src/ArabicTrainer.tsx`; the tense forms carried in
`foldCourses` (`src/shared.tsx`) and `mergeItem` (`src/sync.ts`)

**What was wrong.** Every person of every tense was a word of its own —
its own ladder, its own reviews — so a Palestinian verb was about two dozen
things to learn and a Hebrew one more, and since 0.455 they came a session
at a time. The tense practices of 0.451 showed the pattern and then each
person climbed alone anyway. The owner asked for skills in general, and for
a verb's tense to be one.

**What changed.** Where a language's verb table lists `practices` (Arabic,
Hebrew), each row with a person written is a form of the card with
`tense: row` and no words, made by `withTenses` wherever a card arrives —
the lift of a stored document, the fold of a teacher's card, an edit — with
an id made of the card's and the row's. It holds the tense's schedule and
climbs the ladder; `availableTypes` gives it whatever one of its persons can
be asked. Its persons and the verb's own word are held (`laddered` is empty
for them, they are not drillable units), and keep their states. Every
question about a tense carries the person it is about (`person` on the
question), drawn in the deal (`drawPerson`), and is cast as that person
before anything else (`castTense`); grids and backups do the same. An
answer marks the tense by the question's ids and the person beside it. A
question about the whole tense marks the tense once — right where every
person was — and each person, except seeing the pattern, which marks the
tense alone.

**Choices the owner made.** Of: each tense a skill; the whole verb; as
before — each tense (1b). Persons going wrong asked more, named on the
verb's screen, kept out of sentences until right again (2a, 7a, 9b). A tense
starts where most of its persons are (3a), and the persons' progress is
kept (10a). A level opens on two right answers running *and* once every
person has been answered right on it (4b); "Read the forms" counts towards
that and "I get it" does not (17c); two persons spelt the same count as one
(18a). The verb's own word is one person of the past, not a word met first
(5b). The subjunctive is a tense skill too, still asked only in its examples
(6a). Progress counts each tense the teacher filled in as a card (8b, "only
for tenses that are actually filled"). Huế unchanged (11a); Arabic and
Hebrew together (12a). Verbs, sentences and numbers on one set of rules in
one release (13). "Weak skills" is "Weak spots" (14a). The endings on
nouns wait (15b); no new skills yet (16).

**Every person, on every level — how.** `capOf` reads the persons' states:
the first level, from the bottom, where some person who can be asked
something there has no right answer on it (anything but `vpattern`), twins
by letters counting for each other. That level goes into the same map that
holds a number part under its weakest word — `SKILL_CAPS`, read by the
session, the standings (`cappedAt`) and `atItsTop` — so the line on the
screen is the line the questions stop at. A capped tense makes no passes
(`gradingFor`'s `keysOf`), and the next tense opens only once this one is
cleared and uncapped (`quietTenses`). The draw leans on the same states:
not asked yet this sitting, wrong on this question, not yet right on its
level, wrong on anything, least asked; then a seed of the tense, the
question and its right answers (`skillSeed`).

**Starting where most persons are.** On a tense with nothing answered,
each bare key is given the middle state of its persons, a person never
asked counting at the bottom and an even count taking the lower middle
(`middleState`). Once — a tense answered once is never seeded again.

**Why a form and not a field.** A form's schedule already rides everywhere a
learner's work goes: the merge between devices, the fold of a refreshed
card, the drawer of a withdrawn one, the drawer's way back. A field on the
card would have needed each of those taught. The cost is that everything
walking a card's forms meets a form with no words, which every reader
already tolerates (a verb with its past *he* blank has a blank lead), and
the one merge that would drop it — an older device answering last — keeps
tense forms from both sides.

**The shared rules.** `src/skills.ts` says the rules once: one schedule and
no words; drawn from a seed of skill, question and right answers; parts
known before use; parts marked with the skill; never above what the parts
allow. Numbers and tenses now share the seed and the cap line. Sentences
already kept the first four in their own modules and were left as they are —
nothing about them changes for a learner, so moving their code would have
been risk with nothing to show for it.

**What it costs.** Each tense's level waits on its slowest person, so a
person the draw seldom reaches can hold a tense on a level for a sitting or
two. Progress counts go up — a deck of twenty verbs reads as forty to sixty
cards. A device still on 0.456 sees tense forms as forms with no words and
asks nothing of them. The persons' states go on being written, so going
back would hand learners their per-person progress as it then stood.
Tests: `tests/tense-skills.test.mjs`.

---

## The home line splits the ready count, and never says when to come back (0.460)

**22 October 2026** · `src/ArabicTrainer.tsx` (`readyOf`, `homeLine`)

0.172 took the count off the home screen because it came with four other
lines around it. It comes back as one line, at the owner's request, and it
reads the same reckoning that `data-ready` and the session do. `countReady`
is now `readyOf` added up: `review` is the met-card half, `fresh` the
never-met cards the mix has room for, and `behind` says that `roomForNew`
answered 0 because of `isBehind` and not because the learning cap was
reached, so the line can say why the new words are missing. The cards the
line counts are the cards the session deals, so the two cannot disagree.

The owner asked that a learner who is caught up be asked to practise, not
told when the next review falls. So `nextDueLine` is gone, and the button
always reads Start session. The line is left off under a prep, which keeps
its claim to the top of the screen. Tests: the `homeLine` case in
`tests/session.test.mjs`, and the home line check in the smoke harness.

## A deck's quality (0.461)

**22 October 2026** · `src/module-quality.ts`, `src/spaces.tsx`

The owner asked for a score on each deck saying how well built and
pedagogical it is, and settled its rules question by question before any
of it was written: teachers only; a number out of 100 in green, amber or
red, changing at 80 and 50; the three changes worth most folded away on
the deck's own page; and the weights below.

**Most of it is words met in sentences (55 of 100).** That was the owner's
starting point — a word card practised on its own and never in a sentence
is the thing a deck most often gets wrong. Every form a student is asked
counts, because a form is only asked to fill a gap where that exact form
is in a sentence (`context-index.ts`, one form per phrase): a sentence with
*book* gives *books* nothing. The word itself wants two sentences, other
forms one each — two for every form would have asked dozens of sentences
of a verb. A card is half its own word and half the rest, and cards count
equally, so a verb of thirty forms does not swamp thirty nouns.

**A blank counts for exactly the forms it can take.** The owner's rule: a
sentence card with a blank every form can stand in covers all of them at
once. Read off the same list review makes (`sentencesOf`), agreement and
narrowed tenses included, and only the sentences review lets through,
because those are the only ones a student meets. Links count only once
confirmed, for the same reason — an unconfirmed one puts nothing in front
of a student — and are offered as a fix instead.

**The same deck, and the course's words.** A sentence in another deck does
not count, because a deck can be practised on its own. But a sentence may
use a word another deck of the course teaches without losing points;
only a word no deck of the course teaches does. A deck in no course yet
reads against everything the teacher has.

**The smaller checks share 35 points, 5 each**, and a check with nothing to
measure hands its points to the rest. A deck with words and no sentences is
not one of those: it scores low on purpose, which is what the score is for.

**What it costs.** It restates rules rather than running them, as the
deck's learn-by estimate does: a change to what counts as a context, to
review or to blanks has to be carried in by hand. Scoring every deck on the
list meant finding the unknown words of every sentence against every word
of the course, which through the language's matcher was millions of calls;
each language now also states its matcher as a key and the keys a token
can be (`keyed` on the context, tested to agree with the matcher), so it is
a lookup. The sentences a blank makes were already worked out for review,
and are now worked out once for both.

**The conversation is always worth 5 (0.463).** The owner's rule. Sharing a
missing check's points among every check that applied included the
conversation, so in a small deck a missing conversation cost up to 20
points: one well-made, reviewed sentence and nothing else scored 80. Now
the conversation or text is worth exactly 5 of the 100, and a check with
nothing to measure shares its points only among the other checks that
apply, which together are always worth 95. A deck where every check
applies scores as before. "Add a conversation or a text" always offers 5.

**How a sentence is read (0.463).** What the score counts now follows what
a student is asked:

- A link credits the form the sentence holds, not the first form the
  matcher finds. The Arabic matcher reads a feminine made with ة as the
  masculine plus an ending, so فاهم was credited for every فاهمة. Where
  several forms are found at one place, the one spelt as the sentence
  spells it wins, then one with nothing glued to its end; a possessive or
  prefix glued on (كتابك, الوظيفة, وبدك) still credits the plain form. The
  gap-fill (`context-index.ts`, one form per phrase) took the first form
  found too, and asked فاهم in "مش ___ة"; since 0.466 both ask the same
  rule, `bestWordIn` in `languages.ts`, and "Words this teaches" names
  the form it picks.
- A form's accepted answers are read one by one, with `splitForms`, the
  splitter the drills use. Read whole, the separator glued itself to the
  last word (تمام was "unknown") and two one-word answers read as a phrase.
  A sentence card with several answers is one sentence, flawed or too long
  if any answer is; a word form teaches each of its answers and is met by
  any of them.
- Every asked version of a sentence card is read (masculine and feminine,
  old `subs`), still as one sentence: a word in two versions earns 1.
- A line picked from a sentence card of the same deck is not a second
  sentence. Text with no letter in it ("." or "…") is no sentence and no
  word.
- The fixes for a sentence's two flaws each claim only the sentences that
  fix alone would mend; sentences with both flaws are a fix of their own,
  since linking them alone, or teaching their words alone, adds nothing.

**A blank nothing fills is a flawed sentence (0.600).** The owner's rule,
9 November 2026. A sentence with a blank was well made as soon as it used
no untaught word, because a blank stands in for the link a plain sentence
needs. That let a sentence no student is ever shown earn its share of the
10 points: one whose blank no card fits, or whose sentences review lets
none of through. It is now a third flaw, read off the same lists the
words part already reads (`shown` in `moduleQuality`), with a fix of its own,
"Fill the blank in N sentences", and a joint fix where the sentence also
uses untaught words. Only a blank that was read is judged: a line picked
from a sentence card of another deck is reviewed on that card and is left
alone. A card with several versions is flawed only when none of its
versions with a blank makes a sentence that is shown. The number of cards
that fit a blank is still not scored on the sentence itself: it is worth
what it gives the words, one sentence to each form it takes, which is the
owner's answer to whether a sentence with a blank counts differently.

## Words with several answers, in sentences (0.468)

**24 October 2026** · `answerWords`, `phraseAnswers` and `wordsOffered` in `src/context-index.ts`, `castContext` and `pickContext` in `src/ArabicTrainer.tsx`, `src/context-links.ts`, `src/sentence-words.ts`, `contextCoverage` in `src/languages.ts`, `heard` and `spelt` in `src/module-quality.ts`

Found by the audit in `docs/AUDIT-what-teachers-can-make.md` (findings 4
to 6), and settled by the owner question by question.

**Each accepted answer is a word to find.** A form's answers are one text
with a separator between them, and everything that looked for a word
inside a sentence read that text whole, so it found it nowhere. The
gap-fill, "Words this teaches", the In context tab, a deck's In context
section, the editor's sentence check and the learner's own links all read
each answer on its own now, through `splitForms` or `answersOf`. A phrase
with two answers is read as each of them too, and shown as the one that
holds the word, with that answer's own recordings. The score had read
answers one by one since 0.463, so for a while it credited sentences that
students never got. The two agree again.

**In a sentence, only the sentence's answer is right.** The owner's
choice, over accepting any of the word's answers: the sentence was written
and recorded with one of them. The index notes which answer a sentence
holds (`answer` on a context). `castContext` narrows the question to it
before `castAnswer` takes one by its count, so it holds for the typed gap,
the heard one and the choice. A choice is scheduled per answer, so
`pickContext` takes a sentence holding the answer being scheduled where
there is one. Where there isn't, any sentence is used and the question is
about that sentence's answer, which the second answer's schedule is then
credited with. That is accepted: the other way leaves such an answer with
no sentence question at all.

**The word type before the spaces.** `wordsOffered`, `sentenceWords` and
`contextCoverage` guessed word-or-phrase from the text, which `kindOf` had
stopped doing for the rest of the app because it turns a Vietnamese word
of two syllables into a phrase. They ask `kindOf` now. A card with no word
type is still guessed from its whole text; whether to guess from its first
answer instead is a question the owner has not answered yet.

**Each answer's recordings.** A form's recordings are the union of its
answers' (`packAnswers`), so the score called a form recorded as soon as
one answer was. It now asks every answer of a form with more than one; a
card from before answers had recordings of their own shares the form's,
and reads as it did.

**The switched-off conversation.** The rule added in 0.463 stays as a
safeguard for an imported or very old card. The notes that described it
to teachers are gone, because no teacher can make one.

## A teacher's export is a backup file (0.462)

**23 October 2026** · `export-plan` and `export-chunk` in `server/api/courses.js`, `buildExport` and `ExportScreen` in `src/spaces.tsx`

The owner asked for a card, ticked cards, a deck or ticked decks to be
exportable from Teaching, and settled its questions before it was built:
the file should both restore and be something to hand an AI for advice
on what to make next; recordings and pictures are a tick box, on to
start; a deck is exported with its cards, and offered from its own page
and the Decks list's bulk bar.

**One format, the backup's.** A second, readable format would have been
a second thing to keep in step with the cards. The backup's records
are already the cards as stored, and JSON with the recordings left out is
as readable to an AI as any summary written for it. An `about` line in
the manifest says what the records are. The admin's Restore takes the
file as it is, because the file says which parts it holds (`includes`)
and its counts are what it holds.

**The server says what may go in.** `export-plan` reads the my-cards and
my-decks rule: the teacher's own cards, decks they own or teach, and
every card in those decks. Anything else is counted as `refused` and left
out. `export-chunk` checks every key again rather than trusting the
plan, and gives out only deck, card, clip and image records. A clip or
image is named by its hash, so it is reachable only from a card already in
the export, and the clip endpoint already serves any hash to anyone
signed in. The chunks are fetched and written to the file by the same
code as a backup (`writeFile`), so the two files cannot drift apart.

**A restore adds to a person's card list instead of replacing it.** For a
restored card to show up, its owner's `mycards:` list has to name it, so
the export carries that list with only the exported ids in it. Written
over the stored list, that would have taken every other card off it.
`admin-restore-chunk` now merges `mycards:` the way it already merged
`index:`. That matches what a restore already promised, that anything
made since the backup is left alone, and it changes nothing for a
whole-site file.

**What it costs.** Restoring still needs an administrator; a teacher has
no import of their own. A restored deck's record is the deck as it was
exported, but deleting a deck took it out of its courses, and the export
holds no courses, so a deleted deck put back has to be added to them
again. Numbers and the clock stay with the whole-site backup, because they
belong to the teacher rather than to a deck. Each chunk re-reads every
deck and course to check access, which is cheap on a teaching site.

## A teacher's import (0.464)

**23 October 2026** · `src/imports.ts`, `ImportScreen` and `importFrom` in `src/spaces.tsx`

The other end of 0.462's export. The owner settled its questions before
it was built. "Already exists" means the same card (the same id, among the
cards the teacher can see) or the same word in the same language. A same
card is listed unticked and replaced if ticked. A same word is listed
unticked and imported beside if ticked. A deck the teacher has is added
to. A new deck goes in no course. What is imported becomes the importing
teacher's own. A whole-site backup is accepted too. Afterwards the owner
asked that every imported card be Ready for review.

**The same word is the deck score's rule, minus the meaning.** The score
counts a word as repeated when the script word and its English agree. An
import asks whether you already have the word at all, and one word can
have two meanings, so it compares the script word (`wordOf`) in the same
language alone, and shows your card's meaning beside the file's. A card
with no word, a conversation or a text, is compared by its name. A
deck is the same if its id is, or failing that its name in its language.

**Written with the calls the editor already makes.** Decks are made with
create-deck. Recordings and pictures go up with put-clip and put-image,
which keep one copy of each. Each card goes through save-card, with
an id to replace and none to make one new, so ownership, a locked deck's
refusal, number parts and everything else save-card enforces hold for an
import too. A server endpoint of its own would have been a second way in
for cards, needing every one of those rules repeated.

**Links follow the cards.** A phrase names its words by id, and an
imported copy gets a new one. Every mention of an id from the file is
moved to where that card now is (`remapIds`). A word left out because the
teacher has it maps to the teacher's card. Cards that name a card made in
the same import are saved a second time once its id is known.

**Ready for review.** The import sends `status: "review"` with each save
(`IMPORTED_STATUS`). Since 0.465 the server keeps it: a new card is made
Ready for review, and a replaced card that students have keeps their
version while the import waits as its changes, Ready for review.

**What it costs.** A card left as it is still joins the imported deck it is
in, which is what importing a deck means but is a change to a card nobody
ticked. An ID already taken in the teacher's cards is dropped instead
of refusing the card. An import cut short (a lost connection) leaves what
it had written: the error is shown on the screen, and importing the file
again finds those cards already there.


## A card's status, without the one-screen card editor (0.465)

**23 October 2026** · `card-status`, `save-card`, `teacherView`,
`studentView` in `server/api/courses.js`; `StatusMenu`, `touchedBy` in
`src/spaces.tsx`

**What was wanted.** The statuses from 0.431 — Draft, Ready for review,
Published — back on beta on their own. 0.431 came off beta the day it went
up, carrying the statuses and a redesign of the card screen together (one
screen with locked sections, each saved on its own). The owner asked for
the statuses only.

**What changed.** The server half of 0.431 is back nearly as it was: a
card's status, a published card's unpublished changes in `pending`, the
`card-status` action, and only published cards reaching a student. The
card screen is today's: the read-out, with the status menu beside Edit,
and the editor, whose Save sends the whole card with `into: "changes"` (a
new card with `status: "draft"`). Lists have the badge and the table its
Status column.

**Choices the owner made.** Changes to a published card wait until they
are published or discarded, and Unpublish keeps the teacher's work as a
draft. A card's decks, ID and tags are not part of those changes and
apply at once, because other cards find a card through them. No question
when two teachers saved the same part of a card: that came with saving a
section at a time, so `baseRev`, `force`, `edits` and `changed-elsewhere`
are not brought back, and the later save wins as it always did.

**What it costs, and what was kept.** Saves from other screens (tagging a
selection, adding to a deck, the Pronouns screen, splitting meanings)
write what students have, as they always did, naming the fields they
changed (`touchedBy`), so that a teacher's copy of a card with changes
waiting — which *is* the changes — is never sent up whole and published
by accident. A rename or a tag taken off the collection reaches other
cards as a `walk`, which the server applies to both versions of each. A
save kept on the device while offline keeps what it said about itself and
goes up as sent.


## A subjunctive example is written as a sentence (0.469)

**24 October 2026** · `readExample`, `sentenceOf`, `othersOf` in
`src/examples.ts`; `ExampleFields`, `ExampleDraft` in `src/card-editor.tsx`;
`storedExamples` in `server/api/courses.js`

**What was wrong.** Since 0.441 a teacher wrote a verb's subjunctive
example as its pattern: the words round the verb, a chip for the gap in
the Arabic and again in the transliteration, the English built from three
chips (person, verb, to + verb), and "Whose wish is it?" asked apart
where the English said to + verb. Five paragraphs explained it, and the
owner, who writes these, still could not follow it.

**What changed.** The teacher writes the example as it is said, for one
person, with one of the forms above in it, and `readExample` makes the
pattern out of that: the form, found word by word in the Arabic (marks
left off, nothing glued on peeled away, so بتاكل is not تاكل), is the
gap; the English is read in one of three shapes, tried in this order —
*I want her to eat* (whom + to + verb: `{{verb-to}}`, wished by the
subject before it, `someone` where there is none), *she wants to eat*
(to + verb: `{{verb-to}}`, her own wish), *she must eat* (who … verb:
`{{verb-who}}` … `{{verb-plain}}`). To + verb comes first because in *she
wants to eat* she is the one who wants, and بدها stays put. The person
settles a form two persons spell alike (تاكل: *you* or *she*); with no
pronoun, a to + verb sentence is taken as the third person, since a name
is somebody else. What is read is stored as an example always was, plus
`as`, who it was written for, so it reads back the same; everything that
asks one is untouched. The screen holds a stored example as such
(`kept`) until it is changed, shown filled from the forms as they stand,
so editing a form above does not break an example nobody touched.

**Choices the owner made.** Of: writing a sentence the app reads; picking
from a ready-made list; keeping the chips with a shorter explanation —
the first (1a). A verb with subjunctive forms still needs an example to
be saved (2a). Sentence cards keep their chips for now (3a): every blank
there is a chip already, and reading a whole sentence card's English is a
much bigger job.

**What it costs.** The app has to find the verb: the Arabic must use a
form as the table spells it, and the English must say who and use the
verb as in its name. *Before she eats* and *let him eat* cannot be said,
which was true of the chips too. *I have to eat* is read as somebody's
wish (*I have her to eat*), and *you want …* takes the first you as the
one who wants; the two lines under each example are there to catch those.
And an example reopened shows its English as a student meets it — *You
(f) must eat* for *you must eat* — because the pattern, not the typing, is
what is kept.

## A teacher's card has one screen: the editor, locked (0.477)

**24 October 2026** · `CardEditor`'s `locked`, `onUnlock`, `onRelock`,
`status`, `about`, `below` in `src/card-editor.tsx`; `Locked`, `Pressable`,
`Button`'s `reads` in `src/shared.tsx`; `cardScreen` and `openCard` in
`src/spaces.tsx`

**What was wanted.** In the teaching space, the screen a card is read on
should be exactly the screen it is edited on, with nothing editable. The
read-out had to be taught every editor feature a second time and had
already fallen behind once (see `docs/PROPOSAL-view-only-parity.md`).

**What changed.** A card opens in the editor with every field inside a
disabled fieldset — so every control stops answering without being told,
including controls added later. What only helps somebody read is a
`Pressable` (a span with a button's role), which a fieldset cannot reach:
the form folds, the table and practice folds, the examples fold, a blank's
chip, a recording's play button, and a link to another card. The box a
sentence is typed in is not a form element and reads `Locked`. The header
outside the fieldset carries Export, the status and Edit; Edit unlocks the
same mounted editor, and the header becomes the status (off while
anything is unsaved), Cancel, Save and Save and exit. Cancel draws the
editor afresh from the card (`opened`), locked, asking first where
something changed. The editor sits over the list it was opened from, as
the read-out did, so Back lands where the list was left.

**Choices the owner made.** The whole card unlocks at once, not a section
at a time (that was 0.431, taken off beta). Save and exit leaves the card
for the list. Cancel asks before throwing changes away. The review line
and Try the exercises stay, over and under the card, read or edited.

**What it costs, and what was kept.** The read-out's "Where it lives"
panel is not repeated: the editor's Decks section, ID and tags say the
same. Delete is shown only while editing. Students' card screen and the
administrator's reported card keep the read-out: neither is a teacher's
editor.

## A teacher's card is four tabs (0.482)

**26 October 2026** · `CardTab`, `TabPanel`, `byTab`, `CardFace`,
`PracticeList`, `ClueBlock` and `ExerciseTally` in `src/card-editor.tsx`;
`Tabs`' `dots` in `src/shared.tsx`; `TryExercises` and `statusLabel` in
`src/spaces.tsx`

**What was wanted.** The card screen was one long sheet of sections at the
same weight. On a phone the first screen of a word was its type, subtype
and decks; the word was four sections down; a verb was fifty rows of boxes
before anything else. The owner wanted it simpler without losing anything.

**What changed.** Four tabs, always opening on the first. *Overview*: a
card face (the words as a student meets them, a recording to play, the
picture), a readiness line (status, how many exercises can be asked, the
one thing that would open most of the rest — tapping it opens Exercises),
then type, subtype, decks and the two "add another" buttons. *Forms*
(named for the card: Table, Sentence, Lines, Text): the card's own words.
*Exercises*: what is practised, then the exercises to try. *Settings*:
capital letters, the clue, and the ID and tags blanks reach the card by.
A scene has no Settings tab — it has none of these.

The practice ticks left each form and became one list on the Exercises
tab, a line per form and per table (`askParts`), each showing the form's
own words. That list was tried before (0.158) and taken apart because its
lines were named in the editor's words and could not be matched to the
form they meant; showing the words is what answers that.

**How the dots work.** One Save covers four tabs, so a tab out of sight
says when it has something on it: a change not saved, or something in the
way of saving. Changes are read off the save's own snapshot cut by tab
(`byTab`) — the practice flags live on the forms, so they are taken off
the forms and counted on Exercises. What is in the way is the red
`.at-formneed.unmet` line the block already draws, found in each tab's
panel; where Save is grey with no such line, it is the card's words that
are short. Every tab stays mounted and hidden, so a half-typed field
survives switching and a hidden tab can still be read for its line.
Following typing and taps instead was tried and dropped: a deletion did
not register as a change.

**Choices the owner made.** Decks on the first tab, since they change
most. The second tab named per kind of card. Always open on the first.
The "add another meaning / word" buttons on the first tab. Each form's
practice choice on the Exercises tab, above the exercises.

**What it costs.** A practice tick is no longer beside the form it is
about; the line names the form instead. The clue is a tab away from the
cards it tells this one apart from; the Meanings block says when one is
missing and links there.

**0.484.** The card face and readiness line came off Overview at the
owner's word, and with them `ExerciseTally` and the status in a word.
The top line went back beside the title, as icons named by `aria-label`
and `title`; the title is cut to one line (`.at-screen.cardform
.at-screenhead h2`) instead of the buttons dropping under it. Export moved
to the "This card" heading as a `reads` button, so it works on a locked
card. The clue went back inside Meanings, and Meanings — "add another"
buttons included — moved to Settings.


## The server says which recordings it does not hold (0.489)

**27 October 2026** · `server/api/courses.js` (`clipsMissing`), `server/store.js` (`has`), `src/ArabicTrainer.tsx` (`serverLacks`), `src/shared.tsx` (`setLostRecordings`)

A card can name a recording that never reached the server: cards imported
from a file exported without recordings, a restored backup older than the
recording, an upload that went wrong. Until now the only way to find that
out was a student's download failing, and that failure was reported as
"everything was already on this device". A teacher was never told.

The server now answers the question itself, with the teacher's cards and
with a student's material, by checking for each recording the cards name.
Students' devices leave those recordings out of what they count and fetch;
teachers see a pill on the card, a count on the deck, a line beside the
recording, and a banner across Teaching until every one is fixed. A
teacher's device that still holds a lost recording sends it again without
asking.

What it cost: the store gained `has`, a file existence check, so the server
does not read every recording to find out whether it is there. The store's
interface was deliberately the small part of Netlify Blobs the endpoints
used; `clipsMissing` falls back to reading the document where a store has
no `has`. A recording found once is remembered for the life of the process,
since recordings never change once written; clearing data forgets what it
deletes. A damaged recording that is present still counts as present —
catching that would mean reading every file, and is not attempted.

---

## Layers lock the page; menus measure themselves; a too-long label wraps

**27 October 2026** · `src/shared.tsx` (`usePageLock`, `Popover`, `Button`), `src/index.css`

Three overflows a teacher found on one card screen, each fixed where it was
shared rather than where it was seen.

*The page under a layer.* A `Screen` is laid over the page, not swapped for
it, and nothing stopped the page scrolling. The scroll bar in view was the
cards list's, under the card. Three layers saved and restored the body's
overflow on their own and `Screen` did nothing; now every layer holds
`usePageLock`, a count that puts `at-pagelocked` on `<html>`. The count is
the point: a confirmation over a screen closing first used to hand back the
other one's saved value.

*Menus.* Each drop-down's side was written in its own CSS from where its
button sat, and the status button moved from the start of a line to the
end of one without its menu being told. `Popover` measures after layout and
translates the menu back inside the window, capping its height if it runs
off the foot. The CSS still places it — measuring is the backstop, not the
layout — so the status menu's side was corrected too.

*Labels in a row.* `.at-row` never wraps a label: the row steps its type
down, then drops a whole button to the next line. A label wider than the
whole row at the smallest type had nowhere to go and ran off the screen.
It now wraps, in that case only: the button's `min-width` is `auto` with a
`max-width` of 100% (the automatic minimum is clamped by the max, where an
explicit `min-content` beats it), and its words sit in `.at-btnlabel`,
which asks for its one-line width and wraps below it. Everywhere outside a
row the box is `display: contents`, so it changes nothing. The cost: a
raw `<button className="at-btn">` has no such box, so it does not get this.

---

## A deck is read and edited on one screen, as a card is

**27 October 2026** · `src/spaces.tsx` (the open deck in `TeachSpace`, `NewModule`, `ModuleDraft`)

Deck settings was its own screen, reached from a pencil on each deck, and
the deck's own screen could not change anything about the deck. A card had
already gone the other way (0.474): one screen, read until Edit is pressed,
the edit's own controls held still in a disabled fieldset while it is read.
The owner asked for the deck to work exactly the same, so the settings
screen is gone and its title, lock and courses live under "This deck".

What an edit holds is a draft (`ModuleDraft`) and nothing reaches the server
until Save — including the deck's built-in cards, which used to save from
their own sheet. Save writes the lock last when it goes on and first when
it comes off, so pronoun cards going in or out of the deck in the same save
are not refused by it.

Two things were left outside the edit on purpose. The card list works the
same read or edited, saving as it always did: each card has its own screen
and its own Edit, so holding the list behind the deck's would add a step and
protect nothing; a locked deck still takes no cards in or out. And Deck
quality is read in both, outside the fieldset, because its buttons only show
more of it.

Unlike a card, the deck's way out while editing is a cross in place of the
back arrow rather than a Cancel beside Save, and Delete is at the foot of
the screen rather than on the title line: the owner's choice, to keep the
title line to the one action. A new deck opens the same screen already
being edited, asking only what a deck needs to exist; courses and cards
come once it is saved, when it opens as itself.

---

## A space's sections are handed to the app's bar, not drawn by it

**28 October 2026** · `src/shared.tsx` (`DockContext`, `Tabs`), `src/ArabicTrainer.tsx`

The sections and the corner menu share one bar at the foot of the window.
The other half of that bar — space, languages, you — is the app's, but
the sections are each space's: Teaching and Admin keep their tab state
inside themselves, and the app does not know what they are divided into.

So the app owns an empty slot in the bar and offers it through
`DockContext`, and a `Tabs` marked `dock` portals itself into it. Each
space goes on rendering its own tabs exactly as before; only where they
land has changed. The slot is held in state, not a ref, so strips that
rendered before it existed render again once it does, and the bar is never
taken down — hidden during an exercise — so the slot stays the same
element.

**Why not lift the tabs into the app.** It would mean the app knowing
every space's sections and their state, which is what SpaceFrame exists
to keep out of it.

**What it costs.** A tab strip is no longer inside the page it belongs to,
so anything looking for a space's sections inside its frame — the smoke
harness did — has to look in the bar as well.

---

## Read, a card or deck hides every button that would change it

**28 October 2026** · `src/index.css` (`fieldset.at-cardlock:disabled`), `src/card-editor.tsx` (`Locked`)

A card or deck being read is its edit screen inside a disabled fieldset, so
every control was there and dimmed: a page of buttons that did nothing. The
owner asked for the ones that change something to go until Edit is pressed.

It is one CSS rule rather than a condition at each button: inside a
disabled `.at-cardlock`, every native `<button>` is hidden except the few
that show a value — a tick, a choice of a few, an unset subtype, a fold.
That works because the app already draws everything that only reads or
plays (playing a recording, folding a form, Export) as a `Pressable`, a
span, which a fieldset cannot disable — see Button's `reads`. So a new
button that changes a card is hidden while it is read without anyone
remembering to hide it; the cost is that a new button that only *shows*
something has to be a `Pressable` (or join the exceptions) to be seen.

Where hiding would hide a fact, the component says it instead, reading
`Locked`: an answer's grammar is written out, recordings and pictures that
exist open on screens that only play and show, and an empty list says
"None." `Locked` is provided round the recording screens too, which are
drawn outside the fieldset.

---

## Basic and advanced cards share one word draft

**29 October 2026** · `src/basic-card.ts`, `src/card-editor.tsx` (`CardEditor`, `BasicBlock`, `KindBlock`)

The card screen's first tab writes a quick card: a name, one form, decks.
"Build an advanced card" opens the Advanced tab, where the type is now
picked (it used to be asked before the screen opened, by `NewCardKind`,
which nothing opens any more).

The basic form is the word draft's own first form, drawn with the same
`FormBlock` the Advanced tab uses, so ticking the box copies nothing. The
sentence or scene is a second word draft (and the scene draft) beside it,
so picking another type on a new card puts the word aside rather than
overwriting it, and picking back restores it. Unticking leaves the
Advanced tab's state in the draft, and only the save trims it: `basicCard`
cuts what is written down to the first form, and `droppedByBasic` names
what that cut would lose, for the line under the box. The cost is two word
drafts per screen; only the shown one is saved.

---

## One word set per course

**27 November 2026** · `wordSetPick`, `spaceWordSets`, `share-word-set`,
`course-word-sets`, `set-course-word-set` and the pronoun swap in
`my-material` in `server/api/courses.js`; `CourseWordSets` and the Word sets
screen in `src/spaces.tsx`

Two teachers who each moved a module holding their pronouns into a space,
onto one course, gave its students 18 pronoun cards: two of each. Numbers
did the same through two modules, since 0.541's choice was per module. The
owner's answers (1a, 1b then 1a, 2a–7a): a word set is one teacher's;
Material lists every teacher's shared set; any teacher may edit one; a
course chooses whose set of each kind it uses; until somebody does, it uses
the earliest written of those reaching it, and says so where there are two;
the per-module numbers choice goes.

Pronouns stay cards, so a module still holds a set as cards, and the choice
is applied on the way out: `my-material` drops a deck's pronoun cards and
sends the chosen teacher's instead. Weighed: rewriting the decks when a
course chooses. Rejected because one deck can sit in courses that chose
differently, and because the choice would then be undone by the next
teacher who adds their own set to a module. The cost is that a deck sent
under one course takes that course's choice where it is in two (as it
already took that course's title), and that switching teacher gives
students new cards, so progress on the old ones does not carry.

The swap reads cards outside the deck, whose edits move no deck version, so
a pronoun save now moves its owner's `fillsrev`, as a value's does, and the
chosen teachers' handles go into the version's list.

Numbers are not copied when shared — they are one document per teacher
across every space, and two copies would drift — so sharing marks the
document with the space (`spaces`), and a save keeps the mark. A system
already used by a module of the space counts as shared, so nothing that
reached a course before is missing from Material. Pronouns are copied, as a
card moved into a space always was, and sharing again updates the copy by
person rather than adding a second set. A new pronoun written into another
teacher's shared set is saved as theirs (`forOwner`), so a set never splits
between two owners.

No new storage key: the course carries `wordSets`, the number system its
`spaces`, and everything else is read from what exists.

---

## A deck's numbers come from one person

**2 November 2026** · `number-sources`, `set-deck-numbers` and `partsWaiting`
in `server/api/courses.js`, `src/number-modules.ts`

A deck holds number *parts* (0 to 10, telling the hour), and the words come
from a teacher's number system. The device was sent every system of every
teacher connected to the learner's courses and filed each into every deck of
its language, so a course with two teachers who had numbers gave each number
twice. A deck now names one source, `numbersFrom`, defaulting to its owner;
the server stamps each deck it sends with that person's system and clock ids,
and the device files a system only into the decks that name it
(`modulesForSystem`).

Weighed: keeping "everyone's" and de-duplicating on the device. Rejected
because two teachers' recordings of the same number are different answers,
and only a person can say which one a class should hear. A deck answered by
an older server carries no `numbersSystemId` and is filed as before, so a
deploy caught half way doesn't empty anyone's numbers. Progress already made
on a system is kept: items are keyed by the system's id, and a system no
longer filed into a deck is simply not dealt.

Part of the spaces plan (`docs/PLAN-spaces.md`, stage 1).

---

## The space a request acts in is held for the whole request

**2 November 2026** · `orgScope`, `inScope` and the record readers in
`server/api/courses.js`

The plan (`docs/PLAN-spaces.md`, B3) asked for an org check in every
action and a changed signature for `canEditModule`. There are some sixty
actions, and every one written by hand is one more place to forget. So
the org is worked out once, after the caller is known, and kept in an
`AsyncLocalStorage` for the rest of the request — per request rather than
per process, because requests interleave. While it is set, `readCourse`,
`readModule`, `readCard` and `readUser` answer null for another org's record,
`everyCourse` and `canEditModule` see only this org, and the lists read
straight off an index are filtered with `inScope`. Another space's record
looks like no record at all, and every action already knows what to do
with that.

Cost: a raw `readJson` of a course, deck, card or user bypasses the wall,
so new code reads through the four readers or filters with `inScope`.
`tests/spaces.test.mjs` is what catches a slip, and it fails until a new
action is placed in its table. Two slips it caught on the first run:
`admin-delete-user` took a stranger off every roster through
`wipeAccount`, and the export let an administrator take any card. Both are
now limited to the acting org.

---

## An account is made with a code, except the very first

**2 November 2026** · `signup` and `codeTarget` in `server/api/courses.js`

Since 0.543 the code someone signs up with decides their space: a space's
invitation code or a course code (24b). An empty site has nobody to invite
anyone, so the first account on it is made without a code, into Main —
the owner's, who then claims admin. Tests that make many accounts sign up
with Main's invitation code, read through `admin-orgs`, the way a person
would (`mainInviteCode` in `tests/helpers.mjs`).

Space invitation codes share the one table of codes with course codes;
an invitation is recorded as `org:<id>` where a course code records the
course's id, so `codeTarget` tells them apart and `courseForCode` still
finds a restored course's codes.

## Deleting a space leaves recordings and pictures

**2 November 2026** · `admin-delete-org`

The plan said to delete the recordings and pictures nothing else uses.
They are stored by their content and shared across spaces, so working out
"nothing else" means reading every card and number system on the site, and
getting it wrong deletes another space's audio. Left behind, one costs
storage and nothing else. So a deleted space's media stays; a later tidy-up
can collect what nothing points at, the way `admin-clear` already does.

---

## Deleting an account no longer rewrites the list of decks

**2 November 2026** · `wipeAccount` in `server/api/courses.js`

`wipeAccount` read every deck, kept the ones it could see that weren't the
person's, and wrote that back as the site's list of decks. Since 0.542 a
request sees one space, so deleting one account would have dropped every
other space's decks from the list. It was caught writing 0.544, before
anything shipped. Every list `wipeAccount` touches is now changed by taking
out what it names (`updateJson` with a filter), and a test deletes an
account and checks that no deck anywhere fell off the list.

It also read the person's cards from `owncards:`, a list nothing writes any
more; cards are listed under `mycards:`. So deleting an account had
quietly left its cards behind. With 0.544's rule (85a) the space's cards are
meant to stay; the person's private ones are now found under `mycards:` and
deleted.

---

## My space is private by the same wall as spaces

**3 November 2026** · `inScope` in `server/api/courses.js`

A personal deck or card is hidden from everyone but its owner by one line
in `inScope`, the check every scoped reader and list already goes through
since 0.542. So "someone else's My space" reads as nothing at all,
everywhere at once, without each action knowing about My space.

In Learning, a learner's practised decks arrive as a course built on the
fly, `my-space`, so the app's existing course handling deals, groups and
counts them. Costs, accepted: `my-material` reads the site's deck list on
each refresh that finds a change, to find the person's own decks; and a
learner's own cards can't be reported (they are theirs to fix), so a report
from My space names only the card.

## Word sets

**5 November 2026** · `WordSet` and `wordSetsOf` in `src/spaces.tsx`,
`src/pronouns-editor.tsx`

Numbers and pronouns were called "built-in", which told teachers the app
supplied the words; it supplies only the list, and the teacher fills it.
Months, days of the week and more are coming, so the name had to be for
the kind rather than the contents: a **word set**. One `WordSet`
description per set feeds the Word sets screen, a deck's notes and Add
existing cards, so a new set is one more entry in `wordSetsOf` and a
screen to write it on.

"Written" for numbers is `rangeChecks` over the teacher's own system — the
test a student's device applies — counted in ranges, not boxes, because a
range is what a deck holds. A deck's note about missing number words reads
the server's `partsWaiting` instead, which also knows when the deck draws
on another teacher's numbers; then there is no "Write them" button, as the
words are not this teacher's to write.

Pronouns stay one card each (their deck membership is the cards'), so a
pronoun saved for the first time takes the decks the rest of the set is
in. Costs, accepted: a set with no pronoun written cannot be put in a deck
yet — there is nothing to hold it — and the picker says "None written
yet" rather than hiding it.


---

## One account, several spaces, without a migration

**5 November 2026** · `memberOf`, `suspensionIn`, `inScope` in `server/api/courses.js`

An account now carries `orgs`, the spaces it is in. Nothing rewrites the
accounts that exist: `memberOf` reads an account without `orgs` as being
in its one `org`, and `suspensionIn` reads an old `suspended` as a
suspension in that space. This is the same choice `orgOf` made when
spaces came in, for the same reason: a migration pass is one more thing
that can half-run. `org` is still written, as the first space, so a reader
that was missed keeps meaning something, and a backup restored into an
older build still finds its people.

What was per account and became per space: suspension, Former members,
"last practised" and "last changed material". "Last seen" stays one date,
because signing in is not in any space. The account-wide moments are kept
beside the per-space ones for Super admin (the owner's answer, 3a for
Super admin, 3b for space admins). A space admin sees the old account-wide
date until the person practises again, because there is nothing better to
show and showing "never" would be wrong.

A request still acts in one space. Three learner actions read across every
space the caller may use (`WIDE`); everything else is unchanged, so every
check that already kept spaces apart still does. The cost: an action added
to `WIDE` later reads across spaces with no other check, so it must be one
that only ever reads the caller's own things.

---

## A space admin can't give a new key to someone in two spaces

**5 November 2026** · `admin-reissue-key` in `server/api/courses.js`

One key opens every space its person is in. A space admin issuing one
would be handing out a way into spaces they don't run. So a space admin
may issue a key only to someone in their space alone; for anyone else the
super admin does it (the owner's answer 3a). A suspended membership
counts: the key would open it the day it is reactivated. Cost: a space
admin who is refused learns the person is in more than one space, though
not which.

---

## A course code from another space joins it

**5 November 2026** · `joinByCode` in `server/api/courses.js`

Typed in Learning, a course code from another space used to be refused as
"other-space" with an offer to make a new account. It now joins the
course and the space, which is the whole point of one account. Someone a
space's admin removed can't come back this way: the code would undo the
admin's decision. They come back when that admin, or the super admin,
puts them back. Someone who left of their own accord can rejoin by code.

---

## Learning's space row narrows the same test the languages do

**5 November 2026** · `inPlay` and `spaceOfItem` in `src/ArabicTrainer.tsx`

Learning already had one place that decides what a learner is shown and
practises: `inPlay`, which the languages switch narrows, and `shown`, which
every Learning screen and every session builder reads. The space row is a
second clause in that same test rather than a filter applied screen by
screen, so Home's count, the session, Progress and Cards cannot disagree
about which space is chosen. A card's space is its course's; a number's
is the space of a deck its system fills; a card the learner wrote is in
none and is shown whichever space is chosen, because hiding a learner's
own work behind a space they didn't put it in would be wrong.

Going to another of your spaces from the You menu reloads the page at its
address, as Super admin's Open does. Cost: a reload. What it buys: every
screen, Teaching above all, reads the space it is in from one place.

The three stages of `docs/PLAN-memberships.md` shipped as one release,
0.573, because the owner asked for the whole plan at once; the plan's
stage boundaries are kept in its checklists.

---

## The super admin tries a space on the device, not as a member

**5 November 2026** · `trying` in `server/api/courses.js`, `tryingSpace` and `dropTrial` in `src/courses-api.ts`

Inside a space opened from Super admin, Learning deals every course of
that space to the super admin, and their practice there is kept apart on
the device under its own keys, never synced, and dropped on leaving.

**Why not make them a member of every space.** Membership is what puts
someone on a roster: they would appear in every space's People list and
head count, every space's courses would mix into their own Learning at
home, and every space's material would download to their device. Trying
is meant to show what a learner there sees, and leave no trace.

**Why not sync it.** The synced document is one per account, so trial
practice would mix with their own; a document per tried space would grow
on the server for something meant to be thrown away. Cost: a trial on one
device is not seen on another, and it is gone when they leave the space.

---

## Space admins suspend and remove; only the super admin deletes

**5 November 2026** · `admin-remove-member`, `admin-suspend-app`, `STRANDED_MAY` in `server/api/courses.js`

The owner's rule: a space admin can never delete an account, and an
account is deleted only from Super admin → People. Before this, Former
members' "Delete permanently" let a space admin delete a suspended
member's whole account, including one also in other spaces' People lists.
It now refuses while the account exists.

Suspend and remove are kept apart because they answer different
questions. Suspended is "not now": the person stays on the list and only
the admin lifts it, so a code they still hold does not undo it. Removed is
"not here": they leave the list for Former members and may come back the
way anyone joins, with an invitation or a code. Records written by the old
Suspend, which already moved people to Former members, read as removed.

Suspending across the app is a flag on the account, not a suspension in
each space, so no space admin can lift what the super admin decided, and
lifting it restores the courses it took away in every space.

Someone with no space to use is no longer signed out: an empty sign-out
told them nothing. They sign in to a page that names the space and why,
and takes an invitation or a code. They may rename, mark their key saved
and close their account; nothing else answers them until they are back in
a space.


---

## Progress follows a reissued key

**6 November 2026** · `moveSyncDoc` in `server/api/sync.js`, `admin-reissue-key`

A person's practice is stored under a fingerprint of their sign-in key, so
the server never needs the key itself. A new key therefore pointed at an
empty document. The server now moves the document, and every recording it
names, to the new key's fingerprint when it issues the key — never over a
document already there, and the old one is removed once it is copied.

**Why not keep the document under the account instead.** It would mean the
sync endpoint knowing who a token belongs to, which is the thing it was
built not to know. A move at the one moment a key changes keeps that.

**What it costs.** A device still holding the old key may push to the old
fingerprint after the move. Nothing is lost: when that device signs in with
the new key, the old-key document is drained into the new one as any older
private key's is (`LEGACY_SYNC_KEYS`).

---

## A device sets the practice aside per person at log out

**6 November 2026** · `parkForLogOut`, `adoptParked`, `PARKED_KEY` in `src/ArabicTrainer.tsx`

The document on a device is always the signed-in person's. At log out it is
synced once more if it can be, then moved to a slot named by the person's
handle, and the main copy is emptied; the sync key is cleared first, so
the empty copy is never pushed. Signing in again merges the slot back
before the first sync starts, and removes it.

**Why set aside rather than wipe.** A log out offline must not lose answers
that never reached the server. Wiping would be simpler and is what a shared
computer wants; setting aside keeps the one promise the app makes about
practice — it is never lost.

**What it costs.** One document's worth of storage per person who has used
the device, until they sign in there again. If storage will not take the
copy, the document is left in place and the person is told; the next person
then sees it, as before 0.580.

---

## Card saves merge by top-level field on the server

**6 November 2026** · `save-card`, `card-status` in `server/api/courses.js`

A save is worked out from the card as the request read it. If the card
moved in the meantime — another tab, another teacher, a status change —
only the top-level fields this request changed are laid over the card as it
stands when the write lands (`updateJson`), and the revision moves once per
write. A status change is worked out from the card at that moment too.

**What it costs.** Two people changing *the same* field at the same moment
still leave the later one's: `forms` is one field, so two edits to a card's
words at once are not merged word by word. That is rare and visible (the
second editor's words are what they see); merging inside a field would mean
knowing what every field means, and a wrong merge is worse than a visible
last-wins. The card's decks are not a field here: the change this request
made to them is laid over the decks the card is in now.

---

## Deck membership travels as a change

**6 November 2026** · `decksWere` in `save-card`; `saveNamed` and the editor's Save in `src/spaces.tsx`

Every add or remove sent the card's whole list of decks, rebuilt from what
the screen believed, so a screen that was out of date put back a deck
somebody else had removed. Screens now send the decks they believed the
card was in beside the ones they want; the server applies only what was
added and what was taken away, over the decks the card is in when the write
lands.

**What it costs.** Two kinds of request for one action. An older build sends
no `decksWere`, and its list is taken as the list, as before.

---

## A queued save waits through server errors and is dropped only on refusal

**6 November 2026** · `isTransient` in `src/outbox.ts`; `sendKeptCards` in `src/spaces.tsx`

Work saved without a connection waits on the device. It used to be dropped
on any answer but "offline", which included a gateway's error page during a
deploy. Now only the server's own refusal — an answer in its own words, a
4xx with JSON — drops it, and the teacher is told which card and why; no
connection, a timeout, a 5xx and a body that is not the server's JSON all
mean "not answered yet", and the work waits.

**What it costs.** A server that is broken in a way that keeps answering 5xx
keeps the queue waiting for as long as it is broken (the queue's fortnight
cap still applies). That is the right side to err on: the alternative is
losing a teacher's work to an outage.

---

## Pruning uses the server's clock

**6 November 2026** · `mergeData(local, remote, now)` and `serverTimeOf` in `src/sync.ts`

Deletions and set-aside progress are kept a fixed number of days and then
aged out at the next merge. Aged by the device's clock, a phone set months
ahead aged out yesterday's. A sync now ages them by the time in the
server's answer; a merge with no server in it — an imported file, a
document set aside at log out — still uses the device's.

**What it costs.** Nothing much: one header read. A server whose clock is
wrong would age things wrongly for everyone, but that is one clock to keep
right instead of every learner's.

---

## Teaching reads are conditional on an ETag

**6 November 2026** · `jsonTagged` in `server/api/courses.js`; `call` in `src/courses-api.ts`; `pullTeaching`

Teaching and Admin ask for the whole space every 45 seconds while they are
open, and with nothing changed got the whole space back and wrote it to the
device again. The three lists and the admin overview now carry an ETag; the
device sends it back, a match is a bare 304, and a refresh where nothing
moved changes nothing on screen or on the device.

**What it costs.** The server still reads and serialises the lists to know
whether they moved — the saving is the transfer, the device's parsing and
its storage writes, not the server's reads. The ETags are kept in memory, so
the first ask after a reload is a whole one.

---

## Teacher-only styles ride with the teaching chunk

**6 November 2026** · `src/teaching.css`, `scripts/css-split.mjs`

About a fifth of the stylesheet styled screens only teachers and admins
open. Those rules now live in `src/teaching.css`, imported by
`src/spaces.tsx`, so the build serves them with the lazily loaded teaching
code. A rule moves only when every class it names is used by the teaching
files alone; a learner's screen keeps everything it uses, and a test checks
that no learner screen uses a class only the teaching sheet styles.

**What it costs.** The moved rules now come after the learner's sheet
rather than where they stood in it. Where a teaching-only rule and a
general rule set the same property on the same element with the same
weight, the teaching rule now wins where the general one may have won
before. Every teaching screen is on the release's list to check by hand at
phone and desktop width for exactly that.

---

## The learner card editor behind OWN_CARDS is removed rather than kept

**6 November 2026** · `src/ArabicTrainer.tsx`, `src/imports.ts`

Learners making their own cards was switched off in 0.404, and its editor,
bulk-add sheet, recorder and zip backup stayed in the source behind a flag
so it could be turned back on with one line. It was about a quarter of the
trainer, read by nobody and kept compiling by everyone.

It is removed. The one piece something else used — the reader for a pasted
table of words — moved to `src/imports.ts`.

**What it costs.** Turning learners' own cards back on is now a piece of
work, not a flag: the editor would be built again, most likely from the
teacher's card editor, which has moved far past the learner's since 0.404.

---

## One acting space, decided at the request layer

**7 November 2026** · `src/courses-api.ts` (`actingSpace`), `src/shared.tsx`

The server acts in the space a request names (`x-org`), and in the
caller's own first space when it names none. The app named it only once
it knew it: for an App admin at another space's address, after the
address lookup answered; for a member, after a screen effect that ran
after the screens' own first fetches. Anything sent in between acted in
the wrong space, and what came back was kept on the device as if it were
the space on screen.

Now one function answers which space a request acts in, synchronously
wherever the account says, and "not yet known" for an App admin at another
space's address. A request then waits for the lookup instead of leaving
without it; sign-up and the lookup itself, which are anonymous, do not.
The device keeps Admin, Teaching and the "teaches" flag per space, and an
answer for a space other than the one now acting is dropped.

The server's fallback is unchanged: the client no longer relies on it.

**What it costs.** An admin at another space's address waits for one
lookup before anything loads, and a failed lookup fails what was waiting
on it until the next attempt succeeds. The first visit to a space on a
device starts blank rather than showing whatever was kept.

## A restore adds and never overwrites

**8 November 2026** · `server/api/courses.js` (`restoreOne`, `admin-restore-chunk`)

A restore used to write every record in the file over the site's copy. For
a person in several spaces that set their whole account back to the day of
the file — spaces joined since gone, a replaced key working again, a
suspension lifted — and a card edited since lost its edit without a word.

Now a record already on the site is left exactly as it is, a record the
site lacks is written, and lists that are naturally a union (a deck's cards,
a course's decks, a person's cards, Former members, a teacher's systems,
the indexes) gain what they lack. Practice is folded in with the merge two
devices use. Two writes beyond that, each the owner's choice by name: the
deletion record of an account ticked to bring back, and a space's name,
logo, colour and admins when "keep" is unticked. Every record not written
is reported with why; a prefix the engine does not know is reported, never
skipped in silence.

Two small departures from the plan, both on the safe side. A deck that
gains cards has its count and version moved, as on any change to its cards,
or learners' devices would never fetch them. And a re-created space whose
address was taken does not list the taken address among its former ones:
deleting that space later would take the address from the space that has it.

**What it costs.** A restore cannot repair a record that exists but is
wrong. The way back to the file's copy is to delete the record — a card, or
the whole space — and restore. Both are deliberate.

## Deleted on purpose means a deletion record exists

**8 November 2026** · `server/api/courses.js` (`restoreVerdicts`)

An account in the file that the site lacks was either deleted since, or
lost. The `gone:` record that deleting an account writes tells the two
apart: with one, the account stays deleted unless the owner ticks it in the
preview; without one, it is re-created with its old key. Deleting a whole
space drops its `gone:` records, which is why restoring a deleted space
brings its people back.

The same deletion frees a handle for reuse, so a handle in the file can name
a different person on the site. `created` is set once when an account is
made and carried into every backup, so a different `created` means a
different person, and the preview stops the restore with their names.

## Progress is keyed by handle in a backup

**8 November 2026** · `server/api/sync.js`, the backup manifest

A practice document lives under a hash of the person's key, and a new key
moves it. A backup that carried it by key would put it back under a key
that no longer opens anything. So the file names it by handle
(`progress:<handle>`, `paudio:<handle>:<id>`), and a restore finds the
person's current key from their account on the site.

---

## "Who is it?" is every right person ticked, and the instruction always says so

**8 November 2026** · `src/verb-drills.ts` (`whoChoices`, `whoAllRight`), `src/languages.ts` (`vwho`, `vwhorec`)

A form spelt the same for several persons — ساكن is *I*, *you (m)* and
*he* — used to take any one of them as right. A learner reported that this
taught the form as "I" and nothing else. The owner chose (0.586) that the
learner ticks every person the form could be, and nobody it could not.

**The instruction says "tick everyone it fits" on every asking**, including
when only one person fits. Saying it only on the forms with several would
tell the learner how many to tick, which is half the answer.

**Every right person is always on offer**, however many there are, with at
least one wrong one beside them, so ticking everything is never right.

**The meaning shown is the verb's, not the form's.** "I keep" over بخلّي
would be the answer, so the card's own meaning ("to keep") is shown, or,
where it has none, the form's with its subject taken off the front.

What it costs: a learner who knew one of the persons and not the others is
now marked wrong, where before they were marked right.

## A sentence's filler accepts what its card accepts

**8 November 2026** · `src/answers.ts` (`fillerVariants`), `src/ArabicTrainer.tsx` (`filledVariantsOf`)

A blank is filled with its value card's first accepted answer, because two
answers joined by a slash are not a sentence. Written with the value's
second answer (كيفك for كيف حالك), the sentence was marked nearly right. The
sentence as filled is still the one shown everywhere. Only the marking also
tries it with each other answer of each filler, put where the first one
stands, and only where the first one appears in the sentence word for word.
A filler the sentence changed on the way in is not guessed at.

---

## Catch up: what is due, outside the mix

**8 November 2026** · `buildSession` (`mode: "catchup"`, `dueToCatchUp`) and the Build screen in `src/ArabicTrainer.tsx`

The owner asked for a custom session mode that only reviews due cards, and
answered four questions about it: everything waiting counts (reviews and
cards in learning), only the questions due are asked, there is a length or
"Everything due", and the longest waiting come first.

So Catch up does not go through the session mix. The mix exists to balance
learning against reviews and to decide when new cards come in; a session of
nothing but what is due has no new cards and no balance to keep, and the
owner's "longest waiting first" is a plain sort on the soonest due question.
A question counts as due when it has been met (not `new`) and its date has
passed — so a level just opened on a card, which the mix treats as waiting,
is left for a regular session: it is new material, not backlog.

Every form of a card with something due is taken, not the usual two, and a
session is never topped up with questions not due, so it may be shorter
than its length. It is not refused for want of variety either: one kind of
question due is still what there is to catch up on.

"Everything due" is kept as a count of 999 with no minutes, as Ultimate's
no-length is, and read back as such for a Catch up.

## Material from before spaces is placed by the restore that brings it back

**8 November 2026** · `server/api/courses.js` (`restoreOne`)

A backup taken before spaces (0.542) names no space on its courses, decks,
cards and reports, and a record that names none reads as Main's. Restored
for a class that had moved to a space, every card landed in Main: the
space's course still listed the decks (my-material reads deck rows without
scoping them) with their counts, while every card was scoped out.

Such a record now takes the space the restore is run from (x-org), and a
copy already on the site that names no space is given that space — the one
change a restore makes to a record it finds, by the owner's choice (2a),
so that restoring again from the right space mends a restore that went
wrong. Only `org` is added; nothing else about the record moves. A record
that names its space, in the file or on the site, keeps it. Run from Main,
`into` is empty and the engine behaves exactly as before.

**What it costs.** Genuine Main material from before spaces, restored from
inside another space, moves into that space. The Restore screen counts such
records and names the space before anything is written.

---

## Save and publish, one request (0.591)

**9 November 2026** · `publish` in save-card (`server/api/courses.js`);
`ScreenFab` and `Screen` in `src/shared.tsx`; `trySave`, `save` in
`src/card-editor.tsx`; the editor's `onSave` in `src/spaces.tsx`

**What was wanted.** A second floating button beside Save while a card is
edited: Save and publish. Until now publishing an edit was Save, then the
status menu, then Publish.

**What changed.** save-card takes `publish: true`, and after writing the
card publishes what it wrote exactly as card-status "published" would: a
draft loses its status, and a published card's `pending` is laid over it
and dropped. It is one request rather than a save followed by
`cardStatus`, so a save kept in the outbox offline carries the flag and is
published when it goes up, and a dropped connection cannot leave a card
saved but not out. A `walk` publishes nothing. Decks are bumped by the
existing `liveMoved` comparison, which sees the change.

`Screen`'s `fab` takes a list; the editor passes Save and publish (marked
`second`, the quieter style) then Save, so Save keeps the corner. Each
says it is busy only when it sent the save in flight.

**Choices the owner made.** Offline, kept and published later (rather than
off). After publishing, back to reading the card, as Save does. Off
whenever Save is: waiting changes with nothing new are published from the
status menu. Shown on every card, Ready for review included, since anyone
who may edit a card may already publish it.

**What it costs.** Publishing is one tap from the middle of an edit; the
quieter style and the position away from the corner are the guard, and
Unpublish is the way back. On phones under 360px the buttons lose a
little padding so both names fit.

---

## One screen for putting cards in decks

**9 November 2026** · `src/shared.tsx` (`ModulePickScreen`, `ModuleSwitch`'s `onAdd`), `src/card-editor.tsx`, `src/spaces.tsx`

A card being written chose its decks in a small sheet, which could pick
only among decks that already existed. Selected cards chose theirs on a
full screen, which had New deck at the top. The owner asked for the card
to work the same way, so a card written for a deck not yet made need not
be left to make it.

Both now open `ModulePickScreen`. The card's ticks are a draft, applied by
Done and thrown away by Cancel. The old sheet took each tap at once, and
that immediacy is what this gives up. The draft is needed because a deck
made on the screen is ticked in it before the card has said yes to
anything. The deck is made in the card's language, read off the card as
selected cards' decks read theirs off the selection.

The other callers of `ModuleSwitch` keep the sheet: a course's decks, Prep
mode's and Build a session's. In those places, making a deck isn't
something being chosen, and a course's deck list saves each tap as it
goes.

---

## Where you are is one line at the top of the page, and one sheet (0.601)

**10 November 2026** · `src/places.ts` (`whereRows`, `langsSummary`), `src/ArabicTrainer.tsx` (`PlaceButton`, `WhereSheet`, `CornerMenu`), `src/shared.tsx` (`PlaceContext`, `TabTitle`)

The owner found the app's choosers confusing, and they were four controls
for one question. The space was chosen at the top of the You menu, and
choosing one went to its address. Learning's corner button chose a space
too, but only narrowed Learning. Learning, Teaching and Admin were a toggle
at the foot of the same menu, with Super admin up among the spaces. The
languages sat in its middle. Nothing on the page said which space you were
in.

Now the right of every tab's title, and the top of Home, holds one button
that says where you are: "Lingua · Teaching · Arabic only". It opens one
sheet. Super admin comes first, then "All your spaces" for someone
learning in more than one, then each space with a line on what you do
there, then the languages. The modes of the space you are in sit under
its row, so a mode is one tap. The You menu keeps you and nothing about
where. Settings no longer opens Super admin; the line is the one way in.

**Why only the space you are in lists its modes.** Whether you teach in
or run a space is worked out where you are: `my-courses` is of one space,
and `orgAdmin` is the address's. Listing the modes of your other spaces
would need the server to answer for all of them, and the owner asked for
no change behind the screen. So another space is a place to go: the app
picks its mode on arrival, as since 0.582, and from Learning it is gone to
with `?open=learn`, to learn there.

**Why choosing a space in Learning both narrows and goes (1a).** The
corner button narrowed and the menu's list went, and the two looked alike;
that likeness was the confusion. One action now does both. The space you
are already in is narrowed to without reloading.

**What it costs.** A line at the top of pages for anyone with a choice.
Learning to another space reloads the app at its address, where the corner
button changed the list in place. Someone in one space who only learns,
in one language, has no line and keeps the space's name in the You menu.

## "Ready to review" is Catch up's pool: Cleared and Learnt cards due (0.603)

**10 November 2026** · `dueForReview` and `onReview` beside `buildSession`, `readyOf` and `homeLine` in `src/ArabicTrainer.tsx`

The owner ran Catch up sessions over all their cards and the home screen's
"ready to review" did not go down. The count took in every met card with
anything askable ready, a level just opened included (see 0.450's "a met
card with a newly opened level reads as waiting"); Catch up asks only
questions already met and due, so it could never clear those, and each
right answer on a climbing card opened the next level and kept it counted.

The owner chose (1b, 2a, 3a, 4a) that both mean Cleared and Learnt cards
with a question due — Cleared kept in because its two reviews are what
make it Learnt, and a card on its top has nothing left to open, so the
loop cannot happen. One predicate, `dueForReview`, is the count and Catch
up's pool. Met cards still climbing with something waiting (and cards
asked for by name that are not otherwise due) are counted apart as
`climbing` and shown as "in progress". Start session, Keep going and the
language switcher's order still read everything a regular session would
deal (review + climbing + fresh), so a learner with only climbing work is
never told there is nothing to do.

Given up: a Learnt card that slips back below Cleared leaves Catch up until
it is passed again; it still shows, as in progress, and a regular session
deals it.

---

## Five fixes from a learner's 8 reports (0.605)

**10 November 2026** · `src/languages.ts` (`spelledGrammar`, `saysLittle`, `ctx2ar`), `src/verb-drills.ts` (`readsAs`, `meaningWithoutWho`), `src/ArabicTrainer.tsx` (`meansOtherThan`)

The owner read the reports and chose each fix.

**"Neutral" is said last.** A question names the fewest grammar labels that
tell its form from the card's others, gender first. وانتو (neutral plural)
beside وانتَ and وانتِ was told apart by gender alone, so the question said
"neutral" and never "plural". The owner chose, over naming every label,
that a value marked `saysLittle` on its axis is tried after the others: it
is still said where nothing else tells the form apart.

**"Who is it?" reads marks.** Persons were compared by bare letters, so
عندِك wanted *you (m)* as well as *you (f)*. The owner chose to count the
marks on the screen rather than to hide them. A person is right where the
letters match and no letter is marked differently in the two; a mark one of
them leaves off is no disagreement. So a masculine written bare, عندك, still
counts beside عندِك: the app has nothing to rule it out by. Only "who is
it?" reads marks; everything else that compares a verb's cells, such as
whether a tense has anything to ask, still goes by letters.

**"Who is it?" puts its verb in the plain form.** An Arabic verb is filed
under its *he*, so a card's meaning is often written "lives", which reads
as *he*. The first word of the meaning loses its -s by plain English rules,
with a short list of exceptions. No owner choice: it is what 0.586's "says
nothing about who" meant.

**"Choose the meaning" never offers a second right answer.** A wrong
meaning is refused where any meaning written on it is also written on the
asked form, from the asked form's own card or any other. A form of the same
card with a different meaning (a plural) still stands.

**Typed "fill the gap" shows the phrase's meaning from the start.** It was
behind the hint, and free, but two reports took the question for a test of
remembering the phrase. The owner chose to show it, as "choose the missing
word" has since 0.586. The hint is the word's pronunciation again, and
costs the mark. `hintPhrase` is kept for any question that wants it back.

---

## Students learn to read without harakat (0.608)

**11 November 2026** · `withoutMarks`, `piecesOf` and each pack's `marks` in `src/languages.ts`, `readsBare` in `src/scheduler.ts`, `MarksShown`, `useMarked`, `formReadsBare` and `bareTwinsOf` in `src/ArabicTrainer.tsx`

The owner's goal is students who read Arabic without harakat, as it is
written everywhere outside a textbook. Until now the app only ever showed
a word as the teacher wrote it, so a student who learnt from vowelled
cards never practised without the vowels. The owner chose, in
conversation (1a, 2a, 3a, 4a, 5a, 6a, then 1a, 2a, 3a, 4a, 5a, then 1a):

**A word goes bare when the first level is passed.** Its harakat are on
while what it means is being learnt and off from the second level of its
ladder, on every question including first-level ones that come back. The
test is `reachedLevel(…, 2)`, the same one a word inside a sentence is
measured on, so two misses running on the first level put the marks back
until it is recovered. Options and tiles follow the asked word, so no
option stands out by its marks.

**A sentence is bare from the start.** The owner did not want sentences
to be met vowelled first. Scenes, texts, phrases, examples, replies and
sentence cards are bare whatever the student knows of their words.

**No new exercise.** "Read the bare word" was first proposed as picking
the right vowelling from several; the owner wanted the existing exercises
without harakat instead. Nothing is scheduled twice: the bare word is not
a separate thing to learn (1a, over a bare twin of every reading question).

**Help is a tap, and costs a near miss.** A word not inside a button is
tapped for its marks, and only that word; options and tiles, which a tap
would choose, have one "Show the harakat" for all of them. Either marks
the question as `toldAnswer` does, graded "hard". The words lent are kept
against the question they were lent on, not cleared by `resetExercise`, so
no path to the next question can carry them over.

**The answer keeps its marks.** Once answered, words are shown as written
(the answer line, the prompt, the options); a sentence stays bare, except
the word that filled its gap, which is the answer.

**Display only.** What is stored, what is marked as right and what is
typed are unchanged. A context is provided around the question and read by
the one component that draws the script, so card lists, the editor and
anything outside a question show what the teacher wrote.

**One exception, not asked for, made for the build's sake.** Bare, two
spellings can become one: كَتَب and كُتُب are both كتب. A question showing
two spellings that differ only in their marks — the asked word and
another card the student holds, two options, or two persons of a verb's
tense — keeps every mark. Without this, "Who is it?", which reads the marks
by design (0.605), would ask a question with no right answer, and "Choose
the word" could offer two options that look the same. Only spellings
written with marks count as twins, so a word typed once bare and once
vowelled is not one.

**Teachers are told** under a word card's script when it has no marks at
all: the student then never sees it vowelled. A note rather than a refusal,
because some words need none; not on sentences, which are bare anyway.

Given up: a word whose harakat are its only difference from another the
student holds is never practised bare. The tip under a bare prompt ("Tap a
word to see its harakat") is on every such question, which some may find
repetitive; it is how a student finds out the tap exists.

**0.609: the tip is shown in the first three sessions only.** The owner
chose (1b) to keep it while it teaches and drop it once it repeats. Counted
on the device, like the listening pause, rather than in the synced
document: a count of how often a line was seen is not learning, and a
write to the synced settings would stamp them and hand this device's other
choices to every other one. A session counts once, known by its first
question, so a queue rearranged mid-session is not a second session. The
cost is that a new device shows it three times more. The owner also chose
(2a) to keep the exception for spellings told apart only by their marks.
## A counting phrase is asked in the figures English uses (0.611)

**11 November 2026** · `src/ArabicTrainer.tsx` (`castFace`, the answer
screen's `also-figures`), `tests/numbers-counted-faces.test.mjs`

A counting face's top question (`own2ar`) showed the phrase as "٥ Sisters":
the language's own figure beside an English noun. A learner reported it as
a muddle. The owner chose to show the phrase in the figures English uses,
"5 sisters", and keep the language's own figures for the plain number
cards, which already ask ٥ alone. This reverses 4 October's "shows the
language's own and nothing else" for counted phrases only; that rule is
about reading a number, and a counted phrase is about the word a number
takes before a noun.

The owner also chose to keep the key, so passes made from ٥ still count:
the Arabic written is the same either way. The owner considered and turned
down an Arabic → English question showing ٥ in the phrase: beside the
words it gives the number away, and in place of them it no longer asks the
word the face is about.

The answer screen's "In Arabic numerals" line is skipped where the prompt
already is the English figures, so it does not say "5 sisters" twice.

Left alone in the same batch: the noun rotates only among those learnt in
the plural (the owner's rule from 7 October, kept), and the whole phrase's
pronunciation after a gap is shown where the phrase has one written
(since 0.583), which the reported phrase did not.

## A report says what the learner was looking at (0.612)

**11 November 2026** · `src/ArabicTrainer.tsx` (`reportExtras`, `KnownNumbers.faceNouns`), `src/numbers/generate.ts` (`faceFits`), `server/api/courses.js` (`report-flag`), `src/flag-export.ts`, `src/types.ts` (`Flag`)

Four reports in one batch (0.611) could not be answered from the export:
"Asked" is the word the question was about, which on a counted number is
أربع أخوات while the screen said "٤ Sisters"; a report on a phrase's
pronunciation needed to know whether the phrase had one written; "two
meanings in the proposed answers" needed the answers; and "sisters every
time" turned on which nouns the app had to choose from. The owner asked
for reports to carry what was needed next time.

So a report now carries four optional plain-text lines, each sent only
where it says something: `shown` (the prompt as on the screen, where it
differs from the word), `phrase` (script — meaning — pronunciation, saying
"no … written" where a part is missing, since its absence is usually the
answer), `options` (the choices offered, not a matching grid's), and
`nouns` (for a counting face: the nouns `faceFits` finds now, the same
list `faceAsk` draws from, and every noun the system counts). Text rather
than structure because the export is plain text and nothing else reads
them. The server stores each only when sent, at most 400 characters, so an
older build's report reads exactly as before.

---

## Units: a course's path

**11 November 2026** · `src/path.ts`, `src/types.ts` (0.613 onward)

A course gains a second kind of element beside decks: the unit, one step
of a path a class walks in order. The owner's plan settled the rules
(R1–R37, A1–A7); this entry is why they are shaped the way they are.

**A unit is a deck with a flag, not a new record.** A unit holds cards
exactly as a deck does, joins courses as a deck does, and is sent to
students as a deck is. Making it a deck with `unit: true` meant every piece
of that — saving cards into it, the number parts it holds, backup and
restore, the student's download — already worked. What is new lives on the
course (`path`, `pathLive`, `opened`), because a unit can be in several
courses and each gives it its own place, publishes it separately and opens
it early separately.

**Progress belongs to the card, so the path stores almost nothing.**
Whether a unit is finished is read off its cards each time: every word
and sentence card cleared. A card cleared through another deck or course
counts. The one thing remembered is which units were ever *reached*,
because "nobody is ever sent back" (R25) cannot be read off the cards: a
card that slips after its unit was finished would otherwise lock every
unit after it again.

**Held means held everywhere it lives, or not at all.** A never-met card
is kept out of sessions only while every deck it is in is a unit the
learner has not reached (`cardHeld`). A teacher who puts a word in unit 5
and in an ordinary deck has said it may come now, and it does. This is
also why the path never filters which words fill a blank: a word stands in
a blank once the learner has cleared it, wherever it was cleared, which
already gives "cards before sentences" without a second rule.

**Named apart from `Unit`.** The trainer already calls one askable form of
a card a unit (`unitsOf`, `quietUnits`). Renaming either would touch
hundreds of lines for nothing; the new thing is a *path unit* in code.

**0.740: the checklist is withdrawn.** The owner withdrew rules R7, R9
and R10 — five sentences with a blank, enough approved cards for each
blank, every word used, one closing scene — because the checklist added
complexity and confusion. A unit now publishes when it holds at least one
card (or word-set part); the server refuses only an empty one. The text
below records why the rules were shaped as they were while they stood;
see "The audit round" at the end for the rest of what changed with them.

**0.614: the checklist counts what the path has taught, and only what a
teacher approved.** A blank needs five different cards (R10), and a card
counts only where a teacher approved a sentence it fills (R11) and it
comes from this unit, an earlier published unit, or is never asked on its
own (R12). Counting by passing review alone would have counted every card
with no review at all, which is the card nobody has read. The pool handed
to `sentencesOf` is the counting cards themselves, so every sentence
counted is made only of words allowed to count; the approval keys are the
ordinary review fingerprints, so nothing about review changes. This is a
rule for the checklist only (R13): a device fills blanks exactly as before,
so a word from a later unit already cleared elsewhere can still appear.
The server judges published cards, as students get them, and may be
stricter than the teacher's screen; the screen says so when it is.

A unit is always on the path of every course that holds it (A1), so
`attach-deck` puts it at the end as a draft there and there is no separate
"unpublish" (A4): a unit is withdrawn by removing it, as a deck is.

**0.615: one setting merged by union, on the device and the server.**
Settings sync whole and last-writer-wins, which is right for a theme and
wrong for the units a learner has reached: a phone that last synced
before unit 3 opened would hand back a list without it, and if unit 2 had
since slipped below finished, unit 3 would lock again — the one thing R25
forbids. So `pathReached` alone is joined by `mergeReached` wherever
settings meet: in `mergeData`, which both the app and a restore use, and
in the sync endpoint before it writes, because an older build that does
not know the field uploads its own settings whole. That costs the server
one more read of the document per upload; reading it against the ETag
the client sent keeps it exact, since any other version makes the write
a conflict anyway. Writing a newly reached unit does not stamp
`settingsUpdated`: the union carries it, and a stamp would hand this
device's other choices to the learner's other devices.

**What is held, and where.** Only never-met cards, and only at the places
a card is first met: the session's pool, the home count (which must equal
it), and a grid's spare tiles, since a spare tile is marked like any
other. Every kind of session is covered by the first, saved sessions,
prep and Ultimate included (A5). Blanks are not filtered: a word fills a
blank only once cleared, wherever it was cleared (R13).

**0.616: the teacher's screens reuse the deck's.** A unit's page is the
deck page with a heading, a checklist and a Publish button, because a
unit is a deck underneath (R1) and every way of adding, editing and
reviewing cards should be the one teachers already know. The checklist is
judged in the course the page was opened from, since a unit can be ready
in one course and not in another. The screen reads every card, drafts
included, and says how many drafts there are; the server reads published
cards only and is the one that decides, and when it refuses, its own list
replaces the screen's. "Needs attention" is the same checklist on a unit
already published (R17): it never takes the unit away from students. The
advice on forms reads only the grammar the language declares, and is
advice only (A6), so a language without gender or number shows nothing.

**0.617: what a learner is shown is counted the way the path counts.**
The stages on Home and a unit's page are worked out by one function
(`unitStages`) that reads the same items as "finished" (`unitItems`), the
same cleared test, and leaves out what can never be asked and the text or
conversation, so Words and Sentences both full is exactly a finished unit.
A unit's items are never found through its title, which two decks can
share, nor through a card's `source.deckId`, which names one deck of
several. The fifth state — open, and not the current unit, because an
earlier unit slipped after this one opened — is shown as "Open"; the plan
named four, and none of them was true of it.

**0.618: marking a unit cleared reuses "This was too easy".** No new
write: `liftLevel` from a top-level key, as `creditNumbers` does it, which
already means "up every level, no passes, a review a day out". So marking
never makes a card learnt (R33), never touches one already cleared or
learnt (A7), and a card missed twice afterwards drops back by the rule
every card follows. Only a unit open for the learner can be marked (R34),
because marking is a way past what the learner has in front of them, not
a way to jump the path; there is no undo (R36) because the cards' own
states are what was written, and there is nothing else to take back.

One case the plan said to stop at, and the owner has not yet answered: a
number part's questions in figures open only once the ten figures are
cleared, and marking clears the figures in the same write that lifts the
part. So the part reads below cleared afterwards, with new questions, and
the unit is not finished until they are answered or it is marked again.
Left as built rather than adding a second way to clear a part.

**What was weighed and left out of the first version.** A class view of
who is on which unit, a goal line per unit, turning a deck into a unit,
a teacher's switch for "Mark as cleared", undoing a marking, marking a
locked unit or several at once, units in a learner's own space, any
change to how word sets are written or to the stretch rule, any filter on
what fills a blank, any rule refusing to put a card somewhere because of
where else it is, any new exercise, level or scheduling rule, forcing new
words into unit order among the units already open, and scoring the
variety of forms. Each would change what the owner decided above; none
was needed for the path to work. Which of them are wanted later is the
owner's to say, and they go to BACKLOG.md when they do.

**0.620: one press clears a number part whole.** The owner answered the
question above with 1b: marking a unit that holds numbers also clears
the part's questions in figures, so the unit is finished in one press.
Still `liftLevel` and nothing else: `clearPathUnit` lifts once, reads the
ten figures as cleared the way the app will read them from the saved
cards, and lifts the part's skill again against the ladder that gives
it, putting the figures index back as it was. No second way to clear a
part was added; a second press writes nothing.


## A stretch of the number line opens on six in ten of its words (0.622)

**13 November 2026** · `STRETCH_SHARE` in `src/ArabicTrainer.tsx`,
`tests/numbers-progress.test.mjs`

The owner lowered the word route through a stretch from 80% to 60%,
rounded up as before: six of ten for 0 to 9 and for 10 to 19, two of
three, both of two. Seen on a learner with seven of 10 to 19's words
learnt and three climbing, and twenty cards waiting on one more.

The sentence gate (`sentenceWaits`) had read the same constant since it
was written. It keeps 80% under a constant of its own, `SENTENCE_SHARE`,
because the owner asked about stretches and a sentence is read whole.

Safe for the reason 0.416 gave: each number is still asked only once
every word in it is cleared (askingsKnown). What opens sooner is the
words of the stretch above, which enter through the session mix's
learning share and the limit of 20 in learning like any new card.

## A session tops up with the card furthest through its wait (0.623)

**13 November 2026** · `mixSession` in `src/session-mix.ts`,
`tests/session-mix.test.mjs`

When the shares left places empty, cards not yet due (`ahead`) filled them
nearest due first. An answer before a card is due moves nothing, so a
learner who sat several times a day was topped up with the same handful
every sitting, as long as they were out of the last three hours' window.
`ahead` is now sorted by how far each card is through its wait, (now −
lastSeen) / (due − lastSeen), highest first, then by due. The `recent`
list (practised in the last three hours) keeps its order. This is stage 1
of the plan to organise practice by skill, agreed with the owner on 13
November; it stands on its own.

**Why not longest unseen first, as the plan said.** Measured over ten
seeds of the forgetting learner (`forgetter`, 200 mixed cards), old rule
against longest unseen against furthest through its wait, words known a
month on: 1 a day 32.9 / 32.7 / 31.8; 3 a day 121.8 / 120.7 / 121.5;
3 a day struggling 28.9 / 29.8 / 31.5; 15 a day 193.6 / 188.8 / 193.3.
Longest unseen cost the keen learner about five words, worse in every
seed: the cards unseen longest are the strong ones, spaced furthest, and
the old rule had (by accident) kept returning to weak ones. Furthest
through its wait sends a card just answered to the back and still leans to
short waits. On the keen 400-card life each card was dealt 3.95 times a
day under the old rule, 1.01 longest unseen, 1.58 furthest through. The
once-a-day learner's 1.1 fewer is within the spread between seeds, though
seven seeds of ten came out lower. The owner chose this on 13 November.

## A form the teacher removes is set aside, not dropped (0.624)

**14 November 2026** · `foldForms` and `foldCourses` in `src/shared.tsx`,
`tests/form-aside.test.mjs`

`foldForms` built the learner's forms from the teacher's fresh copy, so a
form or line the fresh copy did not have was dropped with its schedules,
and the loss spread by sync. It now also returns the learner's forms that
found no mate and carry work, and `foldCourses` keeps them in the existing
`parked` drawer under the card's id, by form id (`forms`, and `lines` for
a conversation's turns). A fresh form whose id is in the drawer and which
has no work of its own is given the drawer's schedules (none answered
before the card's `reset`), and the entry goes. Nothing new is stored: the
drawer already syncs, merges by its `at`, and ages out after 180 days.

Two things the plan did not say. A card still here used to have its
drawer entry deleted on every refresh; it now keeps the entries for forms
it does not carry, so a whole card coming back without one of its forms
keeps that form's work set aside rather than losing it. And a card that
leaves a course joins its own progress to whatever was already set aside
for it, rather than writing over it.

## Two named forms are never matched by place (0.625)

**14 November 2026** · `foldForms` in `src/shared.tsx`,
`tests/form-aside.test.mjs`

`foldForms` fell back to matching an unmatched fresh form with the old
form in the same position, so a named form put where a removed named form
was inherited its schedules. The fallback now applies only where at least
one of the two has no name (`-f~`, `-l~` or `-t~` in its id).

The plan said "only when both have no name". That would break the case
the fallback still serves every day: an old card's forms carry place-ids
(`-f0`) on devices until a teacher next saves it, and that save names all
of them at once (`-f~x`). Under "both", every such save would start every
sub-form afresh. So the rule refuses the place match only when both forms
are named, which is exactly the removed-and-replaced case.

## A device carries progress it does not know (0.626)

**14 November 2026** · `liftStates` in `src/ArabicTrainer.tsx`,
`checkAnswer` in `src/languages.ts`, `src/tense-skills.ts`,
`tests/unknown-exercises.test.mjs`, `tests/stored-shape.test.mjs`

`liftStates` rebuilt each form's `s` from `TYPES` on every load, sync and
restore, so a record for an exercise this release does not know (a later
release's, or a retired one's) was dropped from the device's copy and lost
for good if that copy ever replaced the server's. It now carries every
other key as it is, unlifted, except the two pre-v2 names (`mean`,
`write`) that are lifted into `ar2en` and `en2ar`. Its comment's worry — a
stale mapping writing a fresh state for a retired type — does not return:
nothing is written for such a key that was not already there.

Nothing reads those records. Every reader asks of `TYPES`; the few that
walked a form's whole `s` (the tense skills' seeding, `shaky`, `rightAt`)
now skip names outside `TYPES`, and `checkAnswer` marks an unknown name
wrong instead of throwing. The test runs standings, next review, weak
spots, the workload, the climb, the ladder and both session builders with
and without such records and requires the same answers.

`tests/stored-shape.test.mjs` guards the places older devices drop things
from (the plan's D2 to D5): the document's top-level fields, the setting
names the app reads, what a course refresh keeps of the learner's on a
card, and that every progress write stamps `updated`. Each fails when a
change adds to that list, so the change has to say why older devices will
not erase it.

One existing test changed, because its sentence is no longer the agreed
behaviour: `tests/cards.test.mjs`, "a card's second accepted spelling
keeps its schedule across a load", asserted that a key naming an exercise
that does not exist is dropped. It now asserts that it is carried as it is.

Shipped alone, before any exercise is added, so it reaches devices first.

## A course's switches (0.627)

**14 November 2026** · `src/course-practice.ts`, `availableTypes`,
`practiceIndexOf`, `standingKeys` and `englishModeFor` in
`src/ArabicTrainer.tsx`, `set-course-practice` in
`server/api/courses.js`, the Exercises section of the course page in
`src/spaces.tsx`, `tests/course-practice*.test.mjs`

A course carries one record, `practice: { mode, off }` — a shortcut
(`with`, `little`, `none`, `custom`) and the exercises switched off by hand.
Absent is everything on. It lives on the course record only (never in a
learner's settings, which older devices overwrite whole), is written
whole by `set-course-practice` (a teacher of the course, or an admin),
survives every other course write because each spreads the stored course,
and is part of `materialVersion`, so devices fetch it when it changes.

**One door.** `allowedTypes(practices, supported)` decides, and it is
applied once, inside `availableTypes`, before the answer is cached. The
practices come from `practiceIndexOf(courses, decks)`: for each course
card, the switches of every course whose decks list it (null for a course
without any). A question is asked if any of them allows it; a card in no
course — the learner's own, or a value a deck borrows — allows all.
`ENGLISH_TYPES` lists the exercises that use English; number and time
exercises write figures in the English field and are not among them.

**No translation and "nothing but English".** A form that had a meaning
in English and is left with no exercise needing a picture, recording,
phrase or scene is asked nothing. A recording counts (it gives "write what
you hear"), as the plan lists it among the things that can teach without
English.

**Keeping status across a flip, without storing anything.** What a form is
asked is what Cleared and Learnt are read over, so a flip could demote a
card. `standingKeys` is laddered with two corrections, applied only to
cards whose courses have switches: a question the form has not yet shown
(not solid, never wrong twice running) does not hold back a form that has
made a pass on anything; and a question switched off on a level above
everything the form is now asked, with passes on it, still counts. The
readers that say where a card stands (`cardStandings`, the value reach,
path units, "not seen lately", the next pass) read `standingKeys`; what is
dealt reads `laddered`. A course's record is never removed once set — going
back to With translation keeps one — because removing it would end the
first correction. The plan's D6 is the same idea for the skill rules.

**English on screen.** `englishModeFor(card)` reads the most English any of
the card's courses allows: shown, behind a tap (Little), or hidden (None).
Hidden removes the meaning lines on questions, on the answer and on scenes.
Behind a tap applies to the meaning on the answer; opening it is folded
into `leaned` like the marks put back on a bare word, so a right answer
becomes a near miss. Questions that are themselves about English are
already switched off by the same shortcuts.

**The teacher's counts** (`untaughtWithoutEnglish`, `withoutQuestions`)
read the teacher's cards, never a student's device: a rough reading of what
a word card can be asked from what it holds. Word cards only.

## A spelling near miss keeps the run when writing from the meaning (0.628)

**15 November 2026** · `keepsRun` and `markedState` in `src/grade.ts`,
`tests/near-miss-run.test.mjs`

Stage F1 of the plan, which needs none of the skill doors and so ships
although the skill rules stay off. On an exercise that makes the word from
its meaning (`WM` produce in `src/word-skills.ts`: `en2ar`, `img2ar`,
`ctx2ar`, `own2ar`), an answer the language marks `near` or `harakat`
appends nothing to `hist`. `solid` and `missedTwice` read `hist`, so the
answer neither counts towards right twice running nor breaks it, and does
not take the passes away. The rating (hard), the near-miss count and the
schedule are as before. Only those two reasons: `missing`, `ending` and
`otherForm` are near misses too, but about the word's form rather than its
spelling, and the plan names the two.

## Personal sets, stage 1: a set on a deck, a voice on a recording (0.629)

**15 November 2026** · `src/sets.ts`, `save-set` and `voiceMap` in
`server/api/courses.js`, `src/types.ts`, `cardToItem` and `voicedClips` in
`src/shared.tsx`, `src/card-facts.ts`, `tests/sets.test.mjs`,
`tests/sets-server.test.mjs`

The first phase of `docs/PLAN-personal-sets.md`. A personal set is a deck
with a `set` field (`SetConfig`): its wording, its word lists (other decks,
by id), the words said with the name, and what is asked. One server action,
`save-set`, modelled on `set-deck-parts`, writes it whole or removes it
with null; it is read by `readSet`, a total hand-written reader with limits
and default wording, which the server imports from `src/`. It goes into
`materialVersion` only where present, so no existing version moves.
`my-material` sends decks whole and every other deck write spreads the
stored record, so nothing else on the server needed to know.

Who is speaking is `voices` on a form, a name per recording hash, kept only
for hashes in `clips` or `slowClips`, trimmed to forty characters, absent
when empty. Narrowed beside `slowClips` for forms and scene lines; also in
`RETIRED_CARD_FIELDS` so a card-level copy never lingers. The device
carries it onto its forms; the read-out names each recording's speaker.

The release numbers are one later than the plan's, which was written
before 0.628 shipped. Cost: none visible; a deck field and a form field
that older builds ignore.

## Personal sets, stage 2: asking the student (0.630)

**15 November 2026** · `chosenList`, `resolve`, `pictureState`,
`stepsToAsk`, `keptAcrossReset` in `src/sets.ts`; `setViewsOf`,
`resetForm`, `SetQuestions`, `askFirst` in `src/ArabicTrainer.tsx`;
`tests/sets.test.mjs`, `tests/sets-device.test.mjs`,
`tests/unknown-exercises.test.mjs`, `tests/smoke.mjs`

The second phase of `docs/PLAN-personal-sets.md`. A student's answer is a
record at `s["set-answer"]` on the picture's lead form, written only
through `withAnswer` and saved through `persist`, so it syncs, is backed up
and is deleted with the practice it sits in. No server action, no cache, no
new field. Choosing a list writes `list` into every picture's record at
once; the set's chosen list is the `list` of the latest record, while that
deck is still one of the set's lists and held.

Reset scheduling now goes through `resetForm`, which keeps the answer and
re-stamps it with the reset's time: the merge drops anything older than a
reset, and an answer is not a schedule. `unknown-exercises` now carries an
answer in its fixtures and asks for the same standings, sessions and sync.

Before `begin`, `beginWeak` and `startSaved`, whatever is new (a list to
choose, a picture never answered or no longer matching) is asked first.
The session starts on the next render, from an effect, so it is built from
the answers just given rather than the cards as they were when the button
was pressed. "Skip the rest" marks the unanswered pictures skipped, as the
prototype does, so the same questions do not come back before every
session; a skipped picture is still counted on Home.

Cost: one small CSS rule for the row of other photos on the question
screen (`at-picthumbs`). The screens are dark until a teacher can make a
set (stage 4).

## Personal sets, stage 3: practising a picture (0.631)

**15 November 2026** · `kindsFor`, `pairText`, `pairClips`, `isRealChange`,
`answerLine` in `src/sets.ts`; `setIndexOf`, `setSetIndex`, `setTypes`,
`castSet`, `setChoicePool`, `setReportLine`, `restartItem`, `voiceLineOf`
and the `imageAt` turn in `castFill`, in `src/ArabicTrainer.tsx`;
`tests/sets-ask.test.mjs`

The third phase of `docs/PLAN-personal-sets.md`. A module-level set index,
set from `installIndexes` and from the app's render as the path index is,
says which items are pictures, how each stands, what word its answer
resolves to and which kinds it takes turns between, and which items are
out of play. A picture's lead form offers only the two picture exercises
and the two listening ones (`setTypes`, inside `availableTypes` before the
course switches); its other forms offer nothing. `castSet`, first in
`castFill`, chooses the kind by `turnOf` on the question's own schedule, as
everything else that varies between askings does, and keeps the picture's
id and progress, so progress stays on the picture: one picture takes turns
rather than keeping progress per kind, and a real change to an answer
starts it again (`restartItem`, from Settings only).

Wrong choices are of the asking's kind (`setChoicePool`): other names,
other words of the chosen list, or the learner's own pairs and this name
with other ticked words. "Both together", heard, is played as two
recordings through the existing `recSeq`, in one voice where one person
recorded both. Out of play — a picture that doesn't apply, a word held only
in a list not chosen — goes through `inPlay`, so Home, the counts and every
session read it; a hand-built Ultimate or Weak session reads all items and
could still take such a card if it was saved in a session earlier, which is
left as it is.

Every card with several pictures now shows `images[turn % count]` on its
picture prompt and answer, and each picture choice its own next photo;
which card a tile is stays keyed on its first. Cost: a picture prompt is no
longer always the teacher's first photo.

## Personal sets, stage 4: the teacher's side, and the choices behind sets (0.632)

**15 November 2026** · `SetSection`, `setModulesForTrial` in
`src/spaces.tsx`; `RecordingScreen` in `src/card-editor.tsx`; `setGaps` in
`src/sets.ts`; `standInSets` and the trial index in
`src/ArabicTrainer.tsx`; `tests/sets.test.mjs`, `tests/smoke.mjs`

The fourth phase of `docs/PLAN-personal-sets.md`, which makes sets
visible. The choices that were not obvious, across the four releases:

**A set is a deck, and its lists are decks.** The teacher's only new data
is the deck's `set` and a form's `voices`; creating, attaching, backing up
and deleting are the deck's. Cost: a list's name is its deck's title, and
the picker offers only decks already in the same course.

**The answer lives in `s` under a key that is not an exercise, and is
carried across a reset.** Progress records already sync, back up and
delete, and since 0.626 every device carries an unknown key untouched; so
no new storage, no server action, no privacy question. Reset scheduling
keeps it, re-stamped with the reset's time, because the merge drops what is
older. Cost: an admin clearing a student's progress clears their answers,
and a device older than 0.626 may drop them, after which the student is
asked again.

**An answer is matched across lists by its English.** A student chooses a
meaning, so changing list keeps every answer that the new list also has a
word for; one it lacks becomes waiting and is asked again. Cost: two words
with the same English in one list cannot be told apart.

**One picture takes turns between kinds instead of keeping progress per
kind.** The kind is `turnOf` on the question's own schedule, so a miss
comes back the same. Cost: name, word and both share one ladder, and a
real change of answer starts the picture again.

**Who is speaking is kept per form, and a pair is played as two
recordings.** `voices` names each recording hash; "both together" plays
the word's recording then the name's through the existing `recSeq`,
choosing one person who recorded both where there is one. On the editor
the names are the form's even where the recordings are an accepted
answer's: the recording screen hands the form all the names of its
answers' recordings at once.

**A card with several pictures takes turns between them everywhere.** The
prompt, its answer and each picture choice show `images[turn % count]`;
which card a tile is stays keyed on the first. Cost: the teacher's first
photo is no longer always the one shown.

**A device that has not updated sees ordinary decks.** It asks each
picture's name and teaches every list's words; nothing it stores is lost.

**On the teacher's screens:** the Personal set section sits on the deck
screen of any deck not in My space, with its own draft saved whole through
`save-set`; switching a saved set off asks first and saves null at once.
The plan put a "Personal set" note in "the course's list of decks"; the
course page lists decks as chips, which carry no notes, so the note is on
the deck's tile in the teacher's list of decks instead. The deck screen's
headings are now This deck, Personal set, Cards, and the walk that checks
them says so. A teacher trying a set's picture has no answers, so the
trial gets a stand-in: the first list, and every picture answered with
that list's first word (`standInSets`); with no list, the name alone.

## A new deck's kind is chosen first, and fixed (0.633)

**15 November 2026** · `NewModule`, `NEW_KINDS`, `newModule` and
`SetSection` in `src/spaces.tsx`; `tests/smoke.mjs`

The owner's choice (1a, 2b, 3a, 4a, 5a, 6a): New deck opens a sheet with
three kinds, a regular deck, a unit and a personal set, instead of a
Personal set switch on every deck. A unit asks for its course, because it
is made on that course's path (`create-unit`); the course page keeps its
own New unit. A personal set is made like a deck, through `create-deck`,
and marked as a set at once with `save-set` and the empty set; it asks for
no course, so its lists are chosen on its screen once it is in one. The
section is shown only on a deck that is a set, with no switch: the kind is
fixed once made, so nothing about students' answers ever has to be
undone. In My space the sheet is skipped and a regular deck is made, as
before. No server change. Cost: a teacher who wants a set or a unit of an
existing deck makes a new one and moves the cards (see BACKLOG.md,
"Turning an existing deck into a unit").

The deck-screen walk that reads an open deck's headings is back to its
original "This deck | Cards": an ordinary deck has no Personal set
section any more.

## A card only in personal sets is basic, with optional English (0.634)

**16 November 2026** · `SetOnly`, `BasicBlock`, `FormFields` and the
`missing` check in `src/card-editor.tsx`; `tests/smoke.mjs`

The owner's 1a, 2a. Nothing on the advanced card is read by a set: it
practises only the lead form's word, pictures and recordings, and a "Name"
subtype would only change how the deck's quality is scored. So a card
whose decks are all personal sets is not offered "Build an advanced card",
and its English is not required — before 0.634 it was already optional
once a picture or a recording was on the card, so this only lifts the
star until then. Read from the decks ticked on the card in the editor, so
ticking an ordinary deck brings the box back; a card that already opens as
advanced keeps it, so nothing on it goes out of sight. Cost: none stored;
a teacher who wants another form on a set's picture adds the card to an
ordinary deck first, and the set still ignores it.

## A set's word lists are called decks on screen (0.635)

**16 November 2026** · `SetSection` in `src/spaces.tsx`, `setGaps` in
`src/sets.ts`, `SetQuestions` in `src/ArabicTrainer.tsx`

The owner's 1a. A set's lists are ordinary decks, and the rest of the app
says deck, so the screens do too: "Words to choose from", "Add a deck", and
on the student's side "given two to choose from" and "Choose other words".
Words only: the stored field is still `set.lists`, and the code and the
plan keep calling them lists.


## "Can't reach the server" is one bar that asks for something

**16 November 2026** · `src/reach.ts`, `src/shared.tsx` (`useReach`, `ReachSnackbar`)

The server being out of reach used to be said in about thirty places, each
where its screen kept its errors: under a form, in place of a list, or in
a snackbar that faded in four seconds. On the owner's word it is now one
large snackbar with **Retry**, wherever it happens, and the old wording is
gone from those places.

**It breaks the snackbar's own rule, deliberately.** The ordinary snackbar
never asks for anything, which is why it may vanish on a timer. This one
holds a button, so it stays until what failed has worked, the connection
comes back and it works, or it is closed. It is a separate component for
that reason, not an option on the old one.

**Retry redoes the thing, not "reconnects".** There is no connection to
re-open: each request stands alone. So every place that fails hands over
how to do itself again, and Retry does all of them — reloads the list,
resends the join with the same code. A failure is held only while the
screen it came from is open, so Retry never resends a form nobody can see.
The connection coming back does the same, except for what should only be
redone by hand: leaving a space, closing an account, clearing data, taking
someone off a space.

**What counts as out of reach.** A request that could not be made, and a
502, 503 or 504, which is a gateway answering for a server that is
restarting. Anything else is the server having decided, and stays where
it was shown before, because pressing Retry would be told the same.

**What it costs.** Background work stays quiet: a poll, a sync or the
launch-time check of the courses that fails says nothing app-wide. The
courses' failure is held only while the Courses screen is open. The sync
dot keeps its own wording, since it is a status rather than an error.

---

## Sign-in links (0.638)

**16 November 2026** · `src/sign-in-link.ts`, `keyOnly` in `server/api/courses.js`

A student gets a private link that signs a device in with nothing to type:
the space's address with the sign-in key after `#`. It is the key, carried
differently, and every rule follows from that.

**It works as long as the key does.** No expiry and no "use once": a new
key kills the old link, and that is the only way to kill one. Nothing new
is stored, and the server never builds or sees a link.

**The key is still shown, and the link is shown wherever the key is** —
on "Keep this somewhere safe", on the account page, and to the admin who
made or replaced the key. Arriving by link does not stop the student to
tick that the key is saved; the key and link stay on their account page.

**Opened where someone else is signed in, it asks** "Switch to …?" before
anything happens, and switching goes through Log out, so the first
person's practice is set aside for them. It lands on the space's home
page, as any sign-in does.

**Students only.** Whoever teaches a course, runs a space or is the App
admin is key only, judged by the server across every space at each
sign-in, so a student made a teacher loses their link at once. An old link
of theirs is refused by the app (`via=link` → `key-only`) rather than by
issuing them a new key. That is a soft guard: the key can still be read
out of the link and typed. It keeps a long-lived credential for an account
with authority out of the shape most easily forwarded, without replacing
anyone's key.

**Left out on purpose.** No QR code, and no setting up a whole class at
once; both are for later. On an iPhone, an app installed to the home
screen must be signed in once by pasting the link or key, because a link
always opens the browser.

---

## A sign-in link carries a code of its own (0.640)

**17 November 2026** · `linkCodeFor` and `ensureLinks` in `server/api/courses.js`

In 0.638 a link was the key written as an address. The owner then wanted
every student to have a link at once, without any key changing. Keys are
kept only as digests, so an existing student's key cannot be read back to
make one. So a link now carries its own code.

**Worked out, not stored.** The code comes from the App admin key, the
handle and a count, so the server keeps only its digest, as it does a
key's, and can work the code out again whenever an admin opens a list.
Storing the codes encrypted would have meant keeping a secret readable on
disk; working them out means nothing secret is stored at all. A new key
raises the count, so the old link ends with the old key. The cost: a
changed App admin key changes every link, and a site with no App admin key
has none.

**Two things sign a student in.** The code is accepted wherever a key is.
Practice is kept under the key's digest, which a device holding only the
code cannot work out, so `whoami` tells the device where it is
(`syncToken`).

**Keys are still shown once.** The owner chose to keep keys unreadable
(2b) once the link did the key's job for students. A new key appears
once, inside the person's tile.

**Folded people.** Every list of people that an admin works in uses the
card editor's form fold. There is no fold component to reuse, only that
markup, so `PersonFold` copies it. A row with nothing to open (a teacher
on a course's people) stays a plain row rather than a fold with nothing
inside.


## Home has one button; the rest is Focused training (0.650)

**18 November 2026** · `src/ArabicTrainer.tsx` (`FocusedTrainingSheet`)

Home had Start session, then Weak spots, Build a session and Saved
sessions with its tiles, stacked under it at nearly the same weight. That
made the home screen a menu, and Weak spots, dimmed on most days, was the
second thing a learner saw. The owner moved the three to a screen of their
own, **Focused training**, opened by an icon-only dumbbell at the right of
Start session.

**Named for both halves.** Weak spots narrows a session to what is
slipping, and Build a session to what the learner picks. "Focused
training" covers both and matches the icon. "Practice" was not used
because the app already uses it for a session that leaves the schedule
alone ("Practice done").

**No dot on the dumbbell** (the owner's 3b). The cost is that nothing on
Home says when something is slipping: a learner finds weak spots only by
opening the screen. Weak spots keeps its dimmed-but-pressable behaviour
there, which is still how a learner learns what it is for.

**The dumbbell is drawn level.** The usual icon, on a slant, read as an
"expand" arrow at button size.

**A session started from the screen closes it**, so the end of a session
comes back to Home, not to the screen it was started from.

## Enter presses the one primary button, by one rule for the whole app (0.654)

**20 November 2026** · `src/enter-key.ts`

On a computer, Enter presses the screen's primary button. It is one
listener on the document, not a handler beside each button, because there
are over a hundred primary buttons and a rule each screen had to remember
would be forgotten on the next one. The primary variant was already the
app's way of saying "this is the main action here" (Home's "one primary
button on the screen"), so the rule reads that rather than a new marker.

It asks the uppermost open dialog first, else the page, and presses only
when that layer shows exactly one primary: two is ambiguous, and choosing
by position is how the wrong thing gets done. Toggles (`aria-pressed`)
are passed over — a choice drawn primary because it is chosen is a state,
not an action — and `danger` is never primary, so Enter cannot confirm a
delete. A disabled button is left dead; an `off` one takes the press,
because that is how it says why.

It does nothing on a phone or tablet — `(hover: hover) and (pointer: fine)`
is the test. A phone keyboard's Go is the same key, and the answer box
gave it up there (a thumb on the bottom row marked half-typed answers).
The answer box no longer cancels Enter itself; the pointer test is what
keeps the phone as it was.

A field that does its own thing on Enter cancels the key
(`preventDefault`), and a cancelled key is read as taken. That is the
contract for any new field with an Enter of its own: without it, Enter
would do the field's thing *and* press the screen's button.

## Keep going repeats how a session was started (0.656)

**20 November 2026** · `src/ArabicTrainer.tsx` (`Again`, `buildAgain`, `startAgain`)

The end of a session offered "Keep going", which always started a dealt
session on the home screen's deck, and was left off after anything built
by hand or Weak spots, because those were a change of subject. The owner
asked for it to start "the exact same session" instead, and chose (1a, 2a,
3a, 4a): every kind of session repeats, built and saved ones included; the
settings repeat, not the questions; the button is left off when the same
settings would deal nothing; and it sits above Done, full width.

So a session carries `again`, the recipe it was started from, and every
start goes through `buildAgain`, which is the one place each kind is
built. The end screen builds that recipe once when it opens to decide
whether to show the button; pressing it builds again for real, through
the same start functions as the buttons on Home, so a personal set's
questions are still asked first. A saved session is kept as itself rather
than as its cards, so a card added to its decks since is in the repeat.
A teacher's one-question trial has no recipe and no button.

Given up: one extra build of a session each time the end screen opens.


## A picture question waits for its picture; pictures sync with the cards (0.658)

**20 November 2026** · `pictureHere`, `canSeeHere`, `pictureTurn`, the
picture-sync effect beside `allImageIds`, in `src/ArabicTrainer.tsx`

`canSeeHere` used to hold back picture questions only offline. Online a
picture question was dealt whether or not its picture was here, and
`CardPicture` then waited on `getImage`, whose 20-second call timeout is
what the learner sat through before "The picture isn't on this device
yet". `warmSession` only fetched `images[0]` of each card, but since
0.631 a card with several pictures shows `images[turn % count]`, so the
other pictures were often never fetched in advance. Reproduced in the
built app with image requests held open: 8 picture questions, 8 "isn't on
this device yet"; after the change, none asked, and with pictures served
normally 10 asked and drawn in both builds.

Now a picture counts as showable once it is in IndexedDB or was fetched
this session (`IMAGES_READY`), online or offline, and `countPictured`
counts only those, so "choose the picture" is not dealt short of tiles.
`imageAt` and the choice tiles take turns only among pictures that are
here. Before the first look at the device (`visibleImages` null) every
picture is assumed reachable, as before.

Every card's pictures are fetched in the background, three at a time,
whenever the cards, the device listing or the connection change. This
departs from the earlier decision to fetch media per session rather than
on sync, which was about not making the first sync wait on every
recording: this does not block anything, and covers pictures only, not
recordings. A picture whose fetch failed is not asked for again for five
minutes (`MISSING_FOR_MS`), so a server that is down is not asked in a
loop.

Where IndexedDB is missing (`setPicturesKept(false)`), the sync does not
run — the pictures would be held in memory and fetched again every launch
— and online a picture question is dealt as before, its picture fetched
when asked. The smoke walk runs without IndexedDB, so it still exercises
that path; `tests/offline.test.mjs` covers the stricter one.

## A fact card on Home, and Practice in place of Start session (0.664)

**23 November 2026** · `src/home-card.ts`, `HomeCard` in `src/ArabicTrainer.tsx`

Once Weak spots and Build a session moved to Focused training (0.650), Home
had a lot of open space. The owner wanted it more engaging without simply
showing more of the learner's own numbers. After trying illustrations of
everyday scenes, then geometric shapes, the owner chose abstract shapes in
the logo's own style paired with short facts about dialects and regional
languages.

**The facts.** Written in batches, each checked against a published source,
then approved, rejected or edited by the owner on a review page, and the
approved ones checked again against their sources. They live in the code as
plain data with their sources. Adding facts later means the same review,
not an edit straight into the list. The facts are the same for every
learner, whatever language they study (the owner's 1b): about a third touch
Arabic, Hebrew or Vietnamese.

**The shapes.** Twenty variations on the logo: its hand-drawn loops at one
line weight, its small dot, and the speech bubble from the empty home
screen. They are generated from a handful of numbers rather than drawn by
hand, so they are drawn the same every time and stay small. The logo's
pale lavender would not show on the light panel, so it is deepened, and its
cream dot takes the text colour. The owner tried the logo's teal behind
them in dark mode and preferred the app's own panel colour.

**Turning.** One count per device, moved on when a session reaches its end
screen. Shapes and facts are read off it separately (the owner's 2a). It is
kept on the device and not synced: which card a screen last showed is not
something worth a write to the server.

**Practice.** Start session became Practice (the owner's call; "practice"
had meant a schedule-free session, but only a teacher's one-question trial
starts one now, so learners never see the two meanings). It is taller and
carries the old line above it, shortened, so the most important thing on
the screen is also the largest. The spelling is "practice" throughout
(owner's 1a), so the unit page's button changed too.

**The logo in dark mode.** Two images, the theme showing one, rather than an
inline drawing: the logo is a file the server also serves as an icon, and
two small files cost less than keeping a copy of its drawing in the code.
Only the pages change. The installed app's icon keeps its square, because a
phone always draws an app icon on one.

**A welcome before the facts (0.666).** The owner asked for the facts to
wait until a student has really started. "Started" is the second day of
practice (the owner's 1b), read off the synced practice log rather than
the per-device card count, so it is the same on every device. Before
then the card keeps its place and shape (2a), holding the logo's own
loops and one of two welcomes (3a): one for a student who has not
practised, one for the first day. Any practised day other than today
counts, so a student returning the next morning sees a fact before
practising again rather than being told to "come back tomorrow".

**The dumbbell waits too (0.667).** Focused training appears on the same
day as the facts, the second day of practice (the owner's 1a), so Home
opens up once rather than in stages. Before then there is little behind
it: Weak spots needs a card missed twice running and there are no saved
sessions. No note announces it (the owner's 2a).

**Nineteen shapes (0.801).** "Two meeting", two loops side by side with a
dot at the centre of each, was taken out on the owner's word after
learners said it looked like breasts. A new shape should not put two
matching rounds with centre dots next to each other.
## One rule for "no connection", and three kinds of notice (0.669)

**24 November 2026** · `src/net.ts` (`noConnection`), `src/send-waiting.ts`, `src/reach.ts`

An audit after 0.666 found six kinds of notice about the connection and
about 25 sentences, decided by four different rules for what counts as a
connection problem. On the owner's word there are now three kinds, and
only one is an error:

- **The bar** ("No connection", with Retry) for anything asked for that
  could not get through.
- **"Saved on this device. It will be sent when you're back online."** for
  work kept until it can go.
- **The dot and the You menu's line** for where things stand: grey
  offline, amber while anything waits or syncs, red only for a failure.

**One rule.** `noConnection` decides, for the bar, the queues and the
picture store alike: a request that could not be made or timed out, a
gateway's 502, 503 or 504, and an answer that is not the app's (a wifi
login page). A teacher's card saved during a deploy is therefore kept
like an offline one rather than refused. A 500 is not no connection: it is
the server's own fault, said as such, though queued work still waits
through it.

**Waiting work is said in the menu, not a band.** The two "waiting for a
connection" bands went. That made the menu responsible, so Sync now sends
everything waiting, and a teacher's cards are sent by a module the whole
app reaches rather than by the Teaching screen alone. One send at a time,
whoever asks, so no card goes up twice. Because the browser never says when
the server comes back while the device stayed online, any answer from the
server is announced (`noteReached`), and waiting work and the bar both
retry on it, throttled so a refusal cannot start a loop.

**Never "server".** Most people do not know the word. Faults on our side
carry a short code in brackets instead of instructions for whoever runs
the site; `docs/ERROR-CODES.md` keeps those instructions.

**What it costs.** "No connection" is also said when the device is online
and the fault is ours during a restart — one message, at the price of
being slightly wrong for a few seconds of a deploy. Settings' download
section keeps its own message and button, on the owner's word.

## Weak spots replaces Fix mistakes on the Build screen, and Focused training holds four choices (0.671)

**Fix mistakes is gone; Build a session has Weak spots in its place.** The
two picked the same cards — something wrong in the last two outings —
and differed in what they then asked. Fix mistakes gave each card an
ordinary mix of its questions, including the ones it had never missed,
and needed two exercise types to build at all. Weak spots asks only the
questions that went wrong, worst first. The owner asked for the second
rule on the Build screen too, over the cards picked. `hasRecentMistake`
went with it, and so did its fallback for cards answered before the
outing record existed (any lapse ever counted): such cards now read as
nothing to fix, as they always have for the Weak spots button. A session
kept with Fix mistakes opens as Weak spots (`modeOfSaved`), so nobody's
saved session breaks.

**Focused training: Weak spots and Not seen lately side by side, then
Build a session and Prep mode full width,** each with a line saying what
it is (the owner's brief). Not seen lately is new as a button: the Build
screen's mode of the same name over the cards a dealt session reads, as
Weak spots is (`buildUnseenSession`), dimmed and saying why when there is
nothing to bring back. The Build screen keeps its own Not seen lately for
the cards picked (the owner's 5a).

**Prep mode moved from Progress to Focused training (the owner's 1b).**
Where a prep stands ("Prepping for Exam · 12 days left") is a second
line under its button. The decks it offers are counted in the trainer
now rather than off Progress's deck tiles: the deck tags that are not
path units, with the cards of each that can be asked.

**The choices are their own button (`TrainingChoice`),** not `Button`:
`Button` sets one line in capitals, and these need a name and a sentence
under it. It borrows the ghost button's outline, dimmed state and focus
ring. Its accessible name is the title alone, with the line as its
description, so it is still "Weak spots" to a screen reader.

---

## Uncountable is a value of number, and a tick over a noun's boxes (0.672)

**26 November 2026** · `UNCOUNTABLE` and `agreesAs` in `src/answers.ts`; `GRAMMAR.number` in `src/languages.ts`; `personFor` in `src/verbs.ts`; `readNounCard` in `src/numbers/nouns.ts`; `nounBoxes`, `nounUncountable`, `tickUncountable` and `NounEditor` in `src/card-editor.tsx`

A noun's card had a box for every number the language counts in, and no way
to say the word has none of them but the first: مي with an empty Plural box
was indistinguishable from a noun whose plural nobody had written yet, and
the number screen listed it as "no plural".

**Stored as a number, not as a fact of its own.** `number: "uncountable"`
on the card's own word. A separate per-card field (as person-or-thing is)
would have left agreement untouched, but it would also have let a card say
"uncountable" and "plural" at once, and needed its own column in an import
and its own tag. As a value of the axis it is said wherever number is said.

**Nothing agrees with it.** The agreement tables match a noun's number by
equality, so the one reader of them, `personFor`, takes an uncountable word
as a singular (`agreesAs`). No column of any table names the value, and
none should.

**Counting leaves it out silently.** `readNounCard` answers null, as for a
card that is not a noun, so it is neither counted nor listed as unfinished.

**On the card it is a tick, never a box.** `nounBoxes` leaves the value out
of the boxes and, where the card's own word says it, draws one box (one a
side for a person or an animal). Ticking marks the word in each singular
box and takes the forms in the other boxes out of the draft, with the
pronoun cells on the end of them; they are held until the editor closes, so
unticking puts them back, and a save while ticked drops them — which is
what the owner asked the tick to do. A form in no box is left alone.

**Offered on a noun only** (`optionRules.uncountable.onlyOn`), in Arabic
and Hebrew. Vietnamese declares no number.

**Group words got a line of help and no value.** ناس is a plural of people
and عيلة a feminine singular; marked that way the agreement rules already
read them right, so the card says which box to use rather than offering a
choice most teachers would never need.

**Settled in 0.888:** a collective beside its unit noun (تفاح, تفاحة) is
one card, and the tick became one of three choices — see "The word for a
kind and the word for one".

**Revisit if** teachers want uncountables counted with a measure word
("two cups of water"), which needs measure words as cards of their own.

## Imported cards say they don't reach students yet (0.679)

**Problem.** A learner reported "no material" in a course whose decks they
could see. The course had been filled from a backup, and an import saves
every card as Ready for review (the owner's rule, so nothing a file brings
in reaches students unread). Students are sent published cards only, so
they got the decks and none of their cards, and Home said there was nothing
to practise. The teacher was told "Imported N cards" and nothing more.

**Decided (owner, 1a 2a 3c).** Keep the rule. Say it to the teacher instead:

- The import's own message adds that students won't see the cards until
  they are published.
- A band across Teaching counts the cards that import brought in which are
  still waiting (`waitingToPublish`: a draft, ready for review, or changes
  not yet published), with Show the cards, which opens the card list on the
  new **Status** filter. Held in the screen's state, not saved: it is a
  reminder about the import just made, and the deck and course lines below
  carry the same fact for good.
- A course's screen says what of its decks (units included) doesn't reach
  students, with `notReaching` as a deck already says it of itself.
- The student's side is unchanged (3c): a course whose decks are still empty
  keeps its Practice button.

**Revisit if** teachers import material they have already checked and the
band reads as nagging: a "Publish them all" on it is the next step.
## Personal sets are a space's feature, off until the App admin switches it on (0.683)

A space's document carries `sets`, false when absent, so every space —
those made before this release too — starts with personal sets off. Only
`admin-update-org`, the App admin's, writes it; it rides on `orgCard`, so
whoami's `org`/`orgs` and the address's `org-info` both carry it, and
Teaching reads it off the space on screen (`shownSpace`), which for the
App admin is the one at the address.

Off hides Personal set from the New deck sheet and makes `save-set` refuse
any set but `null` (`sets-off`). Since 0.684 (the owner's 1b) it also hides
every deck that is already a set, in that space, from `my-decks` and
`my-material` — `setsOffAmong` and `hidesSet`. Nothing is deleted on the
server. On a device the set's cards leave the material as any withdrawn
card does, so their progress, set answers included (`s[SET_KEY]` carries
`updated`), goes into the drawer `foldCourses` keeps and comes back when the
cards do. The cost is the drawer's own: it is pruned with the headstones,
so a set switched off for longer than that comes back without its
students' practice. A set's word lists are ordinary decks and stay.

## Modules: one word for decks, units and personal sets (0.686)

**The owner chose *module* as the word for anything a course learns
from** — a deck, a path unit or a personal set — over set, collection,
study, material, pack and learnable. "Deck" had been doing two jobs: the
umbrella (the Decks tab, "Delete deck" on a unit) and the plain kind ("What
kind of deck? Regular deck / Unit / Personal set"). Now:

- Wherever the screen means any of the three, it says *module* (the
  owner's 3a), on the student side too (4a): Progress, Prep mode, Build a
  session, the help text.
- The plain kind is **Deck** (1a); "Regular deck" is gone.
- On one module's own screen the screen names its kind (2a):
  `moduleKind` in `src/modules.ts` reads `unit === true` as a unit and a
  `set` as a personal set, and everything else as a deck. The kind chooser
  and the word lists a personal set draws from stay "deck", because there
  it is the plain kind that is meant.
- Server error codes (`no-deck`, `deck-locked`) are unchanged; only the
  sentences the app shows for them changed.

**Code and data (the owner's 5b).** The owner asked for the rename to
reach the code too. That follows as its own change, so that this release
is wording alone and can be checked as such.

**The code rename, 0.687 (the owner's 1a of the follow-up).** The owner
was offered three depths — code only, code and saved data, or nothing —
and chose code only. Every name a programmer declares now says module:
the type `Module` (and `ModuleDraft`, `PathModule`, …), components
(`ModuleScreen`, `ModuleSwitch`, `NewModule`, …), functions
(`createModule`, `attachModule`, `moduleQuality`), variables and
parameters, and the files `module-quality.ts` and `number-modules.ts`.
It was done with the TypeScript language service rather than by search
and replace, so each name followed its own uses and nothing else.

What stays "deck" is everything that leaves the code: the fields of what
is sent and stored (`decks`, `deckId`, `deckIds`, `inDecks`,
`decksWere`, `deckTitle`), the server's `deck:` records and its actions
(`create-deck`, `attach-deck`), error codes (`no-deck`), backup files,
the card filter's `deckMode` and the class names the stylesheet and the
smoke harness hold on to (`at-deckpill`). Renaming those would have meant
converting the live store, accepting both words from every old backup
and from phones with changes queued offline, for no difference anyone
using the app could see. Where a renamed variable meets such a field the
code says so plainly — `{ deckId: moduleId }`. Comments still say "deck"
where they did; they are prose, and many of them mean the plain kind.


## A unit is placed from its own screen, in every course (0.688)

**26 November 2026** · the unit block in `ModuleScreen`'s render in
`src/spaces.tsx` (`unitCourses`, `checksIn`, `moveUnit`, `openForClass`);
the unit label in Material's Modules list; `tests/smoke.mjs`

The owner asked whether Material should get a Path tab, then chose to
manage units in the Modules tab instead (1b, 2b, 3a): a plain "Unit" label
on the tile, no kind filter, and the path controls on the unit's own
screen. A unit's place is per course (`path` lives on the course), so the
screen shows one block per course whose path holds the unit — the course
it was opened from first — each with "Unit n of m", draft or published,
Move earlier / Move later, Open or Close for the class, that course's
checklist and Publish. It calls the same `move-unit`, `open-unit` and
`publish-unit` actions as the course page's Path section, and writes back
the course's `path`, `pathLive` and `opened` as the server returned them.
No server change.

The checklist for courses other than the one already read for `pathChecks`
is worked out on render with `problemsIn`; a unit is on few courses, so it
was not worth a memo. Remove from this course and Delete unit stay where
they were (the Courses field and the screen's Delete), so nothing is
offered twice on one screen. The list label does not show places, so a
whole path in order is still read on the course page.


## Teaching's Home and its To do (0.693)

**27 November 2026** · `TeachSpace`, `TodoSection` and `CoursesPage` in
`src/spaces.tsx`; `TeaArt` and `SpaceFrame` in `src/shared.tsx`;
`tests/smoke.mjs`

The owner asked to declutter Teaching (1a 2b 3a 4b 5a 6a 7a 8b 9a 10b
11c). The Courses tab is labelled Home; its key stays `courses`, which a
resumed session may hold. To do (`todo`, memoised beside `waitingOn`)
gathers what used to be said in five places: the two `TopBanner`s (lost
recordings, imported cards waiting), the two `.at-reviewbanner` lines over
the Cards list (sentences to review, cards with more than one meaning),
and each course's not-reaching note, which also stays on the course.
`MeaningSplits` now renders on any tab, since its way in is on Home.

**It reads the space's side only.** Those counts are worked out from the
side on screen (`cards`, `reviewMap`), and students only ever get the
space's cards, so To do is null while My space is on screen, and Home's
tab sets the side back to the space. The last count is kept (`todoKept`)
for the badge on Home while the teacher is in My space; it is stale only
if a card is moved into the space from there, and is right again on
reaching Home. Working out the sentence review for both sides at once
would double the heaviest memo in the space for a number on a button.

**Student reports stay out of it** (the owner's 6a): see "Reports from
students are the administrator's alone".

**The course screen's tabs** are the page `Tabs` Material uses: Course
(name, language, student code, path, modules), People, Exercises
(`PracticeSection`). `courseTab` resets to Course whenever another course
opens.

**The empty state** is `Empty` with `TeaArt`, a cup drawn in the logo's
loops and colours, its dot in the page's ink.

**Getting a course started (0.695).** The owner asked To do to stay out
of the way until there is a course, then to say what a course is missing:
a module, then cards. Read off the space's modules linked to each course
on screen (units count; a number part counts as a card). Create a module
opens `NewModule` with `namingFor` holding the course: no language asked,
the course's used, and the deck attached to the course before it opens.
Add cards opens the course's first module, whose own empty panel offers
New card, Add existing cards and Import. A teacher in no course does not
reach Teaching at all; the hidden case is an administrator, or courses
all in languages switched off.

## The sign-up key screen is shorter (0.698)

A new student met seven things to read before their first question. The
key step of `Onboarding` keeps the key's `CodeBox`, one `Help` pointing to
Settings (where `AccountPanel` already shows the link and the handle), and
the hidden username and password inputs that prompt a password manager.
The `keyTicked` tick-box is gone; the button is always live and still calls
`API.keySaved()` before `onDone`.

## A selected tab is green, like everything chosen (0.699)

0.685 made the selected tab in a page grey with a dark grey outline, partly
so tabs would not read as a `Segmented`, whose chosen option is solid green.
Side by side on a phone, that left tabs the one place where chosen was not
the accent colour, and in the light theme the outline was the darkest line
on the screen. The owner chose the bar's way of marking a section (1a): the
accent on an 18% wash of it, with an accent outline. That keeps the
distinction from a `Segmented` (a faint wash, not a solid fill) and drops
`--tab-stroke`. Names are in ordinary lettering at the bar's 14px (2a), so
four tabs on the narrowest phone step down to 11px rather than 9px; and the
track's edge is the 2px everything else has (3a).

## The selected tab's colours go back to grey (0.700)

Having seen 0.699's green tab, the owner preferred the grey: the
selected tab is `--raised` with a `--tab-stroke` outline and `--text` for
its name, as 0.685 had it, and only its icon is in the accent. That keeps
the reason 0.685 gave — a tab does not look like a `Segmented` — at the
cost 0.699 named: tabs remain the one place where chosen is not green, and
the outline is the darkest line on a light screen. 0.699's ordinary
lettering and 2px track edge stay.

## The end-of-session line is in plain words (0.703)

The old lines only made sense to someone who knows how cards are spaced
out. The five lines under the score on the session-complete screen keep
their conditions and their order (`practice`, `session.due === 0`, some not
due, all first-time right, otherwise); only the words changed.

## A student's card page shows only what a student uses (0.704)

The page was the teacher's readout shown to students, and its level rule
was out of date. `Reader` gains `"student"`: everything `"both"` gets
except `ReadKind`, the lede of "The card" and `ReadReference`. Only
`CardScreen` passes it; the teacher's flagged-card screen keeps the default.
`CardLadder`'s four rows became one four-part bar (`at-levelbar`, filled in
`--jade`); `TenseLadder` is unchanged. "High priority" is renamed on the
card screen only; filters, tiles and sessions keep the old words.

## Progress shows three groups (0.705)

Seven boxes, two of them (Cleared, Learnt) unexplained, answered "how am I
doing?". `LADDER_TILES` is now three entries (`learning`, `cleared`,
`done`), each with a one-line `note` where "Level N" was. `byBucket` is
filled as before and gains a derived `learning` bucket (l1–l4 in order);
the `all` bucket and tile went. Learning's list is grouped by `STATUS_RUNS`
with `standingShort` as small print and no per-level bar, which would
compare different climbs. One stacked `at-sharebar` above the tiles.

## A teacher's first screen is Teaching (0.706)

A teacher told to ask their teacher for a code assumes the invitation
failed. `space` still starts from `loadTeaches()`; in `refreshCourses`,
when the device had no stored answer (`teachesKey()` absent, read before
`saveTeaches`) and the answer says they teach, Learning switches to
Teaching — unless the person already chose (`pickedSpace`, set by
`pickMode` and `goToSpace`), the page was opened with `?open=`, or the
space is being tried. A stored "0" still opens Learning.

## A course lists people by name, and its modules come first (0.707)

Teachers could not tell students apart, and the thing they open a course
for was at the bottom. `my-courses` adds `people` (handle → display name,
one `namesOf` call for the whole answer) to each course the caller teaches
or whose space they manage; never to a student, never stored. The People
tab shows the name, the handle under it, and initials from the name. The
Course tab's blocks are reordered: This course, Modules, Join code, Path,
Word sets.

## A course's Exercises tab shows the four presets; switches only under Custom (0.708)

About 57 switches on one page, for a choice nearly every teacher makes with
the preset. `PracticeSection` draws the same `Segmented` and saves the same
way; under it one line per mode (`MODE_SAYS`). The rows of switches are
drawn only when the mode is `custom`. Under a preset, switches left in
`off` from an earlier Custom still apply (src/course-practice.ts is
unchanged), and one `Help` line says how many.

## The quality score waits until there is something to score, and is never red (0.709)

A teacher's first module opened on 11 out of 100 in red. `qualityShown`
in src/module-quality.ts: a score, and either a sentence (the `long` check
applies exactly when there is one) or a recording (`recordings` has a share
above 0). `QualityRing`, `QualityMark` and the module page's quality `Field`
draw nothing below that; the ring's dash state is gone. `poor` is drawn in
the neutral muted colour, never rose; `qualityTone` is unchanged.

## New module no longer asks what kind (0.710)

The first choice a teacher made was irreversible and needed two terms
explained. `newModule()` sets the kind to "deck" and opens naming on both
sides; the `PickSheet` of kinds and `NEW_KINDS` are gone. A unit is made
from `PathSection`'s New unit, as it already could be. Personal sets, where
`setsOn`, are a "New personal set" item in the Material list's `more` menu.
A module's own screen still names its kind.

## Cards and modules say who made them and who last changed them (0.711)

With private drafting going away, "whose is this and who touched it?"
needs an answer on the page. Authenticated writes that set `updated` on a
card or module now also set `editedBy: mine` (save-card new, edit and
pending, its module bumps, card-status, create-deck, rename-deck,
lock-deck, set-deck-parts, save-set, set-deck-practise); migrations, sweeps
and copies do not. `my-cards` and `my-decks` add `ownerName` and
`editedByName` from one `namesOf` call. `madeLine` in card-facts.ts writes
the line; `canEditModule` and `mayEditCard` are unchanged.

## My space leaves Teaching (0.712)

Material and My space were the same screen twice, and a new teacher had to
choose between them before making anything. `TeachSpace` offers the
`myspace` tab only while `hasPersonal` (a personal module or card); an
effect moves a teacher off it once it empties. On the mine side nothing
creates: no `onNew`, no Import, no empty-state `Nudge`; every way out stays.
Its Word sets tab shows only with a personal pronoun card. The server, the
`personalOnly` prop and every other mention of My space are unchanged.

## One set of numbers and one of pronouns per language, for the whole school (0.713)

A teacher met four ideas (my set, shared sets, sets by teacher, a chooser
per course) for what is simply "the numbers". `schoolWordSet(kind, lang)`
picks, among the sets `spaceWordSets()` lists for the acting space, the
first written, with the same `firstWritten` order `reachingSets` uses.
`wordSetPick` returns it (falling back to the earliest reaching the course)
and no longer reads `course.wordSets`, which stays stored. `space-word-sets`
adds `school`; `save-system` marks a teacher's numbers (and clock) with the
space when it has none. `CourseWordSets` and its API wrappers are gone;
`share-word-set`, `course-word-sets` and `set-course-word-set` still work.

## Card lists: a grid and a table, and a tile's actions behind dots (0.714)

A card list had four views — small grid, large grid, a line per card, a
table of eleven columns — and every teacher's tile carried Edit and Delete
buttons and a date. The owner asked for fewer views and less on each.
Chosen (1a–6a): `ListView` is `"small" | "table"`, and a device left on
`"large"` or `"list"` reads as the grid or the table; `CardRow` lost `word`,
`meaning` and `lead`, which only the line drew. A teacher's tile and row put
Edit and Delete (Edit and Remove on Manage cards) in a `MoreMenu`, as the
module tile does; the tile has no date; the teacher's table is Word,
Meaning, Kind, Modules, Status, with the missing-recording pill in Status.
The cost is a tap more to edit or delete from a list, and the columns that
went are reached through Filter and Sort rather than seen. Word-set tiles
(numbers, pronouns) keep their single button: one action needs no menu.

## My space is gone, and its content deleted (0.719)

The owner's word, after 0.712 left the tab for teachers who still had
material there: remove the tab and delete the content. `retireMySpace`
runs `clearPersonal(store, handle, "")` for every user and every owner of a
personal deck, at each start (`retireOnStart`, which logs and serves on a
failure). Creating personal records through the server still works, for
the tests and for old phones; whatever is made is deleted at the next
start. The app offers no way in.

## To do leaves out a course's cards that don't reach students (0.721)

**Problem.** To do on Home listed, per course, `notReaching`'s count: drafts,
cards ready for review and number parts without words, with Open the course.
Three remedies under one line, a button that led to the course's own copy of
the same sentence, and drafts — often kept on purpose — kept To do from ever
being empty.

**Decided (owner, 1c).** Take it out of To do. The course screen's line (with
Show the cards) and each module's line stay, so the fact is still said where
the cards are. The import band in To do is unchanged.

**Revisit if** teachers miss that a course's students see nothing: a line for
a course whose cards *none* reach students is the narrow way back.

## New module asks what kind again (0.722)

The owner's word: bring back the sheet 0.710 removed. `newModule()` opens
the `PickSheet` of `NEW_KINDS` again (outside My space), and To do's
"Create a module" opens it too, keeping `namingFor`: a unit's course
radio starts on that course (`NewModule`'s `initialCourse`), and a deck
or a personal set is attached to it. The sheet is drawn at the frame's
level, beside `MeaningSplits`, so it opens from Home as well as Material.
"New personal set" left the Material list's `more` menu: one place to
choose a kind. `PathSection`'s New unit stays.

## Empty boxes get their button (0.724, 0.726)

A course's empty Modules box gained Create a module (0.724), as To do has.
A sweep of every empty box then found six that said what to do with no
button to do it; the owner chose 1a, 2a, 3b, 4c, 5b, 6b. So a module's
Courses now sits outside the `at-cardlock` fieldset and saves on tap
(`saveModuleCourse`), as the course screen's `toggleModule` does; while
editing it also patches the draft, as `saveBuiltins` does, so Save neither
undoes nor repeats it. The cost: a module's courses are no longer part of
the edit that Cancel throws away. People's empty Students box copies the
student code, and the admin's empty Modules tab says teachers make
modules. Left as they were, by choice: the student's Cards and Progress
tabs with no course (Home has Join a course), the "languages switched on"
empties, and the sentence-card picker, where a button would leave a
half-written card.

## An empty course's Modules box offers one button (0.727)

0.724 put a solid Create a module beside the dotted Add a module to this
course, two styles side by side. The owner chose (1a) one button by what
the teacher has: Add a module where there are modules, Create a module
where there are none; (2a) the solid button, as every empty box has, so
`ModuleSwitch` gained `solid`, which draws its add button as a primary
`Button` while nothing is chosen; (3a) Create a new module as the first row
of the sheet, so `ModuleSwitch` gained `onCreate`, which closes the sheet
and hands over to the course's kind sheet; (4a) the new module opens, as
from To do. The row is in the filled course's Another module sheet too,
since it is the same sheet. Only the course screen passes `onCreate`; a
card's module list keeps its own way to make one (ModulePickScreen).
## One bar over a list, and a quiet line under it (0.728)

Teaching › Material › Cards had two rows of controls over its list — New,
three dots and the view button, then the search box with Select, Sort and
Filter — and Sort and Filter opened by pushing the list down. Selecting put
a tray of seven buttons over half a phone. The owner designed the
replacement, and `ItemList` draws it for every list that uses it:

- **One row**: New, the search box, Filter and three dots. On a phone New
  is + alone, so the box keeps 200px; the words come back from 640px.
- **A quiet line** under it: the count, the order and the view switch, in
  small text rather than boxes. They are about how the list is read, not
  what is in it, and boxes for them were the second row.
- **Sort waits for Apply; filters apply as they are ticked.** The owner
  chose the word Apply and chose that it mean what it says: a list
  reordering behind the panel while someone is still choosing is a list
  they have lost their place in. A filter is different — watching the
  count fall is how a teacher knows they have narrowed enough — so the
  Filter panel's button counts along ("Show 5 cards") and only shuts it.
- **Chips on one line that scrolls sideways**, never wrapping: three
  filters on three lines would push the list down as far as the panel did.
- **Select is in the three dots**, first, because a phone has no room for a
  sixth icon — except where it would be alone there (People), where it is
  its own icon rather than dots opening onto one row. A finger held on a
  tile also starts selecting.
- **The search box stays while selecting**: narrowing to what is to be
  ticked is half of selecting, and what was ticked survives a search.
- **One Actions button** at the foot opens a panel of every bulk action,
  each with its own picture, Delete last.

The cost: Select and Import are one press further away, New is an icon on
a phone, a new order needs Apply, and every bulk action is one press
further. Nothing was removed. `menus` and `count` went from `ItemList`'s
inputs for `sort`, `filter` and `total`.

## Simpler teacher screens (0.732)

The owner chose each of these on a page of mock-ups (answers `1a, 2b→7a,
3b, 4a, 5a, 6 none, 7a, 8a, 9a`).

- **Manage cards folded into the module's screen.** A module had two
  screens over the same cards: one to read them and one to change which
  they were. The reading one now holds what the managing one did — New
  card, Add existing cards, Select, Import, Remove from this module — and
  the managing one is gone. The list is the Cards tab's list, with the
  same bar, so there is one way to work a list of cards.
- **Edit replaced by a pencil and a menu.** The module's only fields were
  its name and its courses, and the courses already saved as they were
  tapped (0.725). So Edit opened a whole mode for one text box. The name
  is the heading, and its pencil turns it into a box with Save and Cancel
  in place; Export and Delete went behind three dots on the title line.
  Back still asks first when a rename is half typed. Cost: Rename, Export
  and Delete are each one press further.
- **A card being read is still the locked editor**, with the card drawn on
  top. `docs/PROPOSAL-view-only-parity.md` made reading the editor held
  still so that reading never falls behind editing; that is kept. What
  changed is only what the Basic tab opens with while locked: a hero (the
  word, how it is said, what it means, Export behind its dots), with "This
  card", the advanced tick-box, the stars and the no-vowel-marks note held
  back until Edit. The note became a "to improve" list with a button that
  turns the screen to editing. The hero sits above the fields' lock, so its
  dots work while the rest is held still.
- **The Content block is hidden only when the hero already says all of
  it**: one spelling, one way of saying it, one English, nothing recorded
  or pictured (`onlyWords`). A card with more keeps the block, so nothing
  on it is out of sight while it is read.
- **"What is practised" in words while read.** A table of tick-boxes that
  cannot be ticked read as a form to fill in; one line per form saying
  where it comes up reads as a fact. Edit brings the tick-boxes back.
- **Not changed:** the exercise tiles on the Exercises tab, and the
  Advanced tab, which a card being read shows as before. Courses, which
  already save on tap, are untouched.
- **Two departures from the mock-ups.** The line "Students choose and write
  this word" was a misreading of the Description's own role line, so it is
  not shown; the Description shows only when one is written. The card's
  first tab keeps its name, "Basic".

## A simpler teacher Home, New module panel and Cards list (0.733)

All chosen by the owner on a page of mock-ups. Everything here is switched
on only by the teaching side (a prop or the `teach` class), so the
learner's Courses page and card grids look and behave as before.

- **Join is a button at the foot of My courses, opening a panel.** A
  teacher joins a course once; the code box was a whole section on every
  visit to Home. A teacher with no course at all sees a box saying so with
  the same button, since the empty list was the screen's whole message.
  `CoursesPage` takes `joinButton` and `noneAtAll`; without them it draws
  the old join box, which is what the learner keeps.
- **The caught-up band kept its cup but went slim.** The cup says "done,
  not broken"; the height said nothing and pushed My courses down.
- **Search from six courses.** Five fit on a phone and are read, not
  searched. `ItemList` now draws no search box at all without `match`
  (every other list passes one), so "no search" leaves no empty bar.
- **The three descriptions lead with "independent" and "builds on".**
  That is the real difference between a deck and a unit. Sharing between
  courses is not, since a unit can be on several courses' paths too, so
  neither description mentions it. The personal set's leads with what it
  is for — words that differ per student — and the owner's example. Each
  kind has a picture: cards, a new `path` icon (three stops climbing), a
  person.
- **Two tiles a row, the three dots kept.** One line for the word and one
  for the meaning keeps every tile the same height, so the grid reads as a
  grid; a longer word is a tap away. The dots stay because Edit and
  Remove on a tile are what a teacher reaches for there. The cost is six
  to eight cards a phone screen where twelve showed.
- **A stand-in for a missing meaning.** A card with no English left a
  blank line that read as broken. Its transliteration is the next best
  thing to read it by; a picture or recording card says so. `standIn` in
  `cards.ts`, shared by the tile and the table.
- **A list on a phone, the table kept for wide screens.** A five-column
  table scrolled sideways on a phone and showed two columns. The list
  gives the same facts in a row; sorting moves to the Sort control, which
  every list already has. `CardRows` shares the table's press, hold and
  key handling rather than copying it, and `useNarrow` says no where there
  is no `matchMedia`, so the smoke walk keeps checking the table.

## Chips for filters, rows for Sort, the funnel, and the Exercises tab (0.735)

The owner chose each of these on a page of mock-ups (answers 1a, 2a, 3a,
4a, 6a, 7a, 8a, 9a, 10a).

- **Filters are chips, with no "Any".** Every Filter group drew a segmented
  track with "Any" lit green, so a list narrowing nothing looked as busy as
  one narrowed three ways. Now nothing lit means a group narrows nothing,
  a lit chip pressed again lets go, and green means one thing: this is
  narrowing the list. The Filter button turns the same green (it was
  gold) while anything is. `ChipPick` does both kinds of group — one at a
  time, with the "none" value left undrawn, and several at once for Kind
  and its subtypes — so Kind's tick list and its "Tick a kind" line went.
  The module and blank lists under "In these" / "Leaves one" stay tick
  lists: they are as long as the teacher's material.
- **Sort kept its Apply and its two steps**, as rows and one switch. "Sort
  by" is `RadioGroup` rows with a mark; "Order" is one `Segmented` in
  ordinary letters whose words follow the row picked. A list reordering
  behind the panel while a teacher is still choosing is still the thing
  Apply prevents (0.728).
- **A funnel for filtering, the sliders kept for settings.** The Filter
  button and `FilterMenu`'s default are the funnel. The other uses of
  `tune` were checked one by one: the course's Exercises tab, a card's
  Advanced tab, the admin space, Build a session, a session's Mode and a
  card's subtype are settings, not filters, and keep it. The Modules list's
  "who made it" filter already had its own picture (a person) and keeps it.
- **The translation choice as four rows that explain themselves.** Each tap
  changes what students get at once, so each choice says what it does
  before it is made rather than after.
- **"What this asks" over folded groups under a preset; everything open
  under Custom.** A preset decides the switches, so under one the groups
  are for reading — a row each with its count, opened one at a time, a
  tick, a dash or "Where needed" per exercise. Under Custom the teacher
  decides, so every exercise is on show with its switch. The old "locked"
  rows inside the Custom list could no longer be reached and were removed.
- **The sliding switch is used on this tab only.** The OFF / ON pair it
  replaces was used nowhere else in the app, so `Switch` changes one
  screen; it is in the shared library for the next on/off.
- **The Basic tab's three small changes**, only while a card is written: a
  line under "Build an advanced card" saying what it is for; a worded link
  under the last answer, shown once that answer has text, in place of the
  bare + in the heading (which read as adding a language, and an empty
  second box was never what was meant); and Description folded to one row
  with Add. Whether it starts folded is decided once, when the block first
  draws, so emptying the boxes while typing does not fold them away. The
  links keep the + button's accessible name, "Add another accepted
  answer". The Advanced tab's forms keep their + and − column.
- **Card name was deliberately left required and first.**
- An English description is still kept only beside one in the language
  itself; that rule (`storedDescription`) is unchanged, so a card saved
  with only the English opens with Description folded again.


## A calmer module screen and a more rewarding Numbers set (0.736)

All chosen by the owner on a page of mock-ups.

- **Quality as a row and a screen, so the cards are on the first screen.**
  The score and three cards of advice stood between a module's name and
  its cards. The row (`QualityRow`) says the score, how many ways there
  are to raise it and how many sentences to look at, with the same bar
  (`QualityBar`, drawn from `qualityPlan` so the row and the screen agree).
  The advice (`ModuleQuality`) moved to a `Screen` of its own, drawn
  before the card's so a card opened from a word comes up over it and
  Back returns to the advice. The row is white and outlined like a tile:
  it opens something, it is not chosen.
- **Advice as rows, compared by their points.** Closed, each piece of
  advice is its picture, what to do and its points, so the three can be
  weighed at a glance; open, it says why and lists its words. The "+2" on
  each word chip told how many more sentences the word needs; it was
  noise next to the word, and it lives on in the chip's `title`, which a
  computer shows on pointing and a screen reader reads.
- **One + inside a module.** The green + used to make a new card at once
  and a second button under the list added existing ones. The + now asks
  which (`PickSheet` with two `SheetAction` rows). The panel names the
  module's kind and its name in curly quotes — "Add to the deck “At
  home”" — rather than in italics, because italics do not exist in every
  script a module can be named in. The Cards tab's own + is untouched: a
  card made there belongs to no module yet. The empty module's box keeps
  its two buttons.
- **A finished part is marked by a tick, never by the green outline and
  fill.** Green outline and fill mean "chosen" everywhere else in the app
  (a course pill, a ticked row). A finished part is an ordinary tile with
  a solid green tick before its name.
- **A fixed sample line.** A finished part shows its first four numbers
  as the app says them, always from the start of the part, so the line
  does not change between visits (the owner asked). In the language's own
  numerals where it has them, one line, cut with … when long.
- **The headline has no box.** "Students can count to 19" is a statement,
  not something to press, so it is large text on the page with a muted
  line and a row of steps, and no fill or border. It counts the unbroken
  run of finished parts from the start, because a later part ready on its
  own does not let a student count up to it. Before anything is written it
  asks for the first part's missing words, counted as that part's tile
  counts them, so the two never disagree. There is no number-to-words
  helper, so it says "10 words", not "ten words".
- **The moment of finishing.** The editor keeps, in a ref, which parts
  were open when it opened and after each save that went through; a save
  that opens a part says so in one message (the last part named, "and N
  more" for the rest) and marks the tile "Just finished" with one soft
  glow, held in state that dies with the editor, so leaving Numbers clears
  it. No animation under `prefers-reduced-motion`.
- **Parts named by their range.** "Numbers" before each part was said six
  times under a screen already called Numbers. The labels are data in
  `NUMBER_RANGES`; `partName` puts "Numbers · " back wherever a part's
  name stands alone (its screen's title, its entry in a module, the word
  set picker, its skill card), and `spanWords` gives the figures for
  sentences ("A number from 0 to 9"), where "Thousands and millions"
  would not read.
- **Rows only for numbers with exactly two forms.** Two boxes fit side by
  side on a phone; three do not, and one has nothing to sit beside. So 3
  to 19 are rows under column headings, and 0, 1 and 2 keep a box each,
  with a single form now labelled too so it looks like its neighbours. A
  run of numbers with the same explanation and the same number of boxes
  shares one explanation above it. The boxes keep their names
  (`"3, counting"`), which the tests and screen readers go by.

## Follow-ups to 0.735: the Filter line, tiles, "If needed", the add links (0.738)

Chosen on a page of options (answers 1a, 2b, 3a, 4b, 5a, 6b).

- **One line at the top of the Filter panel, not one per group.** "Tap to
  show only matching cards." The chips that hide cards instead ("Not in
  these", "Fills none") say so in their own names; a line under every
  group was seven lines saying "show only". Kept to six words at the
  owner's request (shorten it); "tap again to undo" is left to be found.
- **`TileChoice` for the translation choice.** The owner asked whether the
  four were in the newest component; they were in the older tick rows.
  The newest is the New module panel's tile (picture, name, line), so
  `TileChoice` draws that as a real radio group with a tick on the chosen
  one. `RadioGroup` stays for plainer choices in a form, such as Sort by.
  Two pictures were drawn for it: `english` (EN in a box) and
  `englishLittle` (EN with only the box's corners).
- **"If needed", defined once above the list.** "Where needed" did not say
  what decided the need. The definition sits above the groups only under
  Little translation, the one place the term appears, headed "In the list
  below" and with the term drawn exactly as in the rows, so it reads as a
  key to what follows rather than as a note about the choice above (the
  owner's note on 3a).
- **The add-answer links lost their underline.** They had taken the app's
  general link style (`at-linkbtn`), which reads as going somewhere else.
  Green, bold and a + picture, as Clear on a list's line, says "do this
  here". Their accessible name is unchanged.

## The audit round: course, unit, card status and wording

**28 November 2026** · `src/spaces.tsx`, `src/card-editor.tsx`, `src/path.ts`,
`server/api/courses.js`, the two stylesheets (0.740)

Every choice here was made by the owner on a page of mock-ups.

**One Modules list on a course.** A course's screen had a Modules section
of chips with crosses and a separate Path section below the join code, so
what a course teaches was in two places that looked unlike each other. Now
one Modules section holds everything, as rows of one kind: the units
under "Units, studied in order", then the decks under "Decks, studied in
any order". The labels say the one thing a teacher has to know about the
difference, in the words a student would use. The course's name is the
heading, with its language and number of students under it.

**Publish is on the unit's row.** An unpublished unit is one no student
sees, so the button that changes that sits where the unit is listed,
beside its arrows and its three dots. On an empty unit it is grey and says
"Add a card first" when pressed, rather than being a dead button.

**The checklist is withdrawn** (see "Units: a course's path", 0.740). With
it went the two pieces of advice that stood beside it on a unit's screen:
how many of its cards were still drafts, and which blanks always took the
same form.

**A unit's screen reports; the course arranges.** A unit can be in several
courses, each placing and publishing it separately, and its screen used to
carry a block of controls per course. Now it says where it stands in each
("Beginners A1 · Unit 1 of 3 · Draft") and each row opens that course,
where it is ordered and published. A unit in no course says so in the
amber box, with "Add it to a course".

**The status panel is today's choices with a line each, and no Unpublish
step.** A published card goes straight to Draft or Ready for review; Draft
there is what Unpublish was, with its confirmation, and Ready for review is
that followed by marking it for review, made as two calls in order — the
same two the Select panel's Change status already made. No row is red;
Discard changes still asks first.

**"Groups" for tags, and "a name for this exact card" for its ID.** A
teacher reads "group" wherever the screen meant a set of words a blank can
take any of. Nothing stored, no CSS class and no `{{…}}` a teacher types
changed. The ID is folded away as optional until Add is pressed.

**Capitals for the one main button.** Every button was in capitals, so no
button stood out. Now only the primary variant keeps them; every other
button, on both sides of the app, is in ordinary letters at 15px.

**What the owner chose to leave alone:** where the student code sits; a
module's line in the Modules list; the length of a card's Advanced tab;
the recording screen; student flags, student progress and adding many
cards at once.

**0.741: the rows, tidier.** The owner asked that a row not repeat what its
heading says, so "Unit ·" and "Deck ·" left the line under the name; the
three dots moved to the row's top right corner, where they sit on every
other tile; and Publish moved after the arrows, so the arrows stay in the
same place whether a unit is a draft or published. What the button says is
an open question to the owner.

## Hebrew's ten thousand takes the bound form, once it is written

**28 November 2026** · `src/numbers/he-IL.ts` (`scale`, `HE_SLOTS`),
`src/numbers/build.ts` (`written`) (0.742)

Since 0.152 Hebrew counted ten thousand the masculine way with the singular
after it, and the port to systems kept that on purpose, with a note in the
backlog for whoever read the Hebrew table. It has been read: the written
language puts the bound form of ten in front of the plural, as three to
nine already did.

**The bound way is taken only when ten's new box is written.** Ten gets the
"before thousands" box that three to nine have. A system without it, which
is every Hebrew system written before this release, says exactly what it
said, and reports the box as missing (a gap that does not stop anything
being asked). The alternative, falling back to the masculine ten with the
plural, would produce a hybrid that is wrong both ways, and would change a
learner's numbers without their teacher having done anything.

**Thousands only.** Millions and billions count ten the masculine way and
are untouched; ten million is in the golden table to prove it.

**The cost:** the golden table, which was a fence against any change in
what a Hebrew learner sees, has one row changed and says so. A student who
learnt the old wording sees the new one once their teacher writes the box,
with no warning beyond the teacher's own edit. The composer's version goes
to 2; nothing compares it yet.

**0.743: "Open to students".** A unit's button and status say "Open to
students" / "Not open yet" instead of Publish / Published / Draft, the
owner's 1a, because a card's Publish is a different act. Chosen knowing it
sits beside "Open it early" and "Open course"; the stored field is still
`pathLive` and the server action still `publish-unit`.

## Hebrew verbs: one "I", "we" and "they" in the past and future

**28 November 2026** · `src/verbs.ts` (`joinedInRow`, `keepsApartIn`,
`personAt`, `foldedAt`), `src/types.ts` (`VerbPerson.joinsIn`),
`src/languages.ts` (`HE_SUBJECT_PERSONS`), `src/card-editor.tsx`
(`VerbTable`), `src/shared.tsx` (`ReadTable`) (0.746)

Hebrew's verb table has twelve columns, every person with a gender of its
own, because the present really differs by gender in every person: כותב
and כותבת. In the past and future, *I*, *we* and *they* do not: כתבתי,
כתבנו and כתבו are anybody's. The teacher typed each twice and the
student was taught and asked each twice, under "I (m)" and "I (f)", as if
they differed.

**The mechanism Arabic's one *I* uses (0.456), decided per row.** Arabic's
`joins` is for a whole column: if any row has a different word, the whole
column is kept apart. That cannot serve Hebrew, whose feminine column is
always needed in the present. So a column may declare `joinsIn`, the rows
in which it joins; there the column is a copy unless a different word is
written, row by row and column by column. The column itself always
stands. Four helpers in `src/verbs.ts` are the one answer to both kinds of
join, and every screen asks them: the table, the drills, the read-out, a
sentence about a woman speaker, a learner's device and the editor.

**Why the present keeps both boxes:** it is the one tense in which every
person changes with gender, and joining it would teach a woman the man's
word about herself, which is what 0.261 and 0.309 put right.

**Why *you (f pl)* was left alone:** the written language has a feminine
plural *you* in the past and future (כתבתן beside כתבתם). Spoken Hebrew
often uses the masculine for both, but that is a teacher's choice to make
by typing the same word, not the app's to make for everyone.

**Nothing is migrated.** An old card keeps its duplicate boxes in storage
until its teacher next saves it; the editor opens it already folded, and a
student's device folds it when it reads the card, keeping whichever of the
two schedules the student had got further with. That is how Arabic's
change worked.

**The cost:** two rules now sit behind one field. A join is decided per
row for Hebrew and per column for Arabic, and anyone reading `joins` has
to know which kind a column has. A verb whose past "I" truly has two
forms needs the teacher to tick it and write the second word; until then
the second box is not shown in those rows.


## Every message at the foot of the screen is one bar (0.747)

Measured on a phone, the floating messages had drifted into five sizes:
the snackbar (41 tall, 49 with Undo), a "Working…" pill hugging its word
(103 wide, 40 tall), the connection bar with Retry (73 tall, bigger type),
and a "Deleted … Undo" bar that shrank to its text.

The owner chose the connection bar's size for all of them (1b), with the
connection bar simply matching it (2), and "Working…" as the same bar,
quieter (4a). So `.at-snack`, `.at-reachbar` and `.at-working` share one
rule; the left edge's colour says the kind, and `min-height` is the bar
with its Retry, so a line alone, an Undo or a Retry come out the same
height. A longer message still grows rather than being cut. The cost: a
plain "Saved" is twice as tall as it was and covers more of the screen
for its four seconds, and the floating Edit/Save button lifts higher to
stay clear (148 to 176).

The "Deleted … Undo" bar (3a: make it the ordinary bar) turned out to be
unreachable: nothing had set what it shows since the word list's delete
was reworked, so it was removed rather than restyled. If the word list
gets an Undo after delete again, it goes through the snackbar's `undo`.


## An empty course's Modules section, and its add buttons (0.748)

The tan `Nudge` with Create a module above an empty course's two groups
read as a warning and was a third button for one job. The owner chose
(1a) to drop it and give each group a line saying what it is for while
the course holds nothing (`CourseModules`' `fresh`, `.at-modhint`), and
(2a) to keep the dotted add buttons, so the screen has one shape empty or
filled. `TeachSpace` lost `moduleSwitch` and `createHere`; the course
screen no longer opens the kind sheet.

Reproduced on an emulated phone with a new teacher: Add a unit opened a
`PickSheet` holding New unit alone, and Add a deck took three taps to
reach a name (a panel with nothing to tick, "Create a new module", then
"What kind of module?", where picking Unit made a unit from Add a deck).
The owner chose (3a, 4a) to go straight to naming when there is nothing
to choose, (5a) "Create a new deck" in the panel otherwise, and asked
that the naming be the same for both. So `CourseModules`' `naming` holds
the kind, and one `ConfirmModal` asks "Unit title" or "Deck title";
`onCreateDeck(title)` makes the deck in the course's language, attaches
it, and stays on the course, as `onCreateUnit` always did. The cost: a
deck made here no longer opens on `NewModule`'s screen and then itself;
its description is left empty, as a unit's is.


## Add a unit and Add a deck are one panel (0.749)

Reproduced on an emulated phone: Add a unit was a `PickSheet` of
`SheetAction` rows (New unit, then "Units you already have"; a tap added
one and closed), Add a deck an `AddSheet` (lede, search, create row,
Add/Added toggles, stays open). The owner chose (6a) the `AddSheet` for
both. On whether tapping Added takes a unit out (7), the owner asked for
whatever the panel does elsewhere: `AddSheet` on a unit's Courses and
every `ModuleSwitch` take one out, so it does here too.

So `CourseModules` lost `onAddUnit` and takes one `onToggle`, which is
`TeachSpace`'s `toggleModule`; that now takes the reply through
`tookCourse`, so a unit added or taken out moves on the path at once
(the server's attach and detach replies carry the whole course). The
panel lists the course's units, then the spare ones, in the order they
had when it opened, so a row does not jump as it is toggled. The cost: a
unit students are working through can be taken off the path from the
panel with one tap, as it already could from the unit's own Courses.

## Move units, the empty Cards section, the student code, Modules (0.750)

The owner's choices: (1a) a unit's order is changed on a screen of its
own, Move units, opened from Move unit in a unit's three dots, and the
arrows leave the tile; (2a) arrows only on that screen, no dragging;
(3b) nothing changes until Apply, with Cancel beside it, and the button
says "Apply", not "Done"; (7a) leaving by the close cross with moves not
applied asks Apply, Discard or Cancel. (4a) An empty module shows one
line and two dotted rows, the course screen's add buttons, instead of
the amber box; (5a) its three dots sit on the Cards heading's line,
since the list draws no toolbar while empty; (6b) "Cards you already
have" is renamed "Add existing cards". (8a) The student code moved to the
top of the People tab. (9a) The course's first tab is named Modules and
its inner Modules heading is dropped; the list is nested in the course's
name block so no rule falls between them.

Apply sends the whole order with a new action, `order-units`, rather than
one `move-unit` per step: a save that fails partway cannot leave the path
half moved, and an order that no longer names exactly the course's units
(someone added or took one out meanwhile) is refused with `not-on-path`,
the code `move-unit` already used. `move-unit` stays on the server. The
phone's own back button is not handled by the app, so it leaves Move units
without asking; only the screen's cross asks.


## The teacher's card tiles, calmer (0.751)

The owner found Material › Cards too busy and was shown five things to
quieten (the "Calmer Cards screen" proposal), then three follow-ups.
Chosen: (1a) a card's status as quiet words after a dot, (2a) the meaning
first and bold with the script under it, (6a) the status said whatever
filter is on, (7a) in both grids of teacher's tiles, the Cards tab's and
a module's own, and (8a) "Recording missing" quiet too, in red. Kept as
they were: (3c) the three dots on a tile, (5c) the count line and the
chips. Chosen and held back as a change of its own: (4a) slim text tabs,
which is in `BACKLOG.md`.

On 6a: the first proposal was to leave the status off while a filter
already said it. No filter does. The chip "Waiting for review" is the
Review filter, the sentence cards a teacher has still to read, and a card
under it can be a draft or published; it only looked like the status
because an imported card starts as Ready for review. So the words are
always said.

The order is CSS alone: `order` on `.at-minien` under
`.at-minicard.teach:has(> .at-minien:not(:empty))`. `CardTile`'s markup
and the learner's tiles are untouched, and a tile with no meaning line
(a number range) or an empty one keeps its script as the headline.
`statusNote` in `src/spaces.tsx` draws the status as
`.at-statusbadge.quiet`; a table row keeps `statusPill`. The "Word set"
badge is not a status and is left as it was.

This goes back, for the teacher's tiles, on the note beside
`.at-mininame` that a bold line on top made named tiles the loudest in
the list: every tile has one now, so none is louder than the rest. The
cost: the script is smaller here (15px times the script's scale, from
18), and the order on screen is no longer the order in the markup, so a
screen reader still hears the script before the meaning.

## Quiet tabs, on the card screen only (0.752)

The owner asked to experiment with a calmer, more discreet kind of tabs
inside screens, starting with the create/edit card screen alone. From
mock-ups of each option they chose an underline (names on a thin rule, a
line in the accent colour under the current one), set close together and
gathered at the left rather than sharing the width, with no icons (their
4a, 2a, 3b).

This goes against 0.685 above on purpose: tabs in a page are no longer one
look while the experiment runs. It is a second strip (`.at-tabsq`, asked
for with `quiet` on `Tabs`) rather than `.at-nav2` restyled under
`.at-cardtabs`, so the shared track is untouched and the experiment is one
prop to take out or to spread. What it costs: the targets are as tall as
before (44px) but only as wide as each name plus 20px, and all on the left;
and the icons that told the three tabs apart at a glance are gone.


## Calmer calls for attention, tabs in a module (0.753)

The owner was shown a second set of proposals after 0.750 and chose:
(10a) To do as slim rows in one list, each with its fix as a link; (11b)
the first three, then "Show N more"; (12a) each says what is missing and
the way to fix it, and no longer why it matters; (13a) inside a screen,
something to put right is one line and a dotted button, not an amber box;
(14a) a module's screen in tabs, Cards, Courses and Quality; (15a) in the
course screen's tab style; (16a) the name above the tabs, and the same on
a course's screen; (17a) a tab with nothing to show is left out; (18a,
20a) built as a plan of its own after 0.750; (19b) the course's rename
pencil for administrators only, not for every teacher.

Settled while building, without asking: the "Cards" and "Courses"
headings and the "Deck quality" label inside their own tabs are dropped,
since the tab already says it; on an empty module "Restore from a backup
file" moves from the dots on the old Cards heading to the screen's own
three dots; the quality screen is replaced by the tab, not kept beside
it; the learner's "Join a course" box is unchanged. The release is 0.753,
not 0.751 as planned, because 0.751 and 0.752 had already gone out (the
calmer card tiles, and quiet tabs on the card screen).

`Heed` (in `shared.tsx`) is the one line and dotted button; `Nudge` stays
for a screen that is otherwise bare. `TodoSection` takes actions as data
(`{ label, onClick, quiet }`) and draws them as links, so a row can do its
first action when tapped; the three-then-more rule is `src/todo-list.ts`,
tested on plain lists. `QualityRow` and its CSS are gone; `ModuleQuality`
is drawn straight into the Quality tab. The course's pencil calls the
existing `admin-rename-course`, which already allowed the app's admin and
a space's admins, so the server is unchanged.

The cost: a module's courses and quality are a tap further away, and an
amber dot on a tab is easier to miss than the box it replaces.

## Quiet tabs in every page (0.754)

The quiet tabs tried on the card screen in 0.752 worked, and the owner
asked for them everywhere tabs appear inside a page. Counts go after the
name, small and grey (5a), and a row too long for the width slides
sideways, fading at its right edge while there is more, with the current
tab scrolled into view (6a). Planned as 0.753; that number had gone out
already, so it is 0.754.

This replaces "Tabs in a page are one track (0.685)" as the look. Its
other half still holds: what changes what a page lists is `Tabs`, not
`Segmented`. `Tabs` lost its `quiet` prop: a page's tabs are always
`.at-tabsq` / `.at-tabq`, and icons are drawn only in the bar at the foot.
The `.at-tab2` rules were kept because the bar is built on them; they are
the one piece of the old look left in the stylesheet. The rule under the
row is an inset shadow rather than a border, because a scrolling box clips
what is laid over its border (the current tab's underline). The module and
course screens' "name over tabs" rules from 0.753 were pointed at the new
strip. The strip sets its own `scrollLeft` rather than calling
`scrollIntoView`, which would move the page too.

## The Advanced tab split into Content, In sentences / Blanks and More (0.755)

The Advanced tab on the teacher's card screen was four to six phone
screens long. The owner chose to split it (1a), to call the second tab
Content and the last More (3c, 9a), to give blanks and groups a tab of
their own (8a), and to name that tab after the heading under it: In
sentences on a word, Blanks on a sentence (12a). The name "Advanced"
disappears from the tabs; the box on Basic keeps its label, "Build an
advanced card".

| Card | Tabs, in order |
|---|---|
| Basic card | Basic, Exercises |
| Advanced word or phrase | Basic, Content, In sentences, More, Exercises |
| Sentence | Basic, Content, Blanks, Exercises |
| Conversation or text | Basic, Content, Exercises |

A sentence has no More tab and a scene neither new tab, because nothing
on them belongs there: no tab is ever shown empty while editing. Reading
and editing show the same tabs.

What moved, unchanged in what it draws: Content is `KindBlock` and the
card's editor; In sentences / Blanks is `BlanksBlock`; More is
`DescriptionBlock`, `MeaningsBlock` and `CapitalsBlock`, each under the
condition it had (`meanings`, `asksCapitals`). The list is `tabsFor` in
`card-editor.tsx`; a tab the card no longer has (the box unticked, the
kind changed) falls back to Basic. Panels stay mounted while their tab is
hidden, as before.

`byTab` cuts what a save sends into one piece per tab, and every field
is in exactly one piece: the groups, the exact name, the renames and
removals that travel with them, and what a sentence's blanks ask for and
agree with (`tenses`, `agrees`, `wish`, written on every form) are the
sentences piece; the clue, capital letters and the description (on the
first form) are More's on an advanced card and Basic's on a basic one.
`tests/card-tabs.test.mjs` changes each field and checks that exactly
one piece moves, the right one.

The brief for this asked for the dot on a tab to land on the right tab.
The card screen's tabs have had no dots since 0.526; `byTab` still keeps
the cut, so the dots could come back, but bringing them back is the
owner's call and was asked separately rather than built.

## A module's and a course's name in the bar (0.756)

The owner found the top of a module's screen clunky: "Deck" in the bar and
the name as a heading under it, a boxed pencil that dropped onto a row of
its own under a long name, and wide bands above the name and the tabs. On
a page of pictures they chose: the name in the bar, two lines at most and
cut short past them (4c, with that note); the kind in the line of facts
(1c); Rename behind the three dots (2a); "Made by" under the facts on
every tab (3a), smaller and fainter (7b); the card count only over the
list (5a). The course's screen was built the same way and takes the same
top (8a, 9a: both counts kept, since nothing else on it says them). A
card's screen has no name over its tabs, so it is left alone (10a). 6b, a
smaller heading, was overtaken by 4c.

`Screen` was not changed: a screen opts in with the class `named`, and
`.at-screen.cardform.named` lets the bar's title wrap and clamps it to two
lines, overriding the card screen's one-line ellipsis. The facts block is
`.at-namedhead` (`data-el="module-head"` / `"course-head"`) and stays the
first `.at-formblock`, so the 0.753 rules that close it up on the tabs
still apply. A course renamed by an administrator still uses the inline
box, now opened from the three dots; a non-administrator gets no `action`
at all, rather than an empty menu.

## "What it is" folded to one line (0.757)

The owner's answer 2a: everything from the "What it is" heading down to
the forms (the type of card, the kind of word, and the properties of the
whole word that `WordGrammar` asks, drawn inside `KindBlock`) folds into
one line of the chosen labels joined by " · ", with Change beside it to
open the controls in place and Done to fold them. A property left unset
is left out. The line takes the place of the heading: it is the block's
`.at-formnum`, in a `.at-formhead.at-descrow` with a small `Button`, the
same row a folded Description uses, so no new control was made.

It starts open on a new card (no `card.id`), because the kind is chosen
before the forms make sense, and folded on a saved one; whether it is
open is the block's own state and not part of the card, so it never
touches Save. Read, only the line is drawn. The two warnings that matter
before saving (the word from Basic dropped by choosing another type, a
table put aside) are drawn under the line whether it is open or folded;
the help that explains the controls shows only with them.

`kindLine` builds the line from the same labels the controls show:
`categoryLabel`, the grammar options' labels without their article, the
scene kinds' labels, `shapeLabel`. The smoke harness finds the block by
`data-el="card-kind"` and opens it after Edit where an older check reads
the controls, which is how they were always drawn before.

## Reading a card: plain facts, a forms table, empty parts named (0.759)

The owner's answers 4a, 5a, 6a, 7c and 11a: past Basic, a card being read
keeps the same tabs as when edited, written as plain facts; a word's forms
are a table, one row per written form, several accepted answers one per
line with the main one first and darker; empty parts are hidden and named
in one line at the foot of the tab with a button to edit; the Exercises
tab is not changed.

**The parity rule, kept.** `src/card-facts.ts` and
`docs/PROPOSAL-view-only-parity.md` explain why reading is the editor held
still: so reading can never show less than editing. Drawing the forms a
second way puts that at risk, so the table (`ReadForms`) is drawn from the
same draft the editor writes (`word.forms`, the table's `cells`), never
from a copy of the card, and `tests/card-read-parity.test.mjs` opens every
card in `tests/card-corpus.mjs` locked (plus the first word with a
description and a clue) and fails when any text written on it is missing
from its tabs: every accepted answer in both languages, transliterations,
number and gender, the description, the clue, the groups, the exact name,
a scene's lines. A card's note is not checked: this screen never drew it,
and the owner chose to keep it off (13a). The tabs stay without dots (14a).

How: each word editor (`WordEditor`, `NounEditor`, `TableEditor`,
`AttachedEditor`, and `VerbTable` for a verb) has a locked branch drawing
`ReadForms` inside a `FormsSection` keyed apart from the editing one, so
the editor's folds start fresh on Edit (without the key, forms that open
folded opened unfolded). Attached pronouns become rows under their form
(`pronounRows`). Recordings use the locked screen's `AudioPrompt`,
squared to their icons by CSS. A part left out draws an `Unfilled` marker
(`data-unfilled`); `TabPanel` reads the markers after every draw and, on
Content, In sentences / Blanks and More, draws "Not filled in: …" with
Basic's "Add them" button. Help text, unticked boxes, unchosen options,
"optional" and padlocks are hidden by one rule under
`fieldset.at-cardlock:disabled` scoped to those three panels; a line that
is a fact carries `data-fact` and stays. Edit mode was compared pixel for
pixel against 0.757 on an emulated iPhone 13 and is unchanged.


## Reading a card is one page (0.760)

The owner's fourteen answers on reading a card: one page, not five tabs
(1a), with the exercises behind a second tab (8b) — so reading has
exactly **Card** and **Exercises**; the word centred in a soft box of its
own, everything under it from the left (2b); headings small, a heading
with nothing under it not drawn (3a); a sentence with blanks shows its
name as the title and each blank as a chip, once (4a); a word with one
form has no forms table (5a); what is missing said once, in one quiet
line at the foot, and the no-harakat note a short amber line under the
box with no heading (6a); "waiting for review" one slim line (7a); the
grammar one grey line under the meaning, inside the box (9a); labels
green small capitals with a fine line above each part (10a); pictures in
the box above the word, tapping one enlarges it (11a); a button per
recording (12a), regular ones numbered and slow ones saying "Slow" with a
dashed edge (13a); an enlarged picture fills the screen on a dark ground,
with "2 of 3", a swipe to the next and a cross (14a).

Choices made for the owner: "Something else" (and a word whose kind is
not chosen) is not shown as a grey line on its own; the harakat sentence
is kept word for word; headings keep their words ("Forms", "Use in
sentences", "Blanks in this sentence", "Modules"); the box shows the
first form's recordings even when the table shows them too; a card in no
module keeps "Not in a module yet"; the number-system screen is not
touched; the card's note stays undrawn.

**How.** Reading is still the editor held still (see the 0.759 entry and
`tests/card-read-parity.test.mjs`, which passes unchanged). `readTabs`
gives the two tabs while `locked`; the Content, More and In sentences /
Blanks panels are told they are showing whenever Card is (their
`aria-label`s kept, since the reading CSS selects on them), in that
order. `BasicBlock` draws in two parts while read: `part="top"` (the
amber line, a basic card's own word where the box does not say it all,
its description) and `part="foot"` (Modules, the one "Not filled in"
line, Made by), the foot in its own locked fieldset after the panels.
Each `TabPanel` hands its missing names up (`onUnfilled`); `CardEditor`
joins them in page order without repeats, and **Add** opens editing on the
first tab with something missing. `heroSaysAll` (one accepted answer, one
meaning) decides when the box says everything: then `ReadForms` draws no
table and `FormsSection` no heading (`bare`, which still carries its
`Unfilled` markers), a basic card's Content block goes, and a sentence's
own first form is not drawn again; the grey line then also says what
that table row said (the answer's grammar, in full words, and a lexical
value). `KindBlock` draws nothing while read; its line is `HeroKind` in
the box. Chips reuse the sentence field's pill (`.at-blankpill`, named by
`blankLabel`) without its cross. `AudioPrompt`'s `compact` mode, used only
by a card being read, labels takes as above; the table's narrow column
still shows icons only. `PictureViewer` replaces the old one-picture
`FullImage`, portals over the app, holds Escape from the screen under it
(`useModalHold`, as a confirmation does), takes the focus to its cross and
gives it back. `ReviewLine` gained `slim`, used while the card is read.
Every new rule is under `.at-screen.cardform.reading`, so editing is
untouched; the forms table's cells now share a baseline.

**Trade-off.** The whole card is one scroll, so a long card is longer to
reach the bottom of than a tab was; Exercises stays one tap away. A
part's sub-labels are grey and small, which is quieter than before.

**To check by hand.** Swiping between pictures in the large view on a real
phone, and how the row of recording buttons wraps on a narrow one.
## A button's words are the button's, and opened screens own the focus (0.763)

The Split button on "More than one meaning" read dark grey on green at 1.8
to 1. Its list's rule for its own words, `.at-blanklist span`, reached the
`.at-btnlabel` span Button wraps every label in. Fixing that one list would
have left the trap for the next; instead `.at .at-btn > .at-btnlabel`
inherits colour and type from the button, and `tests/button-label.test.mjs`
fails if any rule that could land on a label outranks it. The screen itself
now has its own classes (`at-meaninglist`, `at-meaningword`,
`at-meaningacts`) rather than borrowing the blank list's.

The audit behind it (owner's answers 1a–7a, 9b) found Escape did nothing on
any `Screen`. The stack kept the element seen when a screen mounted, but a
screen draws once in place and again at the app's root, so that element
was gone at once and the first Escape dropped the screen as stale. The
stack now holds the screen's ref and reads it each time. While it was
there, the same change made a screen take the focus when it opens (unless
something inside already has it), shut the page (`.at-wrap`), the dock and
lower screens with `inert`, and give the focus back to what opened it.
Only those three are shut: the banner, the snackbar, confirmations and
sheets sit above a screen and must stay live, and the snackbar's Undo is
pressed with a screen open.

Undo on a split writes the card's original forms back over the narrowed
card and deletes the cards the split made. It is offered only when every
save reached the server; a split kept for later on the device has nothing
there to take back. Students' progress on the made cards goes with them,
which within the message's few seconds is nothing.

Pinch-zoom stays off (8b) and quiet outlines stay at 1.3 to 1 (10a): both
were offered and declined.


## The phone's back swipe is a guard entry in the history (0.766)

On Android a back swipe is the browser's Back, and the app had never added
to the history, so it closed the app from anywhere. The owner chose (on
the "Back swipe" page): another tab of the bar at the foot goes back to its
first tab (1a); Home closes the app (2a); a session asks "Leave this
session?" (3a); and a screen with changes not saved does what its own ✕
does (4a), so a stray swipe loses no more than a stray tap on the ✕.

The app still does not route by address. Instead anything that can be
backed out of registers a layer (`useBack` in shared.tsx, the stack in
`back-swipe.ts`) and, while there is at least one, one extra history entry
— the guard — is kept on top. A swipe spends it; `popstate` runs the top
layer's own Back and puts a guard back if anything is still up. With
nothing up the guard is taken down with `history.back()`, so the next swipe
on Home closes the app rather than doing nothing. A real router was the
alternative: it would give each screen an address, but every screen today
is state inside a component, and rewriting them all to be reachable by
address is far more than the swipe needs.

Registered in the shared pieces, so nearly everything has it without
asking: `Screen` (its onBack), `ConfirmModal` (Cancel), `PickSheet`,
`Popover`, the docked `Tabs`, plus the card editor's picture viewer and tag
sheet and the practice session. Order is by level (tab, session, anything
over the page), then by when a layer was first drawn — taken while
rendering, parent first, not in effects, which run child first. Settling
the guard waits 30 ms so one layer closing as another opens does not touch
the history. If the app changes the address in place while the guard is
current, the entry under it is given that address once the guard is spent.

Known limit: Chrome skips history entries a page added without the person
touching it since. The guard put back after a swipe is such an entry, but
it sits on the app's first entry, which Chrome cannot skip past, so it
holds; this wants checking on a real phone.

## A backup lists what it should hold, and what it could not read (0.767)

From the stability audit of 0.759 (findings 43–45, 47; the owner's 1a).
The file now carries the manifest's whole `plan` (every key, chunk by
chunk) and an `unread` list, at the end beside `digests`. `verifyBackup`
holds a file with a plan to every key in it, so it covers every kind
without a count per kind; `verifyDigests` recomputes each chunk's SHA-256
over the records it holds, in plan order, which is the string the server
digested (JSON round-trips it exactly). It is async, so the restore screen
runs it in an effect and shows its result a moment after the rest.

The manifest and `admin-backup-chunk` read each key on its own: an
unreadable one is listed as `unreadable` and the backup goes on. A planned
key that does not exist is `absent`, which is ordinary (a teacher with no
numbers has no `mysystems:` record) and is not a problem; it only stops
Verify from calling that key missing. Files from before keep the old
checks: there is nothing in them to check against.

`readJson` and `updateJson` treat an empty string as unreadable, not as
absent (0.601 #13). Nothing writes an empty record, so this only changes
what a damaged file does: a 500 the device retries, rather than an answer
missing a deck.



## Reading a card, after trying it (0.768)

From the owner's notes on the card "Once" and their answers 15–18. **15:**
the card's ⋮ menu acts on the whole card, so it moved from the word's box
to the top line, right of the status, with no outline (`MoreMenu bare`);
the gap and the status button's padding are a little tighter while read
so "Card" still fits beside "Ready for review" at 360px (at 320px the
title gives way, as the top line's rule has always been). **16:** a
form's other accepted answers and meanings are in the box, on the same
line as the first and lighter. So `heroSaysAll` no longer counts answers:
the box says all unless the answers differ in their grammar, which its
one grey line cannot say; a sentence keeps the old rule (`oneOfEach`),
since its box draws only the first answer. **17a:** "No harakat yet. Add
them", the language's own name for its marks, so Hebrew reads "No niqqud
yet". **18a:** read, the groups are one line, "Fills blanks for" and the
chips, the kind of card's and the teacher's own together, with no
sub-headings; "your groups" is still named in the foot when there are
none. Editing is byte-for-byte unchanged on the emulated phone.


## The back swipe is taken with a CloseWatcher where there is one (0.769)

On a real Android phone the owner found 0.766's guard entry had two faults,
both Chrome's back animation: the swipe slid in a picture of the entry
under the guard, so the page seemed to go back before a question such as
"Leave this session?" appeared; and that picture was taken when the guard
went up, so a tab gone back to showed its old look and then changed. A
same-document history entry gets this animation and there is no way to
turn it off for one page (a CSS opt-out is only a proposal).

CloseWatcher is the platform's own "close the top thing" request: on
Android the back swipe closes the newest watcher instead of going back in
the history, with no animation, and the app's answer is the first thing
seen. So while any layer is up there is one watcher; its close runs the
top layer's Back and a new watcher goes up if anything is still open.
Escape is also a close request, and every layer already answers Escape
itself, so a close within 300 ms of an Escape keydown is ignored rather
than closing a second layer. Watchers are only ever one at a time, so the
platform's grouping of watchers made without a tap (one swipe closing a
whole group) does not arise. Browsers without CloseWatcher (Safari,
Firefox) keep the history guard; on an iPhone home-screen app there is no
back swipe at all.

Checked on an emulated phone by wrapping CloseWatcher and asking the
newest one to close, which is what the platform does on a swipe; Chrome's
animation itself cannot be seen there, so that wants a real phone.

## A word can need no vowel marks, said beside its ID (0.770)

A card whose word had no harakat or niqqud said "No harakat yet. Add them"
for ever, even for a word that needs none (ماما). The owner chose a "Not
needed" link beside Add them (1a, 3a), saved at once, and nothing on the
card once it is said (2a); no Undo of its own (4: "is there really a
need?"), because writing marks in undoes it.

`marksNotNeeded` is a card field, not a form field, and it sits with
`fills` and `ref` outside the two versions: on a published card the
editor's save goes into the changes, and a teacher's note about the card
should not leave a version waiting to be published. It is written only
where a save says yes or no, so a screen that does not ask keeps it. The
editor sends it only while the word still has no marks, so marks written
in clear it on the next save. Not in `seenByStudents`, since students are
never shown it.

## The question on screen is settled by every way out (0.771)

From the stability audit of 0.759 (findings 1–6; 0.601 #1, #5, #6, #18;
the owner's 1a). `applyGrade` was split: `settle(requeue)` is the marking
half (report, grade, count, put a miss back), and Continue is `settle()`
then the next question. Leave, time-up, `visibilitychange` to hidden and
`pagehide` all call `settle`, and so does a re-deal when the question at
the current index has changed. `settledAt` and `continuedAt` hold the
question and its index, not the question alone, because a miss is put
back as the same object and must be markable again further on.

Hidden settles at once and writes at once, since a phone often never
brings the page back; brought back, the app moves to the next question.
The override and "too easy" are lost for that one answer: keeping them
would mean marking on return, which a page killed in the background never
reaches. A re-deal that leaves the current question in place no longer
clears the screen at all.

"Too easy" now spares the answer only when the lift wrote something; the
fuller fix the 0.601 audit suggested (lifting the level the card is
actually on) is left, since saying so honestly and counting the answer
already stops the loss.


## A tab sliding in is placed by where its content starts (0.773)

The tab coming in beside the current one is laid over the page
(position: absolute) at the place it will take. Its first box's top margin
falls through the panel's edge in flow but stays inside it once laid over
the page, so a card's Card tab came in 12px lower than where it landed and
jumped up as the swipe finished (the owner, on a phone). The panel is now
placed by where its first box starts in both states, rather than by its own
edge, which leaves every other tab where it was: each swipe was recorded
frame by frame on an emulated phone, and no text moved at the handover.

## The nightly copy is the data folder, locked, sent with S3's own signing (0.774)

From the stability audit of 0.759 (finding 42; the owner's 2a, 15a).
`server/nightly.js` copies every file under the data folder rather than
building one of the app's backup files: it needs no knowledge of what is
stored, so nothing new can fall out of it the way feedback and logos fell
out of the backup file, and it is put back by unpacking into an empty
volume. The copies kept behind documents (`.prev`) and half-done writes
(`.tmp`) are left out.

Gzip, then AES-256-GCM with a key from scrypt of `BACKUP_PASSPHRASE` and a
salt per file; the GCM tag is checked over the whole file before anything
is unpacked, and the last line counts the files, so neither a wrong
passphrase nor a copy cut short can half-restore. Signature Version 4 is
written out here, against two of AWS's published examples in
`tests/nightly.test.mjs`, because the server takes no dependencies.

Once a night at 03:10 UTC, and ten minutes after a start when the last
good copy is more than 25 hours old, so a deploy over the hour does not
cost a night. The status is a file in the data folder,
`nightly-status.json`, read by `admin-nightly-status` for Super admin.
Thirty nights kept by deleting the night thirty days back (and the six
before it, for missed nights), which needs no listing.

The copy is built in the container's temporary folder, not on the volume,
and read whole into memory only by the restore script. A site past a few
gigabytes would want the restore to stream; it is not near that.


## "Not needed" saves only its own field (0.776)

0.770's Not needed set the mark in the editor's draft and then ran the
editor's whole Save, which waits on `canSave` and `changed`. A card that
Edit would not save as it stands — most often one with no name, which
imports and older cards have, since `needsName` holds Save back — failed
every time with "Couldn't save that just now". Reproduced in the built app
on an emulated phone against the real server (a nameless card, Ready for
review): the old build showed the snack, this one saves. Not needed now
goes through `onMarksNotNeeded` on the card screen, a save naming only
`marksNotNeeded` (`touched`), so the server lays it over the card as it
stands; on a published card that writes the card and any changes beside
it, and adds no changes of its own (checked against the server).


## A card's Card tab, while read, is one panel (0.777)

Read, a card's Card tab was five siblings: the overview panel, then the
Content, More and Blanks panels shown beside it, and the read foot
(modules, what is not filled in, who made it), which was only drawn while
Card was the current tab. A swipe to a tab carries in the one panel the
tab is named for, so swiping back to Card brought the hero alone and the
rest appeared once it had landed (the owner, on a phone). Read, those four
are now drawn inside the overview panel, after the hero; editing, each is
its own tab beside the others, as before. The text of four cards read was
recorded before and after and is at the same place to the pixel.

Moving them between the two places remounts them when Edit is pressed or
the card goes back to being read, which loses nothing: what is typed lives
in the editor's draft, not in the blocks. A tap on a read card's foot used
to reach no "this card is read" handler; it still does not (the foot stops
it reaching the panel's).

Word sets in Material fetched its list only when it became the current
tab; it is now also fetched once from Cards, the tab beside it, so a swipe
brings it in with its list.

## One door out, and nothing set aside (0.779)

From the stability audit of 0.759 (findings 19–23, 25, 29 in part) and the
owner's answers 10 ("the space should be per account, not per device")
and 14c (warn, then discard). This reverses 0.580's "log out sets the
practice aside, per person": a set-aside copy per student is what filled
a shared tablet, and a full tablet is what then handed one student's
practice to the next.

`sendBeforeSignOut` waits for a trip already in flight (it used to find
`syncing` set and send nothing), then makes its own, bounded at twenty
seconds. `clearDevice` moves `generation` on, forgets the account and
then empties the document, the sync key, what is owed, and
`materialVersion`. Sign out, the forced sign-out after `whoami`, leaving
a space and closing the account all go through these two; closing the
account skips the send, since the server has just deleted that practice
and the sync door would write it back.

A trip whose answer arrives under another `generation` returns before
adopting or saving the key. A tab that believes someone is signed in
refuses to write when the device now says someone else is (or nobody),
and reloads; the tab that signed out ignores other tabs' writes until
someone signs in, and empties the device again if a late one lands while
nobody is signed in. Chromium hands one tab another's localStorage writes
a moment late, so a stale tab could still write once after the clear;
this is what put the second guard in.

Old set-aside copies are still read: at any launch with their person
signed in, merged, and deleted once written. No new ones are made.

Outbox items carry `who`, the handle signed in when they were kept, and
`drainOutbox` and `waiting` see only the signed-in person's (and items
from before, which have none).

## Teachers get a sign-in link too (0.783)

**30 November 2026** · `keyOnly` and `keyOnlyJudge` in `server/api/courses.js`

0.638 kept links to students, so that an account with authority never had
its credential in the shape most easily forwarded. The owner has now
given teachers links as well (1a–6a). Only running a space or being the
App admin makes someone key only.

**The cost, accepted.** A forwarded teacher link gives whoever has it that
teacher's power: their courses' material, and what they see of their
students. A new key still ends the link at once.

**One rule, nothing new.** Everything else follows from taking teaching
out of `keyOnly`: an admin sees a teacher's link by the students' rule
(3a), a teacher sees their own on their account page (4a), and a student
made a teacher keeps the same link (5a). Someone who teaches and runs a
space is key only (2a).

**Made a space admin, the link ends then (6a)**, not at their next
sign-in: `admin-org-admins` drops it as it adds them. Until 0.783 the
link was refused and dropped only when next used, which did the same job
for teachers because a refused link was the only kind left.


## A course in Admin is laid out as in Teaching (0.785)

Admin's course screen was one long form (name and language, both codes,
the roster, Delete at the foot); Teaching's was the name in the bar, a
summary line, and Modules / People / Exercises. The owner chose the same
three tabs (1a), Modules to look at rather than change (2a), Rename /
Change language / Delete in the three dots (3a), both codes at the top of
People (4a), and a person opening to their sign-in link and New sign-in
key (5a).

- `CourseSettings` keeps its name and its callers; it now draws Teaching's
  head (`course-head`, `at-namedhead`) and `Tabs`. The Modules tab reads
  `pathUnits` over the overview's `decks`, with plain `Tile`s and no
  `onOpen`: an administrator who teaches the course changes it in Teaching.
- The confirm for a new key is `newKeyAsk`, shared with `PersonActions`, so
  the two places ask the same question. `RosterRow` takes `open` so a row
  whose person just had a key made opens by itself, as People's tile does.
- Exercises is `PracticeSection` over the course's **published** cards,
  fetched with `deck-cards` (one request per module) when the tab is first
  opened, because the overview carries no cards. Teaching passes the
  teacher's cards, drafts included, so the "would leave N cards with no
  question" count can differ by the drafts. The server already allowed an
  administrator to save it (`iManage`).

## Add cards (0.786)

**30 November 2026** · `src/add-cards.ts`, `AddCardsScreen` in `src/spaces.tsx`, `QuickRecord` in `src/card-editor.tsx`

*The list, its check screen and its paste were replaced in 0.959: see
"Filling in cards one after another". The text tab is as described.*

The first of four releases that get a new teacher going (the plan called
them 0.785–0.788; 0.785 had already shipped, so they are 0.786–0.789).
The owner chose a list of cards written at once, not one centred on
translation (5a): each card may have a meaning, a description, a picture,
a recording and, as a fifth, a transliteration (15a); all of a card's
things on one screen (9a); one check screen, then published (10a); the
card named for the teacher rather than asked (14a); the recording made in
the card's row (16a) — until 0.908, see "One recording screen".

- **A row becomes a basic word card**, in the shape the editor saves one
  (`rowToCard`), so it opens in the editor like any other. It goes up
  through `sendOrKeep` one at a time, always with a status: a ready row
  `{ status: "draft", publish: true }`, any other `{ status: "draft" }`. A
  new card sent with no status is stored as published.
- **Named automatically (14a) means not asked, and `name` stays empty.**
  The plan had `name` set to the meaning or the word. In the code a name
  is what the teacher says a card is: it takes the meaning's line on the
  card's tile and gets a row in "What it is", and the editor leaves it
  empty on every card but a verb. So a card from here is named by its
  words, as one from the editor is; `rowName` names it only where a name
  is wanted on this screen.
- **The deck is made at the last moment**, when Publish is pressed, so a
  list left unsent leaves no empty deck. A save stopped part way keeps the
  deck it made (`addedDeck`), and trying again goes on into it.
- **Kept on the device while written**, one list per space and target
  (`keptKey`), with the handle inside as `MATERIAL_KEY` does. Offline,
  Publish says so and sends nothing; a connection lost half way keeps the
  cards already handed to the outbox, which sends them later, and says so.
- **`QuickRecord`** is `RecordingScreen`'s begin, end and store for one
  normal-speed take, in the same file so the private helpers are shared,
  not copied. One row records at a time; closing the row or the screen
  stops it and lets go of the microphone.
- **A full screen draws twice** (in place, then at the app's root), so the
  box to focus is held for a moment and whichever drawing of it comes last
  takes the focus. And a focused box is scrolled clear of the pinned foot
  and of an iPhone's keyboard: measured on an emulated phone, every other
  new card's box was behind the Check button with the keyboard up.

**The editor's rule, changed with it (the planner's decision 1):**
`canSaveWord` accepts a non-blank description on a one-form word, where
before it wanted English, a picture or a recording. A description is
asked (`descriptionAsked`) on exactly such a card, so it is something to
practise. The asterisk on English goes when a description is written.

**Not built, on purpose:** sample decks, a QR code, a product tour, or a
way for a teacher to start without an admin.

## Try it as a student (0.787)

**30 November 2026** · `tryAsStudent` in `src/ArabicTrainer.tsx`, `src/try-as-student.ts`

The owner chose "Try it as a student" on any deck or course (6a), with a
slim strip that stays for the whole session while everything under it is
what a student gets, the end screen included (13a).

- **A trial that walks.** It is the one-exercise trial's machinery — the
  `session.trial` guards that save, lift and report nothing all still
  apply — with `walk: true`, which `applyGrade` reads to go on to the
  next question instead of ending. The score is kept for the end screen
  (`scoreAnswer`) without `settle()`. A trial without `walk` behaves as
  before.
- **The same builder as a learner's own session**, `buildManualSession`
  in "regular" mode over the borrowed cards, cut to eight questions.
- **Only what reaches students** (`trialCards`): published cards, and a
  path unit's only where it is open in the course. Nothing else of the
  teacher's library is borrowed, so a question can only lean on what a
  student would have.
- **The course's switches apply.** Borrowed cards belong to no course and
  would be asked everything; the trial lays the course's practice over
  them in the practice index (`previewPractice`), set at once for the
  build and kept for the session, cleared by `endTrial`.
- **A bug found and fixed on the way:** Teaching passed the personal sets
  to a one-exercise trial as `decks`, and the trial read `modules`, so
  `previewModules` was always empty. They are passed as `modules` now.
- **And a guard widened:** the re-check that drops unaskable questions
  when the connection or the device's recordings change looked for a
  session's cards among the device's own, where a trial's borrowed cards
  are not; it would have ended any trial at that moment. A trial's cards
  are looked for where its questions are asked from (`asking`).
- **The way back** carries the deck, the course or the unit's course in
  `resume`, so Teaching reopens where the teacher pressed the button.

## Invite your class (0.788)

**30 November 2026** · `InviteClass` in `src/spaces.tsx`, `courseInviteLink` in `src/sign-in-link.ts`, `followInvite` in `src/ArabicTrainer.tsx`

The owner chose a link and a Share button, no QR code (7b), and names on
the invite screen as students join, names only (8a).

- **The link is the course's student code in `?join=`** on the space's
  address. No server change: `codeTarget` already takes a course's
  student code, and a signed-out visitor's onboarding already carried
  `join` through to the new account.
- **Share** is `navigator.share` where it exists (its first use in the
  app); a closed share sheet (`AbortError`) is left alone, and any other
  failure, or no share at all, copies instead.
- **Names while open:** a second `useLiveRefresh`, every eight seconds,
  mounted only with the screen; it pauses when the page is hidden or
  offline as the main one does.
- **Signed in, in the same space:** until now the address lost `join` and
  nothing was joined. It now goes through `joinWithCode`, the Join a
  course sheet's door, and says "Joined …" only when the course is new to
  the account. Errors (not a course code) stay quiet.
- **A teacher's own link** is checked against `my-courses`, which gives a
  teacher their courses' codes: a match joins nothing and says so, since
  the server would otherwise enrol the teacher as a student of their own
  course.
- **`onInvited`** is called when the link or code is shared or copied;
  0.789's first steps use it.

## First steps on Home (0.789)

**30 November 2026** · `src/first-steps.ts`, `FirstStepsBlock` in `src/spaces.tsx`, state in `ArabicTrainer`

The owner chose a short list of first steps on Home with the first
already done (4a); "Invite your class" ticked by sharing or copying the
link (11a); a small Hide, and a way to show it again (12a); nothing said
about the sign-in key or link (3d).

- **Kept on the device**, one value per account and space with the handle
  inside (`MATERIAL_KEY`'s pattern), and in memory too, so a device that
  refuses storage still ticks for the visit. Not in the synced settings,
  which are merged whole, last writer wins. Cleared on sign-out with the
  teaching flags, as are Add cards' kept lists, which until now outlived
  a sign-out.
- **Held in `ArabicTrainer`**, above Teaching and the You menu, which both
  act on it; Teaching reports whether there is a course and whether the
  list is on screen, and the You menu offers "Show first steps" from that.
  Tried is set where a walking trial's answer is graded; invited by the
  invite screen's `onInvited`.
- **"Reaches students" is the trial's rule** (`trialCards`), not a second
  one, so row 2 is ticked by exactly what row 3 can ask.
- **When it shows** (`shows`): a course; then not if hidden, not after the
  day it was finished, and not if any course already has a student —
  unless the list was seen on this device before, so a student joining
  half way through does not take it away from the teacher using it.
  "Show first steps" shows it whatever.
- **Outside To do**, which the smoke walk holds to no box and no green
  button. To do leaves out its "no modules" and "no cards" rows for the
  course while the list shows, inside the same `useMemo`, so Home's count
  in the bar counts what is shown.
- **Done is one line at once**: the fourth tick usually happens on the
  invite screen, so coming back to Home finds "Your class is set up."
  rather than "4 of 4".

## First steps: a class is three students, the teacher not counted (0.790)

0.789 kept the list from any teacher one of whose courses had a student.
The owner found that hid it where it was wanted: a teacher on their own
course's student list, and an admin's test student. They chose (1a) not
to count the course's teachers, any of them, and to call it a class only
at three students.
`hasClass` and `CLASS_SIZE` in `src/first-steps.ts`. The cost: a teacher
of one or two people sees the list on a new device until they hide it.

## First steps keep their words; the action word is the link (0.791)

**1 December 2026** · `FirstStepsBlock` in `src/spaces.tsx`

Worked out with the owner on a decision page, in twelve answers. The
words never change (step 1 "Join a course" in place of the course's name,
2 none of these; step 2 "Create your first cards", 6a, with no "Look at
what's in your course" variant; step 3 "Practise as a student", 11a, with
"A trial run, as if you were one of your students." under it, 12a, after
9a's note that the line should say it is pretend rather than that
nothing is recorded). The action word is underlined and the whole open
row is the target (5c), with no arrow (4a). A done step is plain text,
struck through, not a button (3b). The button on decks and courses and
the trial's strip say "Practise as a student" too (10a), so the step and
the button are visibly the same thing.

`filledAtFirst` is still kept but no longer changes a word. The verb is
"practise", the spelling the app uses for the verb throughout.

## First steps take To do's place while they show (0.792)

**1 December 2026** · the `top` of Teaching's Home in `src/spaces.tsx`

The owner asked for To do to go while the list is on screen, and for the
count line to be a heading like the rest of Home's. `TodoSection` is not
drawn while `stepsMode` is "list", and `todoCount` is 0 then, so Home's
badge in the bar does not count rows nobody can see. The "Your class is
set up." line leaves To do in place. Cost: To do's other rows (missing
recordings, cards waiting for review) are neither shown nor counted
until the steps are hidden or done.

## First steps: a label, one voice, and back to Home (0.793)

**1 December 2026** · decision page, answers 13 and 14, and the owner in conversation

- The count line takes `.at-eyebrow`, the app's small-capitals label
  (13b): at the section-heading size it clashed with "Welcome, …".
- "My courses" became "Your courses" (14b) in `CoursesPage`, which both
  Learning's and Teaching's Home draw, so the app speaks to the person
  throughout. Nothing else on screen says "my": My space was removed in
  0.719, and its name survives only in code that is never shown.
- A step opens its screen over Home, so the phone's back returns there.
  Only Invite your class did not: it opened the course with the invite
  screen on top. It now opens `InviteClass` over Home itself, drawn by
  TeachSpace's frame while no course is open.
- The trial's strip says "Exit" for its way out, where it said "Stop".

## A scene's English is a tap on its line, harakat with it (0.794)

The read-through that introduces a scene showed every line's English, in
every course but "No translation". The owner chose to put it behind a tap
in every course (1a), with no button: a line under the heading says so
(2, 5a), and a tap opens that line only (4a). A text's sentence follows the
same rule, its pronunciation behind the same tap (3a, 6b), and "Read the
whole conversation" lost its "Show the meaning" button the same way (7a).

In Arabic the words of a scene were already tap targets, each putting its
own harakat back. Two taps on one bubble would clash, so the owner chose
one: a tap anywhere on a line, a word included, opens its English and
lends every word of it (8a). Lending harakat made a self-marked answer a
near miss; on a self-read scene it no longer does, since opening the line
is now the one way to get either and opening the English never counted.

## A scene's line opens in two taps, sound before meaning (0.797)

The owner chose to put how a line sounds before what it means (9a): the
first tap shows the pronunciation and lends the harakat, the second adds
the English, the third shuts the line, and a step the line has nothing for
is skipped. So the help comes smallest first, and "Read the whole
conversation" no longer needs its pronunciation button. The cost is a
second tap for whoever wanted the English at once.

A line's recording moved out of the bubble to a compact button beside it
(10a), towards the middle of the page. Two things in one bubble each
wanting a tap is the clash 0.794 had with the harakat; keeping the
recording outside means playing it can never open the line.

## The "not …" note keeps quiet about an answer sharing a word (0.805)

`clueFor` (`src/meanings.ts`) names the other cards' answers under a
prompt that several cards share. A learner asked "My birthday" for
عيد ميلادي read "not يوم ميلادي" and had half the answer. The owner chose
(over never naming, accepting either answer, or leaving it to a teacher's
clue) to leave out only the answers that share a word with any accepted
answer of the form asked, compared without marks or capitals. When none is
left to name, the line is "More than one answer for this" alone; "word"
became "answer" throughout, at the owner's request. Only for answers in
the language: English meanings share "the" and "to" too often to mean
anything. The sibling's answer typed is still asked again unmarked.

Two other changes from the same round, each explained where it lives:
Learn more is left out under every drill asked of a whole tense
(`verbDrill === "row"`: vpattern, vread, vrow), and the form's name under
the answer (`answer-form-tag`) is left out on "who is it?", whose chips
already mark every right person.

## Word sets have their own way into a module (0.808)

`wordSetsSheet` in `src/spaces.tsx`. Add existing cards listed every word
set above the teacher's cards, so the cards started a screen or more down,
further with each set to come (months, days of the week), under a name
that did not say sets were there. The owner chose (1a) a row of their own
in the green +'s panel, "Add word sets", over one line in the picker that
opened the list; and (2a) an `AddSheet` saved as each row is tapped, over a
second ticked screen with Done. Saved-as-tapped is what joins a set and a
module from the other side already (the Numbers and Pronouns screens), and
what a module's courses use; ticks held until Done stay for the places
where many cards change in one go. Cost, accepted: no cancelling several
sets at once. One save runs at a time, because each sends the whole of
what the module holds. `AddSheet` rows gained `disabled`, for Pronouns
while none is written. The row is left out for a language with no sets.

## 0.809 — "Card ID", not "a name for this exact card"

The owner saw two names on one card: "Card name" on Basic and "A name for
this exact card" on In sentences. They do different jobs (one lists and
searches the card, the other is typed in braces by a sentence), so both
stay; only the second stopped being called a name. The owner chose "Card
ID" over "Sentence code", "Shortcut" and "Sentence tag", knowing 0.740 had
moved away from it as technical. Making it from the card name, moving it
to Basic, or letting sentences use the card name itself were turned down:
each costs more than the wording did. The help line now shows the ID in
braces, which is the plainest way to say what it is for.

## The Quality tab says what each card is missing (0.812)

The owner settled ten decisions in December 2026 for making the Quality
tab something to act on, to ship in three releases; this is the first
(their 4, 5, 6, 8 and 9), and changes what is shown, not the score.

- **Rows, not pills (6).** `QRow` in `spaces.tsx`: a full-width button
  with the card's words on one line, what it lacks under them and a
  chevron; `action` beside it and `children` under it are siblings of the
  button, for the buttons the next stage adds. No list component fitted
  (`OpenRow` is a tile), so it is local. The "+2" that lived only in a
  pill's `title` is now written out.
- **What a card lacks (4, 5)** comes from new facts on `Quality`, still
  pure: `repeats` (each repeated card with the first one it repeats) and
  `long` (each long sentence's most words, across its answers, and the
  limit). A word's row is read off `words`, needs as the data says.
- **Top three, then "more" (8); untaught words said once (9).**
  `fixesShown` in `module-quality.ts`: the top three, then any of
  `unknown`, `both`, `starved-unknown` not among them, then the rest. The
  `.at-qwarn` box is gone. `reach` still counts the top three only.
- **Nothing lost when the box went.** Every sentence in `untaught` is
  claimed by exactly one of those three suggestions; `Fix.untaught` says
  which entries, by place, so a conversation's two lines under two
  suggestions are not mixed (tested). One case would have lost some: a
  suggestion is only made when worth more than 0.05 points, and one
  untaught sentence among more than about 200 is worth less. Those three
  are now made whenever they are worth anything. The score is unchanged.
- **The plan's "Add sentences" case did not arise.** In a module with
  words and no sentences every word is short, so the words suggestion is
  already "Use N words in more sentences" and lists them all (tested).
  The "Add sentences" branch it named, reachable only when a verb's own
  examples meet every form, now lists the words too.
- **"nobody teaches" became "the course doesn't teach"**, because the next
  stage offers the teacher's own card for such a word, which would make
  "nobody" untrue.

Assumptions the owner did not settle, listed for them to overrule: a "No"
to a spotted word will not be stored; ready-made sentences are sentence
cards only; neither an existing card nor a ready-made sentence says which
module it is in; at most three ready-made sentences per word, then "Show
N more"; three stages, three releases.

## The Quality tab uses what the teacher already has (0.813)

The second of the three releases for the owner's December decisions (1,
2, 3 and 10). Still nothing changes without a tap, and the score is
unchanged.

- **The teacher's own cards, read only for the open module.** `own` on
  QualityOptions: the teacher's cards in the module's language and not in
  it, passed by `qualityOf` only with `pending`. From it, `have` on each
  untaught sentence (the cards that teach each untaught word) and `ready`
  on Quality (each short word's sentence cards that would count).
- **One rule for "this card teaches that word".** `wordIndex` is the
  card-filing half of `unknownFinder`, which now uses it; `have` asks the
  same index which cards, so a word the tab calls untaught and the card it
  offers for it cannot disagree. `unknownFinder` answers as before.
- **Ready sentences** are sentence cards only (assumption B), with no
  blank in any asked version, practised, not a word; ordered by a form the
  word still lacks, then no untaught word, then fewest words. A token index
  over them (by the language's keys) keeps a 2,000-card collection to about
  0.1–0.2 s on the test machine; without it, 0.7 s. The screen shows three,
  then "Show N more" (assumption D). Neither they nor an existing card say
  which module they are in (decision 1, assumption C).
- **Add under a word also links the sentence to that word.** Decided
  while building: the plan's Add was "into the module and nothing else",
  but a sentence counts for a word only through a link the teacher
  confirmed, so added alone it would change nothing on the tab and the
  teacher would see no effect. Choosing the sentence under the word is
  that confirmation. Add to module for a word card does put it in the
  module and nothing else. Both go through `saveNamed`, which names only
  what changed (`decks`, and `uses` for the sentence), so a published card
  with changes waiting does not publish them (smoke-checked).
- **Write a sentence** opens the editor as a sentence (`making:
  "sentence"`) with `draft.uses`, the smallest seed the editor lacked:
  `useWordDraft` starts its links from it, `initialForms` keeps it off the
  first form, and "Words with their own card" now shows a linked word on a
  sentence with nothing typed yet, so the link can be seen and removed.
  Make a card is the In context tab's `onAddWord` plus the module.
- **Buttons are beside the row, never inside it**: `QRow` takes `action`
  as a sibling of its button, and wraps it under the row on a narrow
  phone. Every button is off while a save is under way.

## Spotted words are confirmed on the Quality tab (0.814)

The last of the three releases for the owner's December decisions (7).
`spotted` on Quality, worked out in the loop that already counted the
"Confirm" suggestion, so the rows and the title cannot disagree: one per
sentence and word, with the line of a conversation where it is one. Yes is
`linkWord` in TeachSpace, the In context tab's handler lifted out
unchanged and called from both places, so the link and its message are
the same. No is component state (`refused`), stored nowhere and not
counted out of the title or the points (assumption A): storing it would
need new saved data and the In context tab to honour it. The found word
is not bolded inside the sentence: `findWordSpan` gives a span in words,
not letters, and mapping it back through a right-to-left sentence was more
than the plan allowed for.

## A verb with a blank lead is named on the Quality tab (0.815)

The owner's screenshot showed "Practises ?" six times. `cardWords` reads a
card's lead form, and a verb saved with its past "he" blank has an empty
one. `wordOf` in cards.ts is the app's answer to that, the first form
written; ModuleQuality's rows now draw a card through it, so a verb is
named by that form and its meaning (its name). `cardWords` itself is
unchanged, because its other screens were not part of the report. The
owner also settled 1a: Add under a word links the sentence to it (0.813).

## Following a Quality suggestion never lowers the score (0.816)

The owner added a card offered under "… words the course doesn't teach"
and the score fell. Reproduced on the built app: 25 → 26 in Arabic and
27 → 24 in Vietnamese. The card became a word of the module, and "words
in sentences" (55 points, the mean of each word card's share) counted it
at nothing, because its link to the sentence was only spotted, never
confirmed; it also brought a recording and a picture to make. The owner
chose (decision page, "Why adding a card lowered the score"):

- 1a: Add links the sentence it was offered under to the card
  (`addPlan` in TeachSpace, `withUse` shared with `linkWord`). A line of a
  conversation is linked on the line, so `Quality.untaught` entries carry
  `line` for one. Only that sentence: others that use the word may mean
  something else by it, and stay under Confirm. Measured after: 25 → 31,
  27 → 29.
- 2: check that every suggestion raises the score, without numbers on the
  buttons. `ModuleQuality` takes `rises`, which scores the module again
  with the change made (`qualityOf` with `swap`, not pending: about 8 ms
  for 60 cards against a 2,000-card pool), cached per score. An Add that
  would not raise it is left out; under an untaught word the card is still
  named, without the button, so the word does not vanish from a sentence
  whose text names it. Ready-made sentences are checked as they come to be
  shown, so a long list costs only what it shows. "Raise" is the rounded
  score going up; a tie is left out. The score's rules are unchanged:
  a module whose words have plenty of sentences can still be pulled down
  by one more word with one sentence, which is exactly what is now not
  offered as an Add.
- 3a: a row for a card with no word written shows its meaning with "No
  word written", or "A card with no word written". The owner's
  screenshots of empty rows did not arrive; the cause found was 0.815's.

## A card whose Add would not help is left out (0.817)

The owner asked what the point was of naming a card, with no button, whose
Add would not raise the score (0.816), and chose 1a: leave it out, and its
word from the suggestion's line too. ModuleQuality drops such a word's row
under its sentence; `textOf` writes the line again with `untaughtText`
(module-quality.ts, which writes it in the first place) from the words
still offered in some sentence the suggestion claims: Make a card where
the teacher has no card, or a card whose Add rises. With none left the
line says to reword the sentences or write more with the module's words.
The sentence row itself stays, since the sentence still has a word the
course doesn't teach, and the suggestion's count and points are the
score's, unchanged.

## The Quality tab names the form it found (0.818)

Two of the owner's screenshots: sentences offered under بحب that never
held بحب, and "Practises بحب?" on six sentences beginning انت. Reproduced
in the built app with a card بحب whose second form is إنتَ: both are the
app matching that form, and naming the card by its own word. The owner
chose 1a (the heading over the teacher's ready sentences names the form)
and 2b ("Practises إنتَ?", the form alone, not "a form of بحب").
`Quality.readyForm` carries, per word and sentence, the form each ready
sentence holds (the one the word lacks first); `spotted` already carried
`form`. A form is named when it is not the card's own word (`wordOf`,
trimmed), so the usual case still reads "it" and "Practises كتاب?". The
app cannot tell that إنتَ is not really a form of بحب; naming what it
matched is what lets the teacher see it.

## The score after a review against the research, and sentences that wait for their words (0.820)

The owner asked for the score to be held up against studies of language
learning (the review page, December 2026) and answered: a word wants
three sentences for full marks (1b); untaught words are a part of their
own, 10 points (2a); pictures are asked of nouns, with "No picture fits"
to excuse one, and count on any word that has one (3a); a unit earns 5
for bringing back an earlier unit's words, units only, never decks (4a,
with the owner's note), read in the course the unit's page was opened
from (5a). Words in sentences went from 55 to 45 and sentences well made
from 10 to 5 to pay for the two new parts. A check that does not apply
still shares its points among the rest, so a deck, which is never asked
about earlier words, is scored out of the same 100.

**Why untaught words got their own part.** Readers need about 95 to 98
words in 100 known to follow a text (Laufer; Hu and Nation; Schmitt,
Jiang and Grabe). Sharing 10 points with linking and blanks, a module
whose every sentence had an unknown word lost at most a few points. A
sentence with untaught words and another flaw is still offered as one
suggestion, now worth both parts.

**Why "most" sentences for earlier words means half.** Meeting a word
again after a gap is what keeps it (spacing research); review already
brings words back, so the score only asks that half of a unit's
sentences hold at least one earlier word. Small words (`isFunctionWord`)
bring nothing back. Not asked of a deck: a deck has no order, so
"earlier" means nothing there.

**Two leaks closed.** A card never practised (`drill: false`) taught a
word for the score though no student is ever asked it; it no longer
does (`wordIndex`). A verb's own examples were never read for untaught
words; they are now, for that part only, and an Add under one links
nothing (`example` on the untaught entry).

**Sentences wait for their words.** The owner reported a module scoring
82 that kept showing words they did not know. The score asks whether a
word is taught somewhere in the course; practice never asked whether
this learner had learnt it. New sentences came in shuffled with new
words, so a sentence could be met before its words, and only a text's
sentences waited, and only for eight in ten. Decided (6a, 7a, 8a):

- A conversation's lines and every phrase or sentence card wait in
  `quietUnits`, by the rule a text's sentences already used
  (`sentenceWaits`), and a conversation waits whole while any line does,
  since it is shown whole at its first meeting.
- Every carded word, not eight in ten (`SENTENCE_SHARE` = 1), for texts
  too: in a short sentence eight in ten let one unknown word through in
  five.
- The example sentences a word is shown in (the gap exercise, "where it
  turned up") are only those whose other words are known
  (`knownContexts`, applied in `installIndexes` and the trainer after
  every count is in); the word being learnt is not waited on.

What does not hold a sentence back: a word with no card on the device,
and a word whose card is never asked on its own, since neither can be
learnt first. Nor does anything hold back a card the learner marked
"Practise this first": the mark promises it in the next session. And a
teacher trying their own material out sees every example, as they see
every blank filled, since nothing there is this device's progress. A word in a unit not reached yet does hold it, until the
unit opens. Cost: a module's sentences start a few days later than
before. Tests: `tests/text-sentences.test.mjs` (they fail on 0.819) and
`tests/module-quality.test.mjs`.

## An answer the learner gives about themselves is one tap (0.822)

"I get it" / "I don't get it" under a verb's table, and "Yes, all of it" /
"Not all of it" under a conversation, are the learner's own word: nothing
is marked. They used to go through Check, a verdict ("Correct!") and
Continue like any other question. The owner chose one tap that moves
straight on (1a), with "I don't get it" saying for a moment that the table
comes back (2a), and the same for the conversation (3a).

Built by not changing the answer's path: the tap sets the answer and a
flag, and a layout effect runs `submit` and then `applyGrade` before the
screen paints, so scheduling, the session score and the requeue are what
they were and no verdict is ever drawn. The Check button is gone for
`answerMode: "self"`, and the correct/wrong sound with it (the tick of
moving on is left). The cost: a mis-tap cannot be taken back.

The buttons moved to the pinned foot in 0.824, as the owner asked, so
they sit where Continue does; and a tap now shows for 450ms
(`SELF_BEAT_MS`: the tapped one filled with a tick, the other faded)
before the question moves on, since the move itself was too sudden to
read as the tap having landed. "I don't know" is not offered beside them:
three answers in a bar meant for two, and "Not all of it" is the same.

## Untaught words are scored, not held back; another module's words are looked up (0.823)

The owner's aim is that a learner never meets a word nobody taught them. Since
0.820 every sentence waited for every word in it that had a card, which left
two leaks: a word with no card anywhere was not counted, and the score made
fixing it a loss, since a newly added word needs three sentences for its
points.

The owner chose not to hold back a sentence for a word no card teaches (1),
but to weigh it heavily in the score: 25 points, the first sentence costing
10 however large the module (6a, after a check against the coverage
research: 95–98 known words in 100 to follow a text). The other 15 go in
proportion to the share of sentences holding one. The page put to the owner
said "5 more for each after"; built that way, four such sentences took all
25, and in a module with more, mending one raised nothing, so its
suggestion and every Add under it disappeared. Proportion keeps the steep
first step and makes every mend count. That part is worth its
25 whatever else applies, so the other parts share 70; and it is worth
nothing to a module with no sentence, as before. Fixing it is one step, Add
and write (3).

For learners, a sentence now waits only on words of its own module, read off
the module titles a card carries as tags (`holdsBack`). A word another module
teaches and the learner has not learnt is underlined in the sentence instead,
and a tap shows its card (7); before answering that tap leans the way putting
back the harakat does, a near miss (8b). The cost: such a sentence can come
before that word is learnt, which 0.820 prevented. Forms are unchanged (2c).

## A verb box's English is also right with its subject (0.826)

A learner was marked wrong for "She likes" and "You like" on بتحب, whose
boxes said "Likes". The Arabic says who it is, so writing the subject is
the right answer, not extra. `checkAnswer` now adds, for a box of the
language's verb table whose English names no subject, the same English
with that box's person in front and the verb agreeing (`withSubject`, in
subject-english.ts: *she likes*, *you like*, *I am*, *they were*). The
other person a word can be comes through the twins the trainer already
marks against; a twin with no English of its own borrows the asked box's.
Only the owner's chosen fix 1 of three: the card's own meaning and the
"must / should" card (report 3) were left as content for the teacher.

Doing so made "he likes" one letter from "she likes", which the typo rule
would have passed. `checkEn` now never calls a swap of one person word
for another (I, you, he, she, his, her …) a slip or a near miss.

## The verdict is scrolled into view after every Check (0.827)

The owner asked for the verdict to be brought into view after Check, on
"Read the forms" and every similar screen (3a, 4a). Every exercise, not the
verb tables alone: any of them can run past a phone's screen. Just far
enough to show the verdict and what follows, never past its top, rather than
to the very bottom, which on a word with its related words would scroll the
verdict and the answer away. Only ever down, and nothing when all of it is
already showing. The page scrolls, not a panel, so it is `window.scrollTo`,
tried once on the next frame and again after the keyboard has had time to
leave. Measured on an emulated iPhone SE: the verdict went from 983px down,
behind Continue at 464, to 381 to 411.

The sound for a table read with some misread is a new one, `noted`, two
level notes, rather than "wrong" (1a), and the same when every form was
misread (2a): the marking is the learner's own and nothing in it is a wrong
answer.

## Untaught words listed by word, with three steps; what counts as taught, said by kind (0.828)

The owner saw a module's untaught suggestion list 33 sentences, most of
them with nothing under them. Each did hold an untaught word, but one the
teacher had a card for elsewhere, and 0.816–0.817 hid an Add that would not
raise the score at once, and the word with it. Adding a card first lowers
the score (a word with one sentence of the three it wants), so nearly every
such word was hidden. The rises check also judged a card added to a deck of
a course as still untaught, since `known` was read without the change.

The owner chose (on a decision page, December 2026):

1. Every untaught word is offered, with making the card (or adding the
   teacher's own) and writing its sentences in the same suggestion. The
   score may dip for a moment; that is accepted.
2. For a unit, taught means by it or an earlier unit (already so since R15,
   only said badly); a deck in a course counts the whole course; each says
   so in its own words (2a): "words not taught yet" for a unit, "the course
   doesn't teach" for a deck in a course.
3. Three steps, each its own: Make a card (or Add your card), "Write a
   sentence using this word", "Write another sentence using this word" (3a),
   with one line under each word saying why (6a).
4. The list goes by word, the sentences using it named under it (4a).
5. A deck in no course counts only its own cards, "words the deck doesn't
   teach" (5a); it used to count every card the teacher had, so it almost
   never found one.

How it is built: a word whose step 1 was tapped is remembered on the device
by module (`following.ts`), with the sentences it was found in. Once a card
of the module teaches it, `moduleQuality` keeps it under the suggestion until
two sentences linked to that card, other than those, exist; then it is let
go. Losing the record only takes the word out early. A card made or added
here is linked to every sentence (and conversation line) it was found in, a
made one once it is saved. The module's own cards now always count as known,
as they are after a change, which is what the rises check reads.

## A verb's form says its person out of its table (0.829)

بتقدري was offered in "Choose the meaning" as "Can", beside "Have to",
"Likes" and "Like": a form's meaning is typed bare because its table says
who, and out of the table nothing did. The owner chose (on the decision
page, answers 1a, 2b, 3b, 4a, 5a):

- The app puts the person in front, from the form's column, rather than
  asking teachers to retype every form (1a). `meaningOfCell` in
  `verb-drills.ts`, read in `castMeaning` for the asked form and in
  `wordPool` for the wrong answers; the card is never rewritten.
- The bracket stays on the tile, "You (f) can" (2b), for every person the
  table brackets (5a): the label is the card's own table's, via `personAt`,
  so a Hebrew *I* is bracketed only where the card keeps two.
- Wrong answers are drawn as before (3b). One effect: another person of the
  same verb ("You (m) can") is now a different meaning to `meansOtherThan`
  and may be offered, which 2b's picture showed.
- Everywhere `castMeaning` reaches (4a): choosing, the grid, and prompts in
  English. "Write in English" is untouched, so its marking is unchanged.

A verb said for *he* under another person is made plain ("likes" under *I*
is "I like"), as the tense table already did.

## Put away with a verdict up: settled, sent, and still on screen (0.831)

The owner's 1c and 2a, from their report that coming back to the app moved
them on and looked as if the answer had been lost. Measured first on the
built app (emulated iPhone, `visibilitychange` simulated): the answer was
written to the device at once in every case, but the sync's own
`visibilitychange` listener was registered before `awayGrade`'s and so ran
first, sending the document without that answer (or nothing, when it was
the only thing owed). The sync's handler is now `sendAway`, a ref called by
the one put-away listener after `awayGrade` has settled and written.

Brought back, the screen no longer advances: the verdict stays up and
Continue moves on (`settle` returns null for a question already settled, so
it is not marked twice). `keptFor` names the question and place settled
while away, and on it the flag kinds with `fixes` or `lifts` are left out,
since they could change only the screen and not what was saved. 0.771's
alternative, marking on return, is still not taken, for the reason given
there: a page killed in the background never returns.

## A level is a count of right answers, and a card is asked its working level (0.833)

The owner reported getting the same cards, and the same exercises, over and
over on a 36-card module. The cause was two rules together: a level opened
only on two right running on *every* exercise of it, and a card is asked two
questions a session, so a level of three exercises took three sessions at
the least; and a card was asked any open exercise, so passed levels, due
again a day later, took about one place in five. Decided on a decision page
(1c, 2b, 3b, 4a, 5b, 6b) after a simulation on the pace harness, with the
rule patched into a scratch copy of the app:

- **1c, 2b, 5b — the count.** Four right on the level, any exercises, every
  exercise right at least once; two per exercise where the level has fewer
  than two (`rightsFor`), so no level asks more than the old rule did.
  Without 5b, words without recordings (whose levels hold one or two
  exercises, and the top level always one) climbed no faster than before
  and fewer were learnt in a month (10 against 16 for a typical learner).
  With it, recorded words cleared in about 8 days instead of 14, and a
  struggling learner cleared one and a half to three times as many.
- **3b — misses.** One forgiven, two running on the level start the count,
  the line `missedTwice` draws elsewhere.
- **4a — the working level only.** Narrowed in the app's `openTypes`, the
  door `atItsTop` already narrowed for the top level, so dealing, due dates,
  counts of what is waiting and spare grid tiles narrow together. A level
  passed therefore only comes back where an answer on it is marked anyway —
  as another card's grid tile — and two misses there start its count again.
  Get started, which asks recognition only, has nothing to ask a card past
  its first two levels. The working level is the highest one with a
  question that can be put now (`fillableAt`): a sentence whose blanks have
  no words ready at its new level is asked the level under it rather than
  nothing, which the first build got wrong and the smoke walks caught. And a
  word whose meaning is known is no longer put on the prompt by itself,
  since only its first level does that; its bare spelling is still met in
  the choices and the grids, and the smoke walk of reading without harakat
  checks that instead where no prompt comes up.
- **6b — all caught up.** At ten sessions a day the module was learnt by
  day five under either rule, and every session after was the same 36
  cards, nearly all "write it from its English", moving nothing. A session
  whose pool is all Cleared or Learnt and none due now asks first, offering
  the next path unit (or every card) where that would count, and "Practise
  anyway".

**Where the tally lives.** On every exercise record of the level (`lv`),
not on the form, because `solid(state)` is what every reader of the ladder
calls with one record in hand, and the merge is per record. The copies are
kept in step by `withTally` on each answer and by the merge, which hands
the freshest copy (by `at`) to every record of its level. A record without
one is read by the old rule, and the tally is seeded from `hist` on the
level's next answer, so nothing climbed is taken away.

**Not covered.** Forms on the skill rules (tense skills) deal their own
levels and are unchanged; the simulation did not model pictures, phrases or
verbs.

---

## Screenshots sit beside a report, not in it; waiting ones in their own store (0.838)

The owner's answers 1a to 15a (decision page "Screenshots on reports").

**Beside the report on the server.** Each screenshot is its own record,
`shot:<report id>-<n>`, and the report carries only how many (`shots`).
Reports are read as whole lists — `my-reports`, `admin-all-reports`, the
overview — and three pictures each would have made every one of those
lists megabytes. `report-shot` serves one picture to the people who see
the report listed: the App admin, or a space admin in the report's own
space; feedback, the App admin alone. Every path that deletes a report
calls `forgetShots`. They are not in a backup (`RESTORABLE` does not list
them); a restored report shows no pictures.

**Waiting pictures are not in the outbox.** The outbox is in
localStorage, with the learner's progress; three screenshots would fill
it. A report kept for later holds the name of its pictures in a small
IndexedDB store of their own (`report-shots.ts`), separate from
held-media, whose sender uploads everything it holds as card pictures.

**One picture on the clipboard.** A clipboard item holds one image, so the
copied reports' screenshots are joined into one PNG, three to a row and
numbered, at most 12 (about 1500×4300 pixels, inside what a phone will draw
on one canvas). The clipboard is asked in the tap itself with promises for
the text and the picture, which is what Safari requires; where it refuses,
the text is copied alone, worded to say the pictures are in the app.

**Details are plain lines written on the phone.** `details` holds seven
strings under fixed names, made at the moment Send is tapped; the server
keeps only those names, each cut to 2,000 characters. The steps and errors
(`report-trail.ts`) are short lists in memory and sessionStorage, so
keeping them costs nothing a learner could notice and a crash and reload
does not lose them. Only screen names are noted, never anything typed.

## A word with and without its article (0.839)

**8 December 2026** · `src/languages.ts`, `src/types.ts`, `src/meanings.ts`,
`src/imports.ts`, `src/card-editor.tsx`, `src/spaces.tsx`,
`src/ArabicTrainer.tsx`, `src/teaching.css`

Release A of `docs/PLAN-text-into-cards.md`. The owner's answers:

- **11a — cards hold the plain word; the app offers, never rewrites.** A
  new word typed with its article (Arabic ال, Hebrew ה) is offered without
  it, under the word box of Add cards and of a new card in the editor
  (`PlainOffer`). The word changes only on "Save as"; "Keep" puts the offer
  away for that row or that editing. A saved card that is merely opened is
  never offered anything. **Existing cards are left alone**: no migration,
  because a teacher may have kept an article on purpose and the app cannot
  tell which.
- **12a — a warning, the teacher decides.** The looks-like note
  (`cardsLike`) now compares words through the language's `plainWordOf`, so
  الكتاب is noticed beside كتاب; it is shown on Add cards too now, and the
  import screen's "Same word as a card you have" keys on the plain word.
  `cardsLike` takes the plain function as a parameter because meanings.ts
  knows no language.
- **13a — right with a note, word cards only.** `articleAnswer` is asked
  by the trainer after `checkAnswer` fails, and only when the card is a
  word (`kindOf`). checkAnswer is unchanged: a sentence written without
  the article it needs is a sentence written wrong. Exactly one of the two
  sides must have the article, and the rest is marked by the language's own
  check, so a slip in the word itself is still a slip. A right answer of
  this kind counts as any right answer does; nothing in grading reads the
  reason. The verdict says "Right. The card has it as …".
- **14b — no cards for the glued-on pieces.** Too many exceptions; the
  app's sentence matching already sees through them.

**Three letters must remain.** The same floor as everywhere the app peels
a piece off an Arabic word (`AR_STEM_FLOOR`): Arabic words are built on
three consonants, so a two-letter remainder means the article was part of
the word (الله) or there was no word (ال). For Hebrew the same floor keeps
the pronouns הוא and היא whole. The Arabic article may carry its own marks
and a hamza or wasla on its alef; before a sun letter the doubling shadda
on the next letter goes with it, because the plain word does not double.

Builder's choices:

- The editor's offer is shown on a card whose shape is a word and whose
  lead word has an article. `hasArticle` already refuses anything with a
  space, which is what tells a word from a phrase, so `kindOf` on a card
  still being written was not needed.
- `plain-offer` is not added to the practice screens' element list
  (`SCREEN_ELEMENTS`): that list and its test read only the learner's
  practice screen, and a name listed there that the screen does not carry
  fails the test as stale. `verdict-article` is listed.
- The looks-like note on Add cards has no "Open it": leaving the list to
  open a card is not offered there.


## A text into cards (0.840)

**8 December 2026** · `src/text-cards.ts` (new), `src/add-cards.ts`,
`src/spaces.tsx`, `src/ArabicTrainer.tsx`, `src/teaching.css`

Release B of `docs/PLAN-text-into-cards.md`. The owner's answers:

- **1a and 7a — a second way in on Add cards; paste, check, publish on one
  screen.** Add cards has two tabs, "A list" and "A text". The text tab
  asks for a name and the pasted text; Check opens "Check your text"
  (`TextCheck`), which is where everything is written and Publish is.
- **2a — the app cuts, the teacher adjusts.** `cutText` makes a line of
  every line break and every sentence end (`\p{Sentence_Terminal}` or an
  ellipsis), so no script's full stop is written into the source. The
  teacher joins, splits (at a word, from a sheet) or removes lines, and
  edits a line's words in place; the new words are worked out again
  (`rewords`) after each change.
- **3b — the text, its words, and a card for every line; the text's lines
  are picked from those cards.** Publish saves word cards, then a sentence
  card per line, then the text, whose every line carries `from` naming its
  sentence card, as a line picked in the editor does.
- **4a — the teacher types the meanings; no AI.** Publish waits until every
  line and every kept word has a meaning; what is missing is listed above
  the lines.
- **5a — one list, one Publish.** **6a — cards go where Add cards was
  opened from**, through the same module-making code the list uses, lifted
  into one function (`deckFor`) so both ways save alike.
- **8a — most repeated words first**, then in reading order.
- **9b, stage one — the whole text first, with its meaning.** A text not
  yet met is introduced as a whole read-through (`dlgread` with no line)
  before its first sentence, with the meanings shown and the tap-to-open
  stages turned off.
- **15a — the plain word, showing the form found in the text.** A text's
  word is peeled of the pieces that end in the article only
  (`lang.textWord`), never of a single letter, and shown with the form it
  had in the text.

Four choices made when the plan was written: a repeated line is kept once
(the server keeps 12 lines a text and a chorus would use them up); a text
over 12 lines is saved as several texts, split evenly, each named "… (k of
n)"; only pieces that end in the article are peeled from a text's words;
the looks-like note on Add cards has no "Open it".

Builder's choices:

- A line's sentence card is saved with `sentence: true`: the editor's
  picker of sentences for a scene's line lists only cards that say so.
- The text's line ids are `l1`, `l2` …, in order, per part.
- A transliteration box is offered on every line and word of the check
  screen, as the list's transliteration chip always is.
- The whole-text read-through says nothing aloud by itself (`said` off):
  a text has no recording of its own, only its lines.
- A word met only at the start of a sentence is written in small letters
  ("Hôm nay trời đẹp" gives hôm); a word met with its capital inside a
  sentence is taken for a name and keeps it. Found on the emulated phone
  with a Vietnamese paragraph, whose first words came out as Hôm, Tôi.
- A word is saved in the part where its form first appears, so each part
  of a long text is followed by its own words.
- A text being written and a list being written are kept side by side on
  the device; publishing one leaves the other.
- `tests/text-sentences.test.mjs` asserted that a text had no whole-text
  introduction. That was the rule this release changes (9b), so the
  assertion now says exactly one, and that it comes first; the check that
  every question after it is about a sentence is kept as it was.
- Saving stops at the first card the server does not take (or a locked
  module) and keeps on the device what was not saved, with the ids of what
  was, so pressing Publish again does not make a card twice.

## The whole text with holes (0.841)

**8 December 2026** · `server/api/courses.js`, `src/dialogs.ts`,
`src/languages.ts`, `src/ArabicTrainer.tsx`, `src/card-editor.tsx`,
`src/spaces.tsx`, `src/shared.tsx`, `src/card-facts.ts`, `src/index.css`,
`src/teaching.css`

Release C of `docs/PLAN-text-into-cards.md`. The owner's answers:

- **9b, stage three — the whole text comes back with words missing**,
  after its sentences. Two exercises, asked of the text as a whole
  (`dialogNeedMet("holes")`): `holes2pick` and `holes2ar`.
- **17d — the teacher chooses the words; none chosen, no exercise.** A
  line of a text carries `holes`, positions in `gapTokens(line.ar)`; the
  server keeps them on a text only (integers 0–63, unique, sorted, at most
  24) and writes no key when there are none, so a card saved without holes
  is what it was. They are chosen with the same chips (`HoleWords`) on the
  text check screen and on a text's card in the editor.
- **18a — tiles first, typing last**, which here is two exercises on the
  ladder's levels 2 and 4. From tiles, each round hides more: a third, two
  thirds, then all (`holesShown`, by how many times this exercise has been
  answered on this text), each round holding the one before. Typed, all of
  them every time.

A hole hides the whole written word, article included, as a sentence's own
missing-word question does. Holes are positions in the line and are
cleared when the line's words change, in the editor and on the check
screen, because a position in other words names another word.

Builder's choices:

- A text's standing words are drawn as plain spans in the line's script,
  not through `Arabic`, which draws a paragraph of its own and would break
  each line into one paragraph per piece.
- Once checked, the answer replaces the tiles (`HolesAnswer` in place of
  `TextHoles`), so the text is on the screen once.
- A typed hole is right when it is the word, or when the language's own
  check accepts it, so a typed answer is forgiven what a typed word is
  forgiven elsewhere; tiles carry the exact word.
- The card's read-out lists the hidden words under each line ("Hidden in
  the text with holes"); the fact names them by the line it is read from,
  and by place only when the card is not to hand.
- The text check screen's elements and `plain-offer` are not on the
  practice screen's element list: that list covers the learner's practice
  screen only. The four learner elements are listed.
- A text with no holes still lists the two exercises as waiting for words
  to hide on the card's practice list, as any exercise lists what it waits
  for; it is never dealt them. The test reads `ready`.
- Lists in existing tests that name every exercise of a level, every
  gentle one and every scene one gained the two new ids, and nothing else
  was changed in them.

Found on the emulated phone (iPhone 13 size, both keyboard simulations of
`docs/DEBUGGING-on-a-phone.md`, light and dark) and fixed:

- The box for typing a missing word comes after the whole text, so with
  the keyboard up it sat under the bar pinned above it (box bottom 374,
  bar top 304, on a window 364 high). An ordinary typed question escapes
  this only because its box is high on the screen. The box now places
  itself, with its "Next word" button, just above the bar whenever it has
  the focus and the window or the visual viewport changes (box bottom 248
  and 247 after, Android and iPhone style).
- "Incorrect. The correct answer is:" pointed at nothing, because the
  answer is shown in place in the text. The two exercises say "Not all of
  them — the right words are in the text." and, skipped, "The missing
  words are in the text."
- The tiles lined up from the left under a right-to-left text; they now
  follow the script's direction. A hole's number is drawn in the app's own
  font rather than the script's, whose figures fell back to a serif face.

## A text's song (0.843)

A teacher adds one music file to a text; a learner hears it above the
whole text. Plan: `docs/PLAN-song-file.md`.

- **Stored as a recording.** The file goes up as a `clip:<hash>` record,
  the same key a recording has. Backups, restores, exports, the daily
  sweep of a learner's device and playing offline all handle recordings
  already, so they handle songs with a few lines each rather than a new
  kind of thing beside them.
- **A card field, versioned.** `song` is on the card and in
  `VERSIONED_KEYS`, so adding, replacing or removing one waits for Publish
  like every other change a student would notice. The server keeps it only
  on a text, narrowed to its known fields; saved without it, a text loses
  it, which is what Remove sends.
- **Its hash in a list called `clips`.** `{ clips: [hash], name, secs }`:
  the code that finds every recording a card names (`mediaIn`, the
  import's media list) walks lists of that name, so a song is found by
  the same walk.
- **MP3 and M4A only.** The two every phone plays. The data URL is built
  with the type the file's name says, because some phones report none and
  a recording with none is taken for WebM.
- **8 MB.** A request is capped at 12 MiB, and a file grows by a third as
  base64. The server allows a song-sized record only when the request says
  it is a song (`song: true` on `put-clip`, or a `clip` record on
  restore), so an ordinary recording is held to the old cap.
- **Never in the background, never held for later.** A song is megabytes:
  a learner's phone fetches it on the first press of play, and "Download
  all" fetches it when asked. Session warming does not. A teacher's song is
  sent when chosen and needs a connection; the offline hold is sized for
  recordings.
- **A longer deadline.** Calls that carry a song (sending one, fetching
  one, and backup, export and restore chunks) wait 180 seconds, not 20.
  Backup and export plans give a song a chunk of its own.
- **A new player.** `useSong` and `SongBar`, rather than a change to
  `AudioPrompt`, which plays a word's few seconds at two speeds and has no
  use for a bar; the two would only have grown each other's conditions.
- **One file for a long text's parts.** A text saved as several texts
  names the same hash on each, which the server stores once.

Builder's choices:

- The player shows on a whole text read through (met first, or read
  through for yourself), never over one sentence, and on the holes
  exercise only once checked. It starts where the first timed line does,
  which is the beginning until lines are timed.
- Found on the emulated phone and fixed: pressing play stored the song and
  announced a new recording on the device, which made the session deal
  again and skip the screen. A song is kept without that announcement; it
  is never a question's sound, so what a session can ask does not depend
  on it.
- The player lives in `shared.tsx`, so its `data-el="song"` is set by the
  trainer where it uses it, which is where the screen-elements list reads
  names from.
- The read-only card page shows the song's name and length and a player
  fetching the server's copy.
- The tests of a kept text with a song sit beside the existing kept-text
  test, in the text-cards tests, rather than in the add-cards tests.

## The words follow the music (0.844)

A text's lines can be timed to its song; a learner sees the line being
sung lit. Plan: `docs/PLAN-song-file.md`, section 8.

- **Start times, a list per line.** `at` on a line is the seconds at which
  it begins, as many as the times it is sung: a text keeps its chorus
  once, and a song sings it several times. The line lit is the one whose
  latest start is behind the song; a line ends where the next begins.
- **The teacher taps the line itself**, not a "next" button: a chorus is
  tapped each time it comes round, a line missed is tapped late rather
  than throwing every later line out by one, and Undo takes back the last
  tap. Marks stay in the panel until Done; Cancel changes nothing.
- **A tap jumps only while the song plays.** The same tap on a paused
  text opens a line's help as it always has, so one tap serves both and
  neither changes what a learner already knows.
- **Editing a line keeps its marks; replacing the song clears them.** A
  typo fixed is sung at the same moment; another song is another timing.
  A line's holes, which are places in its words, are still cleared.
- **An untimed song keeps the paragraph.** A text is prose; the rows are
  only worth breaking it into when there is something to follow.
- **Kept only with a song.** The server keeps a line's `at` on a text
  with a song, cleaned as `cleanMarks` cleans it; the learner's copy
  carries it the same way.

Builder's choices:

- A line's timing is optional on a draft's line and absent when there is
  none, so drafts and cards from before read unchanged.
- The lit line reaches the text through a context given by the song's
  player around the whole text, rather than props on every Scene; the
  holes answer gets none, so nothing lights there.
- Replacing or removing the song clears the timing in the screen that
  holds the song, in the same change, rather than in the song field: two
  changes made one after the other on the Add cards draft would undo each
  other.
- The teacher's player starts at the beginning; the learner's starts at
  the first timed line.

## A song heard first, and listened to (0.845)

**10 December 2026** · `src/ArabicTrainer.tsx` (withReadThroughs, songTextsByCard, TextSong, Scene), `src/shared.tsx` (useSong, SongBar, the readout), `src/song.ts` (songStops), `src/card-facts.ts`, `src/index.css`

A review of 0.840–0.844 on an emulated phone found the song was the last
thing a learner met: a text waited until a line could be read, so a
student answering everything right met the song on day 8, at question
145, and then on a screen that said "Read the text". The owner chose, on
the review page: the song first (1a), a screen that asks for listening
(3a), each line's meaning under it (4a), line buttons rather than ten
seconds (5a) and the text's name on the player (11a).

- **First, by putting the read-through earlier, not by scheduling it.**
  Nothing marks a read-through, and the learner's stored document takes
  no new field. So a song is put in front of the first question in a
  session on any card it holds — a word a line matches, or a sentence a
  line was made from — while that card is new and the text unmet. It is
  heard in each session that brings new words from it, and stops once a
  line is answered: the existing first reading then takes over.
- **The same exercise, a different screen.** The first reading of a text
  with a song is the "Listen to the song" screen: heading, a larger play,
  the text's name, "Carry on". No dotted new words there: all of them are
  new, a tap on one opened its sheet instead of playing the line, and the
  meaning is already under each line.
- **Line buttons only where the song is timed.** An untimed song keeps −10
  and +10 and its paragraph; the rows are worth having only with
  something to follow. The buttons go to the start of the line before,
  this line and the next, over every line's marks in time order, so a
  chorus is the line it is each time it comes round.
- **A paused tap plays the line where nothing else is behind a tap.** On
  the first reading a tap opened nothing; it now starts the line. On the
  last reading a paused tap still opens the line's help (0.844's rule),
  since that is a reading exercise and the help is the point of a tap.
- **The text's name, not the file's.** It is already the teacher's to
  change, and carries "(1 of 2)" on a text saved in parts. The file's
  name stays on the card and on the teacher's song field.
- **A student's card page leaves out the hidden words and the timings**:
  the first gave the missing-words exercise's answers away.

Builder's choices:

- The line buttons and the title are drawn by the trainer and handed to
  SongBar, because the reference of screen elements is read from the
  trainer's own file.
- `songStops` sorts every line's marks itself rather than through
  `cleanMarks`, which keeps one line's 24.
- `playFrom` starts a fetch at a line when the song has not been loaded,
  so the first tap on a line is also the first play.
- The ×3 for a chorus is left out: the count lives on the draft only, and
  keeping it on a saved text is a card field, the server's and the
  corpus's; it goes with the teacher's side.

## Songs on Home, in sung order, listened to (0.846)

The owner's 2a, 7a and 6a from the song review.

- **"Your songs" is worked out, not stored.** A song is heard once its
  text has been met, or any card its lines hold has: since 0.845 the song
  is played before the first of them. No new field on the learner's
  document. The row sits under the pinned tiles; a tap opens the song's
  own screen, the same player and lines as the listening screen, with
  every meaning shown and no exercise to answer.
- **Sung order holds words back, not only sentences.** quietUnits walks a
  song's lines in order. A line is met when its sentence has been asked,
  its sentence card is no longer new, or every word card it holds has
  been started. Every line after the first one not met waits, with its
  sentence card and every word card found in it that is still new and is
  not also in an open line. A word already started is never held. Only
  texts with a song are ordered: a plain text keeps its words free.
- **A sentence card made from any unmet text is introduced by the text**,
  song or not, as words from a song already were.
- **The first round of the missing words is listened to.** Decided from
  the exercise's own state on the text: with nothing answered at it yet,
  the song is above the text while the tiles are placed, under the
  heading "Listen and put the missing words back". From the second round
  the song waits until the answer, as before.

## The teacher's timing screen, nudges, glued words, the chorus count (0.847)

The owner's 8a, 9a and 10a, and the ×3 left from 0.845.

- **A Screen, not a panel in the form.** The Publish bar of the text's
  form lay over the panel, and one mis-tap saved 25 drafts. The screen
  rises over everything; its body scrolls under a sticky player, and its
  footer (Undo, Done) is the screen's own sticky foot. Leaving by the
  cross keeps nothing, as Cancel did. The line to tap next is scrolled to
  the middle as it changes, only while the song plays.
- **Undo is a stack of whole timings**, so it steps back through taps,
  moves, removals and Clear all alike.
- **A tapped time is a small button under its line, shown to the tenth**;
  whole seconds hid a half-second nudge. Picking one offers Earlier,
  Later (half a second) and Remove; a move plays from a second before it.
- **"Watch as a student"** lights the lines with the same rule the
  learner's screen uses (the latest mark at or before now), with taps on
  lines off and Done hidden until "Back to timing".
- **Glued letters are peeled only on the text's own evidence.** A
  language may offer `gluedWords`: what a word might be with a glued
  letter or two off its front (Arabic: و ف ب ل ك, و/ف before ب ل ك, and
  spoken ع before the article; Hebrew: its prefixes). newWordsOf keeps a
  candidate only where the same text has it as a word of its own. برد is
  never ب on رد unless رد is in the text. The existing "Keep it as
  written" offer covers the rest; rewords matches by the form met in the
  text as well, so a typed meaning survives.
- **The chorus count is a line field, `times`**, saved from the paste
  draft only when more than one. Described in card-facts and carried by
  the corpus; shown in the read-out and, for the learner, as ×n beside
  the line. A song's text is shown a line to a row wherever one line has a
  count, timed or not, since inside a paragraph the words would stop
  matching the song.

## A module shared with a student by link (0.848)

**10 December 2026** · `module-share` in `server/api/courses.js`

A teacher sends one student a link that signs them in and opens a module's
page. The owner decided every part of it (December 2026).

- **Teachers are now sent their students' sign-in codes**, only through
  `module-share`, and only for students on a course they teach that
  carries the module. Until now only admins were sent codes. The cost:
  a teacher can now pass on a link that opens a student's account; the
  screen and the message both say to send it to that student alone.
- **Nobody in more than one space gets a link from it**, whoever asks,
  the App admin included: one key opens every space a person is in, so a
  link would open the other space too. It is the reason space admins are
  never sent a code for such a person. Nobody who runs a space has one.
- **A unit sent by link shows its button without unlocking.** The page
  offers Practice this unit while the link opened it, and the session
  lets the unit's new cards in as opening it from the path would;
  nothing is stored, the unit stays locked on the path, and cards met
  that way stay in later sessions, which is intended.
- **The list cannot say who is behind a unit**: the server holds no
  practice, only each student's opaque document, so every student on the
  course is listed alike.
- The answer carries sign-in codes, so the teacher's screen keeps it in
  its own state only, never on the device; it is a POST, so no answer is
  cached by ETag.

## A song is heard line by line, after it is understood (0.849)

The song work up to 0.847 taught a song's text by heart (holes, order) but
never asked a learner to catch a line by ear. The owner chose listening
added to understanding, with the memorising finish kept (12), all four
kinds (13): `hear2en` (choose the meaning), `hear2line` (choose the line),
`hear2order` (tiles in order, a new answer mode "words") and `hear2ar`
(type it).

- **They are sentence exercises on a text card** (`bySentence`), needing
  `sung` (the song exists and this line has a mark) — a new need, since
  "heard" already meant cards with recordings. `hear2en` also needs
  `meant`; `hear2order` needs `wordy` (three words or more, so the order is
  a question at all). Untimed lines get none (16a), and the editor says so.
- **After the meaning (14a):** levels 2, 2, 3, 4 put them on the ladder
  after the reading level-1 questions. Within the four, `heardInTurn`
  opens a kind only when every earlier kind on that line is solid
  (18a: easiest first). Each kind is an ordinary exercise switch (18a);
  presets lock only the English ones.
- **The clip is the line plus a second before (15b)**, stopping at the
  next mark of any line, so a chorus repeated later doesn't run on.
  Slower is playbackRate 0.75, kept for the session's player.
- **No translation (19a, 20a):** `hear2en` is an English type, so
  `allowedBy` drops it, and `heardInTurn` then lets `hear2line` lead. A
  deck reached only by No translation courses publishes pasted text with
  no meanings. The cost: if such a deck is later added to a translated
  course, its lines have no meanings to show.

## A song is one row in its module, its words found by matching (0.850)

A module holding a song listed every card the paste made, so a teacher saw
dozens of cards they had not asked for. Two changes, both the owner's
choice. First, a song's words start left out of the paste, and the teacher
puts back the few worth a card; a text without a song keeps all its words
in, because a reading text is taught word by word. Second, the module's
list folds a song with its line cards and the word cards sung in it.

The members are worked out each time from what is in the module, not
stored: the line cards are the ones the text's lines were made from, and
the words are those the line matcher finds in its lines (any card that is
not a text or a line). Storing the links would need a migration and would
go stale when a teacher edits a line. The cost is that a word already in
the module for another reason, if it is sung in the song, is listed inside
the song's row; and a word sung in two songs goes with the first.

The list is folded only while no search and no filter is set, so a
teacher looking for a card always finds it where it is.

## One "I", and who says it on a quiet line (0.851, phase A)

Arabic and Hebrew had two pronoun cards for one word, أنا, because the
verb table has two "I" columns. The owner chose one "I" on the Pronouns
screen (decisions 1–4, 21). What was chosen where the plan was silent:

- **Which speaker, in turn.** `speakerTurn(n, combos)` is
  `floor(n / combos) % 2`: the odometer runs through every other value of
  the sentence first, then the speaker flips. The plan's formula picked
  the man on every turn wherever the number of combinations was odd.
- **The person notes come off shown English only.** `fillText` strips
  "(m)", "(f)", "(pl)" only for cased English shown on screen. The
  uncased fill that keys a sentence's review keeps them, so no approval a
  teacher has already given is lost. A verb's own examples keep the note
  (`keepsNote`), since there the English is the only place it is said.
- **A lone "I (f)" card is turned into "I"**, not deleted, where the
  teacher has no "I" card: the save renames it, so nothing is lost if the
  delete that would follow fails. Where both exist, the twin's
  recordings are merged into "I" and the twin is deleted after the save.
- **Students stop receiving the twin at once.** The server folds twins in
  `my-material` and `space-word-sets` (`foldTwinPronouns`), whether or not
  the teacher has opened Pronouns since. The material version gains
  `shape: 1` so every device refetches once.

## A women-only plural, switched for a whole space (0.851, phase B)

The switch is stored on the space (`org.columns[lang]`, action
`set-space-columns`) because the owner wanted it to apply to everyone's
cards there (decision 22). Choices where the plan was silent:

- **A learner in several spaces gets the union** of the columns switched
  on in any of them, sent with `my-material`. The stricter reading (show
  only where all agree) would hide boxes a teacher had written.
- **The switch is module state in `verbs.ts`** (`setColumnSwitches`),
  set on each render by Teaching from the space and by the trainer from the
  material, and set to "all" on the server, so tables read the same
  everywhere without passing the switch through every call.
- **A cell in a hidden column is quiet**, not removed: it keeps its
  progress and comes back with the tick.

## The endings word set (0.851, phase C)

Arabic's attached table becomes a word set (`wordSet`, `later`,
`practices`, `drillWords`, `changes` on the spec), with its rules in
`src/endings.ts`. The server treats "endings" as a second card-backed set
beside "pronouns" (`CARD_SETS`, `setKindOfRec`). Choices where the plan
was silent or did not fit:

- **The three phases went in as one commit**, not one each: their changes
  to the pronoun table, the editors and the trainer were interleaved in the
  same files, and each phase was checked before the next began.
- **The verb drills only fit a chosen word** on a word-set table
  (`drillFits` checks `withEndings`), so no other noun is asked "Whose is
  it?". The pattern table on endings drops the quiet places and names each
  row by what it owns ("my", "her"), so "Whose is it?" offers owners.
- **Least seen first is a window, not a tie-break.** `mixCardsOf` and
  `inOrder` pick new units across the whole material, and adding a
  comparison there would reach every card. Instead, after a word's first
  look, `quietEndings` keeps open only the next two not-yet-met endings
  in `introOrder` across the chosen words (`ENDINGS_AT_ONCE`), so the
  scheduler can only introduce those. A met ending is one with any
  question but the pattern or the read-through answered.
- **"Learnt" for an ending's own card** is its lead form cleared with two
  passes, the same reading as the Learnt badge, worked out from its states
  inside `quietEndings` rather than through the standings, which read the
  quiet set and would go round in a circle. The Progress label is left
  alone: it is read in more than two places, and the gates are what matter.
- **Sharing the endings copies the chosen words** the space has no copy
  of yet, matched by their written word; a word already there is left
  with its progress.
- **The deck warning is the one notice above a module's list.** Since
  0.758 such notes live on tiles, but this one is about the set as a whole
  and the owner asked for it (decision 25).
- **The chosen words are the space's, not one teacher's.** The plan said a
  chosen word is a card of the set's teacher. But since 0.713 a set is the
  school's and any teacher there edits it, and most words in a space were
  written by someone else. So the Endings screen lists every word in the
  language ticked for it, any teacher may tick any word they can edit
  (the same Add/Added sheet as "Add word sets"; not verbs, not a set's own
  cards; on My space only their own), and a module holding the endings is
  sent the words ticked by the set's teacher or by any teacher of its
  course. The cost: two teachers on one course practise the endings on
  each other's words too.

## Hebrew's endings, "Who is it?", pronouns singular first (0.852)

The owner's 28a–32a. Choices the decisions left open:

- **Hebrew's second list is a prefix on the ending card's column.** An
  ending for plural nouns is a card whose `person` is "pl_" and the column
  ("pl_me"). The server's sets, sharing and copying all match ending cards
  by `person`, so none of them needed to change. `plurals: true` on
  Hebrew's attached table is what asks for the list (`endingSlotsOf`,
  `listCells`, `onPluralTable` in `src/endings.ts`).
- **A plural noun's endings are the cells of its plural form's table**
  (cells with `of` naming the form whose `number` is plural). With one
  list, as in Arabic, every cell belongs to it as before; only where there
  are two is a cell sorted by the form it hangs off. The verb drills now
  fit such a cell in Hebrew (`drillFits`), and lay out the plural form's
  own table (`tenseOf` takes the owner).
- **The plural-noun list opens as a whole** once the singular-noun list is
  learnt through: its singular endings and then its plural ones. Inside, it
  is gated exactly as the first list (first look, two at a time, plural
  endings once singular ones are learnt).
- **Hebrew's women-only columns are plain columns** (no `optional`), so
  there is no tick and they are always shown, as on Hebrew verbs.
- **"Who is it?" is the choose-the-meaning question renamed**, on a card
  the Pronouns screen wrote (a pronoun that is a column of the verb
  table), not a new exercise type. Its wrong answers are the learner's
  other such pronouns of the language, most alike in writing first, with
  the learner's other words only if there are fewer than three. Columns not
  shown (Arabic's women-only ones with the tick off), and anything spelt or
  meaning the same, are left out. Only the read version is built: there is
  no listen-and-pick-the-meaning question to rename, and adding one is a
  new exercise everywhere, beyond this release.
- **Pronouns singular first is a quiet gate** (`quietPronouns`): a pronoun
  is plural when its column's `is.number` is plural. Plural ones wait until
  every singular one held is learnt, by the same reading as an ending card
  (`cardLearnt`). One already met stays open. Sentences need nothing of
  their own: a blank is filled only by a value that is cleared.

## "Who is it?" heard is a question of its own (0.853)

The owner asked for a listen-and-choose "Who is it?". It is a new type,
`rec2who`, rather than the choose-the-meaning question with its prompt
swapped: a type is what the scheduler keeps a state for, so hearing and
reading are each learnt in their own right, as `rec2en` and `ar2en` are.

- **Only on a pronoun the Pronouns screen wrote** (`pronoun: true` on the
  spec, read through `asksWhoItIs`). On any other word, a meaning picked
  out of four after a recording would be "Listen → English" made easier,
  which nobody asked for, and it would add a question to every recorded
  card. The learner's side finds the card through the same index as verb
  cells (`verbCardsOf` now holds a pronoun's own word too); the teacher's
  list is told the card (`offersFor`'s `card`).
- **Level 1 and gentle**, beside `ar2pick` and `rec2en`: the answer is on
  the screen. Its wrong answers are the read one's (`pronounLookAlikes`).
- **It counts towards a pronoun being learnt**, as every question on it
  does, so plural pronouns wait a little longer. Not exempted: a pronoun
  not yet understood by ear is not learnt.

## "Attached pronouns", and Save at the top right (0.854)

The owner's 1c and 2a. The set's on-screen name is "Attached pronouns"
for teachers and learners alike; in the code and in storage it stays
"endings" (`category: "ending"`, `withEndings`, the server's `endings`
set), so nothing stored changes and no migration is needed. "A word
ending in ة" keeps its sense: that is the word's last letter, not the set.

Both set screens take Save as the Screen's `action`, small and labelled
"Save", greyed until there is a change, as Numbers' screens do. With it
beside the title, "Attached pronouns · Modern Hebrew" was cut to
"Attached pronoun…" on a 390-pixel phone, losing the language; the two
screens take the `named` title, which wraps onto a second line (the
module's and course's screens' way, 0.756).

The women-only tick reads "Add a feminine form" with no line under it,
and its row has a top margin: measured at phone width it sat 0 pixels
under the Record button, now 10.

## Pronouns in context: a warning on the module (0.855)

The owner asked how regular pronouns are practised in context. Through
sentences with a pronoun blank (`{{pronoun}}`, `{{pronoun-is}}`,
`{{is-pronoun}}`), which the app fills with the learner's pronouns and
credits them for; beside verbs; and on their own ("Who is it?"). Nothing
made sure such sentences existed, so (the owner's 5a) a module holding
the Pronouns set with no card that has a pronoun blank says so above its
cards, with "Write one" opening a new card there, beside the attached
pronouns' warning. `hasPronounBlank` in `src/variables.ts` reads it.

The Pronouns set is a module's cards with `category: "pronoun"` and a
`person`, so a Vietnamese module, whose pronouns are ordinary cards, is
never warned. Only the module's own cards count: the warning is about
what this module gives, and reading every module a learner might also
hold would make it depend on who is looking.

## The feminine tick on Attached pronouns too (0.856)

The owner asked for the Pronouns screen's ticks on Attached pronouns. They
are the same switch, not a second one: the columns were already shared, so
two switches could only disagree. `FeminineTick` is drawn by both screens;
the attached table's "their" is `them-f` but answers to `they-f`.

A mark with no letter under it (ـَك once its tatweel is dropped) is compared
in a place of its own before the first letter, and only where the stored
word has one there, so a stray mark ahead of an ordinary word stays
forgiven.

## Improve, behind a hold on the Quality tab (0.857)

The owner asked for a text to give an LLM, so it writes the cards that raise
a module's score as high as possible, reusing the teacher's material first.
Settled on a decision page: the answer is pasted back and checked card by
card with the score before and after (1a); it is hidden behind a hold on the
Quality tab and called only "Improve" (2); copy and download (3a); one note,
kept per module on the device (4a); changes to existing cards apart and
never ticked (5a); sentences with blanks, each made sentence ticked on its
own (6b); the Quality tab on a module with words only, saying "No score
yet" rather than a low number (7a).

**Its own small answer format, not the card file `imports.ts` reads.** A
card record is long and unforgiving, and cannot say "put the card I have in
this module" or "link this word", which are worth the most points. The
answer is one JSON object to a line, so an answer cut short loses its last
line and not everything, and prose round it is ignored. Cards are named by
short codes made from their ids, the same on every export, so an answer
pasted a week later still fits.

**Links are checked, not trusted.** Most of the score is words linked to
sentences, so a link is kept only where the word is really in the text, by
the same reading the Quality tab uses. A word the teacher already has with
the same meaning becomes their card. A link on a line picked from a sentence
goes on the sentence, since the line is read from it at every save.

**What it refuses**: new verbs and pronouns (whole tables), rewording a word,
a blank, or a card that accepts several answers. Each is said under "Left
out". A reworded sentence loses its recording, which says the old words, and
the tick says so first.

**The predicted score is the real one**: the ticked cards are run through
`moduleQuality` as they would be saved. New cards are saved for review with
their struck sentences recorded; linking or adding a card that exists leaves
its status alone, as the Quality tab's own Add does. A save cut short keeps
what went and carries on from there, so nothing is made twice.

`useHold` in `src/shared.tsx` is the hold the lists already had, taken out
so a tab can use it too. A mouse counts on the tab and not on a list, where
a held button is somebody selecting text.

## Improve is switched per space, on by default (0.858)

The owner asked for an admin to be able to switch Improve off per space. It
sits with Personal sets under the space's Features, written by
`admin-update-org` (the App admin's alone) and read off `orgCard`. Unlike
personal sets it is stored only as an exception: `improve` is on unless it
is `false`, so no space lost what 0.857 had just given it, and an account
card kept on a device from an older server reads as on. Nothing on the
server is refused while off: Improve saves through the ordinary card
actions, which a teacher may use anyway. Off, `Tabs` is given no `holds`,
so a hold is a tap again. The "No score yet" tab of a words-only module
stays, since it says something on its own.

The owner also asked for "LLM" instead of "AI" everywhere.

## Improve's cards are checked one by one (0.860)

The owner's answers on the same decision page: a card opens in its place in
the list (9c), with a word it practises opening in a bottom sheet; nothing
is added until accepted (10a); a short edit form (11a); rejecting a word
others use asks, with a way to cancel (12a); for review or published at the
end (13a); a check left halfway is kept on the device (14a).

**An edit rewrites the answer, not a card.** The form's fields are written
over the answer's own item and the whole answer is planned again, so an
edited card goes through the same checks as a pasted one, a conversation
line picked from an edited sentence follows it, and there is one way a
proposal becomes a card. Entries are keyed by kind and place in the answer,
so what was decided survives an edit and a reload. What is kept is the
answer, the decisions, the edits and what a cut-short save had sent: never
the plan, which is worked out from the cards as they are now.

**Published in the order that hides struck sentences.** A new card with a
blank is saved for review, its struck sentences recorded, and only then
published; the rest are saved and published in one request. A card the
teacher already had kept its status either way until 0.863; since then an
accepted one that is a draft or waiting for review is published with the
rest (the owner's yes). One that is only linked, or fills a blank, keeps its
status: accepting a link is not a say on the whole card.

Once part of a save has gone, what was decided holds still, and only the
button that was pressed stays, so one check is never half for review and
half published.

The smaller score under the large one (0.862, the owner's ask) counts every
card still to check as accepted, changes to the teacher's own cards among
them, though "Accept the other…" leaves those out: it says what is there to
gain, not what that button does.

## Improve asks for less, and on one topic (0.865)

The owner found that Improve made a small, themed module broad. The text
told the LLM to raise the score as high as it could and never to stop, set
no limit, and named no topic; and every new word asks for three sentences,
which bring in more words. The owner's answers (15a to 19a on the decision
page): new words chosen each time, starting at none; cards chosen, starting
at ten; the topic in a line that starts as the title; what is over the
limits set apart; and cards to take out suggested, each accepted by itself.

**The app counts, and does not judge.** `extrasOf` takes the answer in its
own order and sets apart words past the limit, cards past the limit, and
any card that uses a word so set apart. Whether a card is on the topic it
cannot know, and says nothing about.

**With no new words, the text leaves the other words out.** They were its
longest list and an invitation. Words taught by earlier units stay, since a
sentence may use them without their joining the module.

**The limits last until the check is finished.** The app may be reloaded
between copying the text and pasting the answer, so they are kept on the
device, and put back to none and ten once the cards are in. A check left
halfway before this release has no limits.

**A card taken out stops counting as taught,** unless another module that
counts here holds it too (`elsewhere`), so the score shown is the one the
module will have. A word set's cards are never offered: they come and go as
the set.

## Links on picked lines, and the top of the window (0.861)

A scene's line picked from a sentence card takes `uses` from that sentence
(`PICKED_FIELDS` in `src/dialogs.ts`), and the server applies that on every
save. Confirming a word on such a line wrote the link and lost it in the
same request, with a message saying it had worked. `saveLinks` in
`src/spaces.tsx` links the sentence first and then saves the scene; every
place that links a word to a sentence goes through it. Making the link the
line's own was the alternative, but the sentence would then say one thing
and the line another. If the sentence is not this teacher's to change, the
save now says so.

The body's padding keeps the page clear of the status bar, but does not
reach what is `position: fixed` or sticky, so every `.at-screen` began at
0. Measured with a 32px inset imitated: the space switcher ran from 12 to
52, half of it under the status bar. `--top-clear` is the one name for what
the top of the window has taken (status bar or band), and those all use it.
Not reproduced on a real iPad.

## Any number of pinned sessions, and a hold to unpin (0.864)

`PIN_LIMIT` (two, 0.680) went at the owner's ask: two filled one row when
they were tiles two abreast, and since 0.804 each is a row of its own. Home
scrolls. A hold on a pinned row opens the sheet the dots open on Focused
training, with Unpin alone in it, rather than unpinning on the spot: a hold
happens by accident, and there is no undo on Home. Start is the tap, and
Edit and Delete stay on Focused training. The hold is `useHold`, as on the
Quality tab.

## The row's tiles are sticky, not in the foot (0.866)

"Fill the row" with eight persons began its tiles below a phone's screen
(687px down on one 664 tall), and reaching them scrolled the places away.
The owner chose tiles held at the foot over two columns of persons (too
narrow for both pronouns) and one person at a time (loses the tense).

`.at-vtiles` is `position: sticky` just above the answer bar rather than a
part of `.at-foot`: the page's reserved room under a question is a fixed
number, and the tiles are one to three lines and shrink as they are used.
Sticky needs no measuring, and on a tall screen the tiles sit right under
the table. The place to fill next is scrolled clear of them.

Of both languages, the language alone, and the language with the English
behind the hint: both, because إنتَ and إنتِ are one word without their
marks. So the pronoun is never shown bare. A mistake is crossed out in its
own row rather than on a line under it, which made the table grow. Long
verdicts wrap (`.at-shout.long`); the one-line rule stays for the rest.

## The app icon's loops fill it, and its files have new names (0.867)

The Android icon's drawing reached 25% of the width from the centre, where
a phone's crop leaves 40% clear; it now reaches 39%, so one 512px file
serves as both the plain and the maskable icon. The lines are the browser
tab's, a little thicker, without the dot. The owner chose it over the same
loops thin, filled loops, a speech bubble and a letter M, and the dark
green over the app's dark blue, white and the button green.

The files are `app-icon-*.png`, drawn from `docs/app-icon.svg`. The names
had to change: Chrome takes an icon's address as never changing and does
not look again at one it knows. The next change of drawing needs new names
too, and each name goes in `RESERVED_SLUGS`.

## The earlier icon back, with a BETA foot on the beta app (0.868)

The owner saw 0.867's bolder icon on a phone and preferred the one before,
so its files are back unchanged, under their old names: the main app never
had 0.867, and sees no change at all. The beta app has its own four files,
`icon-beta-*.png`, the same drawings with a yellow foot.

Which app is being built is read from the host (`isBeta` in
`scripts/version.mjs`: the environment or the branch is called beta), not
from a file on the branch, because beta is merged into main and the band
would go with it. A build anywhere else gets the plain icon. On Android the
word sits inside the circle a phone may crop to. The browser tab's icon and
the app's name are the same in both.

## Every blank changes each time, and Improve asks for two (0.869)

A card with blanks has one progress and is learnt after about four right
answers. Walked as an odometer, those four held one word in the second
blank, so a card with two blanks was learnt on a quarter of what it was
for. `valuesForTurn` now moves every blank each turn. The walk has to stay
a permutation of all the combinations, the same for the same count:
`speakerTurn` changes who speaks after a full round, and the teacher's list
is read off the same walk. Moving all the blanks together repeats early
when their lengths share a factor, so the later one is pushed on by one
each time they come back to where they began. A count part-way round now
names another combination, so one may be met twice before the round ends;
converting the counts was not worth that.

**Improve asks for two blanks, then one, then none** (the owner's 20a). In
a trial with eight words, three such cards gave as good a score as twelve
plain sentences. About six sentences a card, since four are met before it
is learnt. What agrees is listed once and written agreed in `makes`; a noun
with no gender makes no sentence there, so its gender can be suggested,
only where none is written.

**The editor says it, and does not warn** (21a, 22b). The line appears with
the second blank. A card that makes many sentences only shows the number:
the owner did not want a warning.

## A verb's table is shown once, and again after two mistakes running (0.871)

The owner met "Put each form beside its person" and "See how this verb
changes" in one session and asked whether the first should wait for the
second. It does, per tense, and held in every simulated session. But the
table was an ordinary level-one question, so it came back for review; and a
tense is capped for nearly its whole climb (`capOf`), which deals it every
level up to the cap, so 0.833's "working level only" never stopped it. In a
replay about four tables in five were repeats.

**What changed.** Once got, `vpattern` leaves the tense's ladder
(`withoutGotTable`, in `laddered` and the two gates that read the keys
themselves). `slips` on its record counts mistakes running on any question
of the tense, and stays at two until the table is got again: a missed
question is re-asked until right in the same sitting, so a count that fell
back would never survive to the next one. At two, the next session deals
that tense its table alone (`planOf`), with the usual "Who is it?" after it.
Questions already in the session stay. Catch up and Weak spots do not bring
the table back. Attached pronouns, whose table is not a tense, are as before.

**Choices the owner made.** Of: only when struggling with that tense; never;
when struggling and never in a session with "Put each form beside its
person"; as it was. The first.

## A verb's other tenses are practised in examples too (0.872)

Asked what to improve about verbs, the owner chose using them in sentences.
On the running app, a sentence with a verb blank is not asked until the
whole tense is cleared, and then only as a sentence to translate; the
subjunctive alone had examples from the start. The owner chose, on a page:

- **5a, 8c** the present, past and command take examples on the verb's card,
  written by hand. Every one is optional.
- **6b** the pronoun is always written.
- **7a** once two tenses are known the wrong answers mix them.
- **9b** a finished tense does not reopen.
- **10a** one blank beside the verb, for a thing or a place, filled only
  with words the learner knows.

**A field of its own.** `tenseExamples`, not more `examples`: an older build
reads `examples` as the subjunctive's and would ask the present inside
them. The server keeps the field when a save says nothing about it, so an
older editor cannot take the sentences off a card.

**The English is the table's.** These rows have an English for each person,
so the sentence uses it, with its subject written apart, rather than being
built from the bare verb. Where the table says it two ways (*writes*, *is
writing*), the one the teacher used is kept as `alt`.

**A command has no pronoun**, against 6b's letter: it isn't said with one.
Its English names whom it is said to, or its forms could not be told apart.

**The mixing is in the gap only** (`ctx2pick`). In "what does this mean" the
other tense would be a sentence nobody taught, and a time word in the
example would make nonsense of it. Never the command or the subjunctive.

**A blank's word is part of the context's id** (`withWordIn`), so the word
stays put between question and answer, and the same sentence can be found
for the other persons. The words follow the rule a sentence's blank does.
The bundle a learner downloads includes the pronouns and the blank's words,
as it does for a sentence that asks for them.

**Finished** is every person right on the top level with no example ever
asked (`finishedWithoutExamples`). Read from the states, so nothing had to
be stored or migrated.

## A sentence with or without its pronoun (0.873)

Two reports of لازم نشرب marked wrong for احنا لازم نشرب. The owner chose to
accept it and show the whole sentence, and asked that it be language
agnostic and only where leaving the pronoun out is grammatical.

**Who decides.** `Lang.dropsSubject` in the pack; absent means never. The
engine (`src/dropped-pronoun.ts`) knows no language. A pronoun is what the
Pronouns screen says one is, by person, with the pack's common spellings
beside it for a learner without those cards.

**When it is spare.** The sentence opens with it, the English opens with the
same person, and the verb says who. The verb is read from the learner's own
verb cards. Arabic may also go by the English (`byMeaning`): any verb but
*am / is / are*. Hebrew may not: its present does not show the person and
the English does not say which tense the Hebrew is in, so without a card
the answer stays wrong. Too strict there rather than wrong.

**Both ways round.** A card without the pronoun takes one put in, since the
complaint was that the app wanted it at some times and not at others. A
*you* put in must match a verb on a card: the English does not say which.

**The line about other answers** goes wherever the form is named, not only
where the other card's gender differs (the owner's 3a): a card with no
gender would have kept both lines. Another card's answer is asked again
unmarked, so the cost is one try.

## Modules sort by the score on their tile (0.874)

The Modules tab's Sort panel gained Quality score. It orders by exactly
what the tile shows, so a module whose tile shows no score (only words so
far) has none to be ordered by, and goes last whichever way the list runs.
At the top of "Lowest first" it would read as the worst module, when it is
only an unfinished one, and would push the ones to improve down the list.

## A climbed word goes on being heard (0.878)

From a review of the teaching method against published research. A climbed
word is asked its top level alone (0.453), which is writing, so it was
hardly heard again: in the simulation half of Cleared words had gone 55
days without a listening question. Three of the owner's choices, together.

**The recording plays once an answer is checked** (1a). Under the answer
and not in Learn more, at the ordinary speed, after the answer's own short
sound. Not after a listening question, whose player is still on screen, nor
under a grid or a whole tense. `settings.hearAfter`, absent meaning on.

**Every third review by ear** (2a). `earTurn` in the scheduler: two reviews
in writing, then one of *Listen → English* in the writing question's place
(`standsFor` on the question). Learnt is earned by writing alone, so none is
given before the two passes. Heard and right, the writing question is put
off by the gap it already had: knowing a word by ear does not show it can
be written, so the gap does not grow. Heard and wrong, it stays due, and
the miss is the listening question's own; two running take the word back to
level one, as a slip on that level does anywhere. Not for a course that
hides English, since the question is answered in it.

A word Learnt before this has no `heardAt`, and starts at a point of the
round set by its count of right answers. Starting them all at "now by ear"
would have made a large collection's reviews listening for weeks.

**Voices take turns** (3a). `src/takes.ts`: by person where the teacher said
who is speaking, so three takes of one person are one turn of two. It turns
on a right answer, so a missed question comes back in the same voice. The
cost was put to the owner: a take a teacher recorded over and left on the
card is heard too.

## A look at the harakat is free until Cleared (0.879)

The owner's 8a, from the teaching review. Since 0.608 putting a word's
marks back made a right answer a near miss, from the second level on. A
near miss does not count towards the two in a row that open a level, so a
learner who looked was held back, and one who guessed was not. Help that
fades as a word is learnt does better than help that is charged for from the
start, so the charge now begins when the word is Cleared (`marksFree`),
read off the form the question is scheduled on, a sentence by its own card.
In a grid the first word decides; a Cleared word is not dealt into one.

The other hints (transliteration, a meaning behind a tap, a word from
another module) cost what they did: each hands over part of the answer.

## The letters that change stand out in a verb's table (0.879)

The owner's 7c, and a change of mind: until now nothing in "See how this
verb changes" was coloured, on the ground that the table is the pattern.
A line of explanation (7a, 7b) was offered and not chosen: someone would
have to write it for every tense.

`src/changing-letters.ts` finds the longest run of letters all the persons
share, in order, and in the fewest pieces; the rest is coloured. It knows no
language. Vowel marks are not compared, since a letter's mark shifts for
reasons that say nothing about the person. Fewer than two shared letters
colours nothing. Letters that join are cut with a zero-width joiner on each
side, because a browser may not join across two colours. "Read the forms"
stays plain: there the word is to be read whole.

## Words are said out loud, and move nothing (0.880)

The owner's 4a, from the teaching review: nothing in the app asked a learner
to speak. Recording and comparing (4b) needs the microphone, and a phone
judging Palestinian Arabic (4c) would be wrong too often.

**It is not one of a card's exercises.** `sayit` is defined in EX and left
out of TYPES, as `dlgread` is, so no ladder, standing, offer or teacher's
list knows of it. People judge themselves kindly, so letting it count would
make Learnt mean less. It is in the day's count of questions, nothing more.

**Where it goes** (`src/say-aloud.ts`). On top of the session's length, as a
scene's read-through is, so no review is given up for it. Three questions or
more after the last one about that word, and never before one: hearing the
word gives its answer away. In regular, Ultimate and new-word sessions only;
Weak spots, Catch up and Get started each have one purpose.

**Which words.** Those that could be asked "Listen → English" here and now
and have their meaning learnt. That one test covers the recording being on
the device, the course's English switch and "can't listen right now".

"Can't speak now" lasts two hours, longer than listening's quarter of an
hour: earphones settle that one and nothing settles this.

## Finished texts are read again from Home (0.881)

The owner's 5a, from the teaching review: a text was read whole once and
then rarely again, though its words are by then known. Finished means every
line cleared (and, for a conversation, the whole of it too). A line since
slipped still counts by its passes, so a text does not come and go from
Home with one bad answer. Nothing new is stored. Home shows the three last
practised, the rest behind "Show all". A text with a song is not listed
twice: it is under Your songs.

## The quick round (0.881)

The owner's 6a. Speed is trained on Learnt words alone: hurrying a word
still being learnt trains guessing. So it moves no schedule, is in no count
of the day, and keeps one number, the best score (`settings.quickBest`),
on the account like any setting. A wrong tap costs the second it takes to
read the right meaning, which is enough to make guessing slower than
listening. Two words with one meaning are never both in it. The clock stops
while the app is out of sight. The deal is in `src/quick-round.ts`.

## Practice days, and one quiet reminder (0.882)

The owner's 9a, from the teaching review: of the ways to keep people
practising, the best supported is a plan the learner makes, tied to
something they already do. So the learner names days, a time and what it
follows, and hears it back in their own words. No streak and no count of
days kept, because the plan is theirs and missing one is not a failing.

**The push carries nothing.** It wakes the service worker, which shows words
left on the device when the reminder was saved. Nothing about anybody passes
through Apple's or Google's servers, and there is no payload to encrypt, so
the server still has no dependency. The price is that the notification
cannot say how many words are waiting (the mock-up said "12 words are
ready"): that is worked out on the device, not on the server.

The server makes its own key pair the first time and keeps it with the
data. Replacing it would silence every reminder already set.

The server calls only the addresses of the browsers' own push services: it
is given the address by whoever saves, and would otherwise call anywhere.

One device each. A late one goes for half an hour (a restart, a service
that was down) and not after. A device that is gone answers so, and is
forgotten. "Already practised" is the moment the app already tells the
server for the teacher's list, so practice done offline is not known, and a
reminder may come that day.

## A hold on Home opens the whole panel (0.877)

0.864 gave the hold Unpin alone, with Edit and Delete left to Focused
training. The owner asked for the same menu in both places, so there is one
panel in `SavedTiles` and `onHome` only decides how it is reached. A hold
by accident still changes nothing, and Delete asks.

On an emulated phone the click from lifting the finger landed on the panel
the hold had just opened, and pressed Unpin. `useHold` swallowed that click
only on the thing held. It is now caught at the window, once, until the next
press or 400ms after the finger lifts, so it covers every use of `useHold`.



## A timed session goes back to its misses before the clock does (0.885)

A miss goes to the back of the queue, and a timed queue is dealt at six
questions a minute. Anybody slower than ten seconds a question ran out of
time in front of their misses: in a simulation with one question in five
missed, 88% came back at eight seconds a question and none at twelve. The
owner chose the last part of the time over a fixed few questions later
(1a), and a button for the rest (2a).

**The switch is read off the learner, not the clock alone.** At each
Continue, `lastCall` compares the time left with the misses waiting times
this session's own average. Until then nothing moves, so the gap is as
long as the session allows. New misses count too, so it can go back to
them again, and someone who speeds up gets new questions after.

**Not a fixed gap.** Re-asking a few questions later was thrown away in
September because a struggling learner ground through the same first cards.
Here each miss costs one place, late on, after the new material. In the
simulation it also brought back more of them (72% against 66% at sixteen
seconds), with a longer gap.

**Three questions still stand between** a miss and its second asking. One
too fresh for that when time is up is what the button is for.

**The button's session is a new one with no clock**, and its questions are
no longer marked as second askings, so its score counts them. It carries
the timed session's recipe, so Keep going there means what it did before.

## A saved session's progress over time (0.886)

The owner asked for charts with custom sessions and chose, over three
rounds: a Progress row in the session's panel, stacked columns by days,
weeks or months, a sentence on top, flags at the big moments, the
hardest-won word, columns that grow in, and the percentage as a line of its
own. Not chosen: anything on the end screen, a dot for each card.

**Counts are written down, not card histories.** Nothing on a card says when
it moved, and `moves` is one tally for everything. A line per session and
day (`savedLog`) is five numbers, against a dated history on every form of
every card in a document with a size limit. The price: a session changed to
hold other cards keeps the old cards' columns, which is what "cards added"
says on the line. And there is nothing from before 0.886 to show.

**The percentage is the ring's** (12a), where a card part of the way counts
in part, so it does not equal Learnt over the number of cards. The owner was
shown both. The sentence counts cards fully learnt.

**Two charts, not two scales on one.** Cards and a percentage on one pair of
axes would cross wherever the scales happened to be set.

**One record for each set of cards on screen.** With a language or space
switched off, an Everything session is a different set of cards, so it is
filed under its own key (`savedKeyOf`); a new key takes the old record where
it held as many cards. Joining a second language does not empty the chart.

**Deleting and resetting date the record instead of removing it** (`since`),
or the next sync would hand the old one back. A flag whose moment came before
the history has no day, so it is not drawn.

## Naming a recording after it was made (0.887)

**27 December 2026** · `RecordingScreen`, `initialForms`, `seedCited` in
`src/card-editor.tsx`; `ClipList` in `src/shared.tsx`; `foldJoined`,
`citedWord` in `src/verbs.ts`; `WORD_FIELDS` in `src/meanings.ts`;
`src/pronouns-editor.tsx`; `tests/recording-names.test.mjs`

The owner asked to rename a recording afterwards, to add who is speaking.
A recording has no title of its own: its name is its take number and the
speaker in `voices` (0.629), so the pencil edits that and nothing new is
stored. It opens a sheet rather than reusing the "Who is speaking?" box
above, which is about the recordings still to be made.

`initialForms` copies the card's own word field by field and had never
copied `voices`, so every save after the first dropped them. The same gap
was closed wherever clips are moved from one form to another. `voices` is
also a word field now, so a name follows the recording to a card holding
the same word with another meaning, through the question already asked.

Numbers and times keep recordings as bare lists with nowhere for a name;
left alone until somebody asks.

## The word for a kind and the word for one share a card (0.888)

**28 December 2026** · `GENERAL`, `isGeneral` in `src/answers.ts`; `collective`, `KIND_COUNTS` in `src/languages.ts`; `progressName` in `src/cards.ts`; `nounKindOf`, `changeNounKind`, `putInFront`, `leadWith`, `NounKindRow` in `src/card-editor.tsx`; `tests/collective-nouns.test.mjs`

The owner wanted عنب (grapes) and عنبة (a grape) on one card. The boxes had
no place for عنب: put in Singular it is called singular and counted, and put
in Plural it is not what follows three.

**A value of number, as uncountable is.** `number: "general"`, for the same
reasons (0.672). Agreement takes it as a singular of its own gender, so عنب
زاكي and عنبة زاكية; counting skips it. The card is a collective one while
any form of it says so, and nothing else is stored. The cost: a card whose
general box is left empty is stored as an ordinary noun and opens as one.

**One choice of three, not a second tick.** Uncountable and collective
answer the same question, so they are asked once, by example: a book,
grapes, water. The pack's `collective` pair both offers the middle one and
is its example, so shared code holds no language's words. Never for a
person, whose two sides are a different thing.

**The general word is the first form**, because a hundred readers take the
first form for the card's word. But on a learner's device the first form
answers to the card's id, so putting عنب in front of عنبة would have handed
عنب everything learnt of عنبة. Handing schedules over on the device was
considered and dropped: a second device, or the shared copy, still holds
the old ones under the old name and the merge brings them back. So the
names say it instead. A form that gave up the front is called `word-…` and
keeps the card's id; one that took it is called `own-…` and keeps its own.
A name of any other shape in front is ignored, as before. A device still on
an older build reads عنب as the card's old word until it updates.

**Questions name the count and not the gender** on such a card, since عنب
and عنبة differing in gender says nothing a learner can use.

**Revisit if** a language makes the pair for people, or if teachers ask for
their two old cards to be joined for them.


## "Can't listen right now" puts an answer's recordings away (0.889)

**28 December 2026** · `answerRecs`, `listeningOff`, `typeAllowedNow` in `src/ArabicTrainer.tsx`; `tests/by-ear.test.mjs`

The window stopped listening questions and the recording that plays after an
answer, but the player stayed under every answer, to be pressed by mistake.
The owner asked for it to be hidden. `answerRecs` hands an answer no
recordings while the window lasts: the answer's player, a verb table's rows,
a conversation put in order, a text's song after its holes are filled.

**A form with a recording and no transliteration** has nothing left to check
a reading against, so "Read the forms" shows it and does not ask it, and is
not dealt where no form of the tense can be checked.

**Left as they were**: players over a conversation or text still being read,
which are the question's and never start alone; and the quick round and Your
songs, which are opened to listen. The window is still fifteen minutes.


## A written sentence says which "you" it is, by reading itself (0.891)

**28 December 2026** · `src/said-to.ts`, `saidTo` on a card, `ListenerRow` in `src/card-editor.tsx`; `tests/said-to.test.mjs`

Learners were marked wrong for the wrong *you* under an English that has only
one. A sentence made of blanks has said "Said to a woman" since 0.851; one
written out whole knew nothing about itself. Asking teachers to fill it in on
every card would have left all the existing ones silent, so the app reads the
verb against the verb tables on the learner's own cards, then the pronouns.
The teacher's pick beats both.

**It says nothing unless one person is left.** A form shared by *you* and
*she* counts only where the English has no *she*, and two forms spelt alike
are parted by their marks where those are written. A wrong line would cost
more than a missing one. It also means two learners can see different things
on one card, since it depends on which verbs each has; the editor tells the
teacher so, and picking settles it for everyone.

**An ending written two ways is one form here** (بتحبو, بتحبوا), through
`sameEnding` in the language's pack. That is for reading who a verb is about;
the marking of a learner's spelling is untouched.

**A verb's second meaning is accepted, not taught in sentences** (0.891). The
+ is beside each person's English because that is where the English is
stored. A sentence with the verb in a blank uses the first.

**A question's pronoun is accepted only with a verb to carry it.** "May I
have some water" is asked in Arabic with nobody in it, so an "I" in the
English of a request proves nothing (`LEAVES_VERB` in `dropped-pronoun.ts`).

**Revisit if** teachers find themselves picking "Said to" by hand often: the
verb is then missing from their cards, or the reading is too shy.


## "Can't listen right now" lasts the session, and covers scenes and songs (0.893)

**28 December 2026** · `listeningOff`, `withoutRecs`, `soundOff` in `src/ArabicTrainer.tsx`; `needsSound` in `src/languages.ts`

The owner still saw a play button in an answer after 0.889. Run in the built
app, three things showed one: the fifteen minutes running out mid-session,
which also brought autoplay back; the lines of a conversation or text, left
alone on purpose in 0.889; and the questions about a heard line of a song,
which play the song and so were never counted as listening questions.

**The session it is tapped in stays silent to its end** (`soundOff` on the
session), and the fifteen minutes still hold for whatever is started next.
Somebody who said they cannot listen has not changed their mind because a
clock ran out on a question. The cost: no way back to sound inside that
session but leaving it.

**`needsSound` is its own question, not a wider `isListening`**, which also
decides leads, speeds and turns by ear from a card's own recordings, and a
song line has none.

**This replaces** "left as they were" in the 0.889 entry for conversations
and texts in a session. The quick round and Your songs are still opened to
listen and keep their players.


## The word for a kind is named even where it is heard or read (0.894)

**28 December 2026** · `kindNamed` in `src/ArabicTrainer.tsx`, `spelledGrammar` in `src/languages.ts`; `tests/collective-nouns.test.mjs`

A learner heard ليمون, wrote "Lemon" and reported there was no way to know
it was plural. The rule had been that a prompt showing the word never names
its form, since that gives part of the answer away. The owner was shown that
cost and chose to name it here, over keeping the question bare and explaining
the near miss afterwards. So the general word says "in general" when its
English is to be written. The word for one does not: "just one" is its whole
answer. "Lemon" is still a near miss.

**How many is tried before the gender** when a form is named by the fewest
things that tell it apart. ليمون beside ليمونة was "masculine", which is true
and not what the learner had missed. Where both are needed, the gender is
still said first.

**Revisit if** learners write the singular under "in general" anyway, or take
an untagged question to mean just one.

## The person exercise grows to the room it has, and no further (0.895)

The owner asked for "Put each form beside its person" to be larger, so more
people can read it. Offered on a page as pictures of the real app: fill the
empty space (about 30% larger), much larger with the list scrolling, or the
tense in two parts. They chose the first (1a): all eight persons and the
tiles stay on one ordinary phone's screen, so the tense is still seen whole.
On a small phone the last rows are scrolled to, as Hebrew's already were.

Once checked the tiles are gone and there is room to grow again; they chose
that it stay the same size (2b), so nothing moves when Check is tapped.

"See how this verb changes" went the other way: everything there is a
quarter larger (3b), knowing that the last of eight persons then falls below
the edge. It is read, not worked in, so scrolling costs less. A text size
setting for the whole app was offered and put off (4a).

## An asking's count is held while its question is up (0.896)

`askedTurn` in `src/ArabicTrainer.tsx`; the "put away and brought back"
check in `tests/smoke.mjs`

Tiles are put in order by how many times the question has been asked, so the
order is new each time. Putting the app away saves the answer on screen
(0.831), which moves that count. "Fill the row" keeps what was placed by its
position among the tiles, so they were dealt again under a checked answer
and a right row was struck through. The count is now read once per question
on screen, as `voiceTurn` already was. Anything new that is ordered by an
asking's count should read it from there.

## A typed question is fitted by measuring, not by a second layout (0.897)

The owner's phone showed the answer box half behind the buttons with the
keyboard up. Android shrinks the window, so the compact layout kept for a
phone's keyboard had never applied there; and on an iPhone, where it did, it
made everything small even with room to spare and was still too tall at 320
pixels wide. Sliding the page up was offered too, and hides the Play button on
a small phone.

They chose fitting to the room left (1a): `typing-fit.ts` lays the question
out, measures, and gives up the least that will do: gaps, then the line above
the buttons, then sizes. "Can't listen right now" stays in words until then,
and becomes an icon only when space runs out (2a). It stands where the hint
does; no question typed after listening has a hint, so the two never meet. **If
one is ever given a hint, this needs deciding again.**

What it costs: each size under `data-fit` in index.css starts from the size
drawn elsewhere, so the two have to be changed together. The compact layout
(`kb-open`) stays for the report screens and for the text with holes, whose
box comes after the whole text and places itself.

## "Change the person" shows the task as two rows of the table (0.898)

The owner found the instruction split in two: "Write it for another person"
at the top, and who to write it for in small green type under the word. Eight
rewordings and placements over two rounds were turned down, with the request
to make the exercise easy to understand rather than better worded.

A learner has just filled in this same tense in "Put each form beside its
person", so the question is now two rows of it, one filled in and one whose
place is the answer box (4a). Offered beside it: a pair of sentences, the
meaning with the form as a clue, and a described situation ("say it to a
man"). A solved example the first time, or a line of one, was offered too and
turned down (5c): the layout is to explain itself. **If learners still ask
what to do, the solved example is the next thing to try, not another
wording.**

They had also asked for "You (f) understand" over a plain "You understand"
(2a). The person's name beside the form says that now, so what stands over
the rows is the word itself: the verb card's name, or what the noun means.
Only a verb card with no name shows the form's meaning, with its person.

What it costs: the box is about 60% of its old width. Its type matches the
form above it rather than the 40px of other boxes, and under 380 pixels wide
the pronoun goes under the person; a nine-letter form fits at 320. The answer
box is a grid row, so its input is still the one every typed question uses,
and typing-fit.ts needed nothing.

## Learners say how they like to learn, and are asked (0.899)

`src/learn-ways.ts`, `src/learn-ways-screen.tsx`

The owner wanted onboarding questions that decide how much translation and
transliteration somebody is given. Settled over six rounds of a page:

- **It is a liking, not a level.** The answers never say "beginner" or "I can
  read already": people like or dislike a way of learning whatever they know.
  The examples stand in the question, and no answer carries a description.
- **Latin letters have three answers, English two.** Little English follows a
  course's "Little translation": English goes from a step only where the card
  has something else there. It does not hide meanings after an answer.
- **Vietnamese is asked about its pronunciation notes instead** (20b), which
  are not a transliteration but stand in the same places.
- **One answer covers every language** (9a), and where learner and course
  differ, whichever asks for less holds (10a).
- **Skipping is an answer to the asking, not to the question**: it is kept as
  asked, and the mix stays as it was.
- **A form is never left with fewer than two exercises by a preference.** A
  liking should not make a card harder to learn or impossible to finish.
- **Nobody's progress falls** (11a), by the same reading of standing that a
  course's switches use, on once an answer has ever been less than the most.
  An exercise that comes back is asked again in reviews.
- A teacher's trial ignores the teacher's own answers: it shows the course.

The questions wait until the server has been heard from, so a second device
does not ask again what the first was told.

## A play button says "Loading" only when there is a wait (0.900)

`AudioPrompt` said "Loading" the moment it was tapped. A clip kept on the
phone comes back in a frame or two, so what a learner saw was a flash, and on
the small button under an answer, which carries only an icon, a pill growing
from 44 to 100 pixels and back for one frame. The word now waits 400ms, and
the small button never says it: its icon pulses, so its size never changes.

## The four pictures are measured to the room, not to a share of the screen (0.901)

"Listen, then choose the picture" held all four pictures to a third of the
screen's height and 240px, so a phone with half its screen empty showed them
at 115px each, and one on its side still had them behind the buttons. The
owner asked for them larger, still adapting, and hiding nothing.

`picture-fit.ts` measures from the Play button to the bar and fills it, two
to a row or four, whichever makes each larger. It borrows `--fit-gap` from
typing-fit.ts to close the gaps above, but only while a picture would be
under 160px: a laptop could gain a little that way too, and its question
would sit differently from every other for no real benefit. They stop at
275px, past which larger is only further apart.

Answered, they shrink to the size they always did rather than to half of the
new one: a wrong answer shows the right picture under them, and that has to
fit too. The prompt picture of the other picture questions is unchanged; it
shares its screen with an answer box and a keyboard.

## Every recording is played at one level, and none is changed (0.902)

The owner asked for recordings to play at roughly the same level, and for a
cap so that none can be too loud. `even-loudness.ts` evens each one as it is
played: decoded, the voice in it measured (BS.1770 weighting, over the parts
somebody is speaking in), turned to one level, its peaks held by a limiter.

- **On playing, not on saving.** It reaches every recording already made, and
  what is stored stays the original, so the level can be changed or dropped.
- **Everywhere a card's recording plays** (1a), teachers' screens too: they
  hear what learners hear. Both ways to a playable address, `clipUrl` on a
  learner's device and `serverClipUrl` on a teacher's, go through it.
- **A quiet one goes all the way up** (2a), noise and all; there is no limit
  short of the level. One with no voice in it is only ever turned down.
- **The teacher is not told a recording is very quiet** (3b).
- **Songs are left as made** (4a).
- **It is played as a WAV file made in memory.** An iPhone ignores an audio
  element's `volume`, and Web Audio is silenced by its ring switch, where a
  recording is not.

One a device cannot decode plays as it was made, outside the cap: the other
choice was not to play it. The last dozen are kept in memory, so hearing one
again costs nothing.

## The learning questions look like the rest of the app (0.903)

The owner found the first version unfinished: no title, and buttons under
the text instead of at the foot. Settled on three more rounds of the page:
the title in a screen's bar (23a, 24a), Continue alone in the foot an exercise
has, with Skip as text above it (25b), and the answers as an exercise's
choices (26a) with an icon each.

**The icons show what the learner will see, not how they feel** (28a): Aa, the
hint button's question mark, a letter of the language (`ownLetter`), and EN as
teachers know it. Thumbs and emoji were turned down. "As little English as
possible" has the language's letter too (30a), not a second EN.

The owner also wanted it said that Latin letters are only a helper, since the
question could be read as offering a course in them (27a, 29a).

Settings keeps its circles and has no icons, like every other choice there.

## The learning questions name their languages (0.904)

Someone learning Arabic and Vietnamese was asked three questions, one about
only their Arabic, one about only their Vietnamese and one about both, with
nothing saying so. A line above the question names them (31a), rather than the
question itself, which grew to three lines, or the note under the answers,
which is read too late.

Only languages the learner studies are named (32a), though the answer also
covers one they start later: "For Arabic and Hebrew" would puzzle somebody
who has never opened Hebrew. It takes the place of the course's title, shown
since 0.899 when a new course brought a question.

## The English question explains itself with two sample questions (0.905)

"Going between Arabic and English, like مرحبا → hello or thanks → شكرا" was
not clear to the owner: it did not say what a learner does, and an arrow
beside Arabic reads either way. They chose two sample questions (33b) over
"Translating to and from English", knowing the exercises do not use exactly
those words.

## The learning questions say it once (0.906)

A title, a line naming the language, the question, a paragraph, the answers
and a note in small type: the owner found it too much to scan. Everything
worth keeping went into fewer places: the language into the question (34b,
over the line above it from 0.904), the helper promise into the examples'
line, the count into a session's progress bar (35b, over the title bar from
0.903), and "change it later in Settings" beside Skip (36a). Settings keeps
its line and its fuller explanation, since there the questions stand together
with nothing else to explain them.

Several languages are each named (38a), at the cost of a third line with
three, rather than "all your languages": the questions before it name theirs.

**Back sits beside Continue** (37b) and the phone's back does the same. The
answers are held apart and put together at the end, so an answer changed on
the way back leaves no trace, `moved` included. Skip puts aside the question
on screen and those after it, whatever was tapped on them.

The pronunciation notes line shows the note, then its word and what it means
(39a). A Vietnamese example in the English line is bold; a script of its own
already stands out.

## The said-to line is not repeated by the blank's own tag (0.907)

"Your name: you (masculine)" and "Said to a man" stood one above the other,
under the question and under the answer. The owner kept the second (1a, over
"To a man" and "Masculine") in both places (2a, over no note at all under the
answer). The two came from different releases: the tag names a word whose
English is shared, the line (0.851) names who a sentence is addressed to.

`lentTags` is now told what the line says and leaves that out: the person of
a table's cell, the gender and number of a "your" written as plain forms, and
the form an adjective took from a pronoun beside it. The tense is not in the
line, so it is still named. An adjective about something else is still named.

## One recording screen, and a name on every recording (0.908)

**29 December 2026** · `RecordingScreen` in `src/card-editor.tsx`, `src/numbers/schema.ts`

The owner reported for the second time that a recording could not be named,
this time on numbers, and asked that every place asking for a recording has
the same layout and takes the name.

- **`voices` is required on `RecordingScreen`.** It was optional, so the
  numbers screen could leave it out and quietly show a lesser screen. The
  type check now refuses a caller with nowhere to keep names.
- **`QuickRecord` is gone.** It recorded one take in a row of Add cards
  (16a), with no name, slow take or file. The newer ask replaces 16a.
  `tests/recording-names.test.mjs` fails if a second microphone is written.
- **A system keeps one map of names, not one per word**: a recording is
  named by its hash, which moves between boxes (`tidyHundreds`,
  `keepOneWord`) without its name having to follow it. `withVoices` drops
  the names of recordings the system no longer holds.
- **`slowAudio` beside `audio` on a lexeme.** The screen always offered a
  slow take and the numbers editor threw it away. Kept apart so an older
  build still plays the ordinary one. A time joined from two recordings
  plays only ordinary ones.
- The song of a text is a file, not a recording of a word, and keeps its own
  field.

## Eastern Arabic figures: a gap, not a mark (0.910)

**29 December 2026** · `numerals` on the Arabic pack, `grouped` in `src/numbers/range.ts`, `.at-own` in `src/index.css`

The owner sent ١٬٠٠٠ · 1,000 from a phone, small and with the thousands mark
sitting low like a comma. The character was the right one (U+066C); fonts
draw it high or low, and specialists have argued for both.

**The mark is a standard nobody much follows in print.** Palestinian
schoolbooks, Omani budgets and Egyptian prices write ١٠٠٠ with nothing;
Lebanese banknotes do it both ways; a Palestinian grade 4 pack leaves gaps
to help children read. So: nothing up to four figures, a gap from five (5a,
over nothing at all, the mark high, and the mark low).

**The gap is U+00A0, a no-break space, and has to be one.** Bidi treats it
as a separator inside a number. U+202F, the narrow one, does the same but
vanished among zeros: ٠٠٠ ٠٠٠ read as six dots in a row. `.at-own` widens
it a little more. An ordinary space between two groups of these figures puts the
groups in the wrong order, in an English line as well.

**Figures have a style of their own, `.at-own`.** They were set as English,
at English's size and in whatever face the phone fell back to. They take
the script's face and a larger size than a word, since they fill less of
their box. Over an Arabic numeral, not beside it (1a), so a long one never
breaks across the two.

**Commas go into the English at the screen, not at the source.** A
sentence's review is filed under its words (`sentenceKey`), so `renderAsk`
stays plain and `fillForm` puts commas in only when `cased`. Done at the
source, every reviewed sentence with a number of four figures would have
lost its review.

## A form is named only where the question leaves it open (0.911)

**30 December 2026** · `src/form-notes.ts`, `src/said-to.ts`

The owner asked for every exercise to be reviewed: the gender was too often
missing where it was needed, or shown where it was not. The rule: a note only
where the learner could not otherwise know which word is wanted; only what
the question leaves open, be it English, a picture or a recording; never what
can already be seen or heard. The choices, by the numbers on the page:

- **1a, 4a: gaps name the form.** In a conversation the gap is only a word,
  so whichever of the learner's cards holds it says what it is.
- **2a: "Said by a woman" and "Said to a woman" on written sentences**, read
  from a word that changes with the person. It is looked for in the English,
  right after "I'm" or "are you", because "I have a new car" has a feminine
  *new* that says nothing of the speaker. A wrong line is worse than none.
- **3a, 13b: "You wrote the masculine"**, with no second try. "One letter
  out" pointed at spelling. Over "Feminine, not masculine", which was
  recommended.
- **5a: descriptions are left as they are.**
- **6: nothing under the answer; Learn more has it**, and only where the
  English or picture does not say it. This also moves the "Said to…" line of
  0.907 from under the answer.
- **7a: only what is open.** A picture no longer says how many, which 0.660
  had brought back for a lemon; a card can now say its word is for the kind,
  and there the count stays, as it does where two counts share a picture.
- **8a, 9a:** among options, only beside another form of the word; in a gap,
  not where *he*, *she* or a noun before it settles the gender. A pronoun's
  vowel alone does not count, since the learner may not be shown it.
- **10a, 11a, 12a:** a verb in a gap is whoever the sentence says; "Write the
  missing form" does not repeat its person; "Your name" says "Said to a man".

## Voices and accents live on the space, not on the cards (0.912)

A recording's speaker was already a name kept beside it, in every form,
line, number and time that holds one. Accents could have gone the same way.
Instead a space keeps one small register by language (`voices` on its
document): the accents, the people with their usual accent and the names they
went by, and the few recordings whose accent is not their speaker's, by the
recording's hash. Names on cards are never rewritten; they are read through
the register wherever they are shown.

What it buys: renaming a person or an accent is one write, reaches cards
other teachers own, and can't clash with somebody editing a card. Every
place that already carried a name (merging, exports, personal copies) needed
no new field. What it costs: a card copied to another space arrives with its
name and without its accent, and a rename can't be undone by editing a card.

A learner's device is told only which recordings are in which accent, by the
first sixteen letters of their hash. The learner's choice keeps the accent's
name beside its id, so one accent written in two spaces is one choice.

The silence round a voice is cut when a recording is played, beside the
evening out of its loudness, and the stored file is untouched: it reaches
everything recorded before, and a margin that turns out wrong is changed in
one place. A recording a device can't decode plays whole, as made.

## A recording made in a run goes live on its own (0.913)

Recording forty words one after another could have saved forty cards the way
the card screen does: into each card's unpublished changes, to be published
after. Forty cards to publish for sound alone is the work the run was meant
to save, and publishing them would send whatever else was waiting on each. So
a run sends one recording and the word it is of (`record-card`), and the
server puts it both on the card students have and in its unpublished
changes. The word is found by what it says, not only by its place, because
another teacher may have added a form meanwhile.

The cost: a poor take is heard by students until it is made again. It is
played back to whoever made it before the next word comes, and Back returns
to it.

A card is counted by what a student could hear: each form that is asked, each
accepted answer, each line. Not a sentence with a blank, nor a line that is
another card's sentence, which would be counted twice.

## Recording through a link with no account (0.914)

The app's first door that asks for no key and takes something in, so it is
narrow. A link names one module and answers with its words and the names of
the space and of whoever made it, never people, courses or progress. What
comes in must be audio, no bigger than any recording, and match its own
hash; a link holds at most four hundred waiting, and closes after thirty days
unless somebody closes it before.

What comes in waits under keys of its own, not among the space's recordings,
until a teacher keeps it. Kept, it goes onto its card the way a run's does
(`record-card`); refused, it is deleted. So nothing that reads recordings, on
a device or on the server, could play one nobody has heard.

Waiting recordings are in no backup: they are work on its way, and backing
them up would have meant a new kind in every part of restoring. Deleting a
space deletes them.

## A form's tile holds the room for its buttons from the start (0.917)

Uncovering a form in "Read the forms" added a row of buttons under it, and
a player where it had a recording: a tile of 86px became 127, or 183, and
every form below moved. The owner asked for tiles that keep their height,
and chose the marking buttons under the English, where there was empty
space (1a, over a tick and a cross, buttons at the foot of the screen, or
"Misread" alone), with "Read it right" kept in full; and the recording
joined to how the form is said (2a, over a round button beside the word,
which ran into "Misread" on a small phone).

Both are laid out from the start and only unseen, rather than fitted into a
fixed height: long English, a slow take or a wide form still takes the
lines it needs, but takes them before anything is tapped. The cost is that
such a tile is taller while it is still covered. The lines of a
conversation, which also grow when tapped, were left as they are (3a): the
growth is a line of text, and room for it would double every line.

## Who a sentence is said to stands in for its gender (0.918)

A sentence card with a man's and a woman's form got two notes: the form's own
gender, from the card's grammar, and "Said to a woman", read off the sentence.
Of the two the owner had already kept the second for words in blanks (0.907),
so a whole sentence now does the same (`openBesideSaid`). The gender is
dropped only for forms that line tells this one from. Two forms said to the
same person, as a man's and a woman's "I love you" are, still name it.

## A grid of recorded numbers is filled from any number met (0.919)

A grid takes its company from words with that grid open and already begun,
which leaves out a number that has climbed past level two, or has only been
met at level one. Few numbers are recorded, so the grids of figures came out
at three, with five numerals to choose from. The owner chose to fill them to
five with any recorded number met (1a, over more numerals beside three
recordings, or leaving it).

Numbers working the level still come first; the others only take places left
over. They are marked like any tile, so two misses running on a number
already learnt send it back, as they would anywhere. The grids of words are
filled as before: words are many, and the question was about numbers.

## The note that settles the answer is nearly the instruction's size (0.920)

"Said to a woman" stood at 13px under a 28px question, and the owner asked
for it, and every note like it, to be larger. All of them are one style
(`.at-asktag`), so they moved together to 18px, one under the instruction's
19: overlooking the note costs the answer. Two lines about the marks shared
that style and stay small (`tip`), since nothing depends on them. The tags on
matching tiles went from 12px to 14, the size of a meaning on a phone's tile,
and "Which form it is" in Learn more from 14px to 17.
Above a keyboard the note gives up to 3px with the rest (`--fit-size`).

## The rules of progress are few, and in one file (0.924)

The owner felt stuck on the same exercises. No answer was ever lost: cards
were waiting on things that could not happen. A level needed every exercise
right once, so a module's last words waited for a matching grid that needs
three words on their level; a conversation counted its reply lines and never
asked them, a line having one exercise where two were wanted; and a tense
waiting on one person had its reviews drift months apart.

The owner chose each rule from a page of options, asking for few and simple
ones: two right answers a level in any exercise (over four, which halved the
pace for numbers in the simulation); one rule for every card with several
forms, each right once a level and the card climbing as one (over a rule for
verbs alone); two wrong in a row back one level (over starting the level
again); slips counting neither way; two later days on any top question. They
are in `src/progress-rules.ts` alone, with a test that states each, because
the owner asked that other work not be able to change one by accident.

**What it costs.** A word can climb without meeting every exercise it has: in
twenty simulated days about one in three of a noun's lower-level questions
was never asked. A form further on than its siblings waits for them. And two
passes on two questions of one level no longer both have to be made.

**A level is read as a whole, off its freshest count**, rather than question
by question. That is what lets an exercise never asked hold nothing back
without writing records for questions nobody answered, which a sync would
have dropped.

**A climbing question is always due** (`dueWhile`), and the first review is a
day after the last level (`setReviews`), whatever gap it had. Without it 4 of
20 verbs were learnt in 60 simulated days; with it, all of them in 25.

**Simulated**, a learner who forgets, two sessions a day, 20 days: 30 nouns,
all learnt (18 before); 20 adjectives, all (10 before); 8 conversations, all
(none before). Measured before release, not in the test suite.

## Who is talking to whom is part of the question (0.925)

Vietnamese has no one word for "I" or "you": *em* and *anh*, *cháu* and
*bà*, chosen by age and sex, and always as two halves of one choice. The app
had treated that as a form of a phrase, with boxes for a younger person, a
peer and an elder. That says nothing about who is speaking, asks the teacher
to type every phrase three times, and leaves "I thank you" with no right
answer.

**A pair is one card, not two words.** *Em* alone has no meaning to ask: it
is "I" to an older man and "you" from him. So the card is the pair with whom
it is said to, both blanks are filled from the same one (`pairedWith`,
`combosIn`), and it is never asked to be typed from English.

**But it is recorded a word at a time (0.964).** One recording for the pair
only followed from its being one card, and the owner asked why. A learner
hears which word is which, and *em* is said once rather than in every pair.
Each card holds a copy of its two words' recordings (`wordClips`) instead of
the word having a card of its own: a student with one group needs nothing
from the others, and nothing new has to travel. What keeps the copies alike
is the two places that write one, the People screen and `recordWord` on the
server. The cost is that a word recorded in one group saves cards of others.
A recording made of both words stays in `clips` and plays until both words
have theirs; it cannot be cut in two.

**The words came filled in until 0.929.** The reason was that who says what
to whom is what a teacher would have to look up or argue about. The owner
asked for empty boxes, since no other word set is filled in. The rows still
say who is meant, so what is left to write is the words; a set already saved
keeps them. An empty row is never "left off": it is a gap, as in Numbers. A
pair switched off keeps its recordings and progress.

**The learner is asked which words, not what they are.** The question says
that the words differ for men and women and names neither *anh* nor *chị*,
which a beginner has not met. Unanswered, nobody is assumed: the
pairs of both are asked, and the line says who is speaking.

**You are yourself when you write and anyone when you read or listen**, since
a learner hears both sides of a conversation and says one.

**The pairs open in steps** (`quietPeople`), as plurals wait for singulars.
A sentence is asked only of the pairs that are open, so it is met again as
new ones come. The cost: a sentence with "I" and "you" cannot be learnt in
all its pairs until the ladder is.

**A tile is never one some speakers would accept** (`also` on a row): *bác*
is not offered as a wrong answer where *cô* is right.

**The three old forms are no longer offered** (`onlyKept`) but a card that
has them is still asked, since removing a teacher's words was not the ask.

**In a conversation the two people are one choice (0.926).** Each blank used
to be a character of its own, so an open "I" gave both speakers one word. The
two blanks are now the couple, drawn once, and turned round for whoever
answers. The answer has to be a pair the teacher has, not one worked out
from the first: every line shown is a sentence they could read and approve,
and what is said back to *bác* or *ông* is a choice (*cháu*, *con*, *em*).
The cost is that a pair with no answer sits out of conversations. A third
speaker answers as the second does, since a scene says nothing of who is
older than whom.

**A group of the people is put in a module by itself (0.928).** The owner
asked for People to work as Numbers does. The groups are the steps of the
ladder, read off each card's row, so nothing new is stored on a module and
a set saved whole is simply in it five times over. A pair of the teacher's
own keeps its group in its id (`ownPairId`), since that is the one thing its
card is sure to keep. Putting a group in saves it if it was not, as a range
of the numbers goes in before it is written; the cost of a Save for each
group is that the whole set can no longer be saved in one tap. A module
still holds one teacher's people: adding a group takes out another's.

**The groups are the pairs by age, with the third person apart (0.929).**
The owner asked how the groups compare with teaching elsewhere. Four
beginners' courses were looked at (one only by its contents page): the
choice is explained by age, sex and standing, no two share an order, and one
covers *he* and *she* apart from *I* and *you*. In the age groups, *anh ấy* could not wait for a
later unit than *em · anh*. So *we* and *they* are third (they need no other
word), and *he* and *she* sixth, after the words they are made of and before
the family's, which none of them use. A group for the teacher (*em · thầy*)
was offered, since three of the four begin with it, and the owner left it
out. A teacher's own pair keeps its group by a letter rather than a number,
so the order can change again; the numbers 0.928 wrote are still read.

**A row of the people is taught if its words are written (0.961).** The
owner asked for the checkbox beside each row to go. It had been the only way
to stop teaching a row once saved, so clearing its words now does that. The
card is kept and switched off (`isPersonOff`) as unticking did, rather than
deleted, so its recordings and progress are there if the same words come
back. Rows unticked before show empty and stay off: switching them on would
have put words in front of students that a teacher had taken away.

**Names are not matched to the speaker.** Nothing on a Vietnamese name says
man or woman, and many are both. The teacher's list already asks about each
sentence with each name, and a scene is only filled with lines they approved.

## The gender is named when the word's other gender is on another card (0.927)

The form tag ("masculine") was worked out from the asked card's own forms
only. With حبيبي and حبيبتي on two cards, neither had a form to be told
from, so `clueFor` spoke instead: "More than one answer for this — not
حبيبتي". The owner asked for the gender. `genderAmong`
(`src/form-notes.ts`) reads it off the form, else off the same word on the
other card, else off the spelling (`Lang.feminine`: ة, and ت before an
ending), and `questionNote` shows it where the card's own forms gave no
tag. As since 0.873, a note there silences the "not …" line.

It looks at every form of the other cards with the meaning
(`sameMeaningForms`), not at `siblingsOf`, which keeps the first form of
each card and so missed a second one.

Two nouns that are things and share no word (سيارة, أوتوموبيل) keep "not
…": their genders differ, but that is grammar to recall and not which word
is wanted. A teacher's own clue still comes first, and nothing is added
where "Said to a woman" has said it. The other card's answer is still
asked again unmarked.

## A duplicated card leaves its recordings behind (0.930)

"Add another meaning" (0.395) carries the recordings, because the word stays
the same. Duplicate is for making a different card out of this one, so its
words are expected to change, and a recording of the old words is worse than
none (the reason "Duplicate this form" leaves them too). The cost is
recording again where the words did not change.

The copy goes into the original's modules, unlike another meaning, and is
only a filled-in new card until it is saved. It can be saved untouched; the
note about a card that looks like it is not shown for the original, since
the teacher has just asked for the likeness.

## Open to strangers: what is read, stored and tried (0.931)

From the launch review of 31 December 2026 (the owner's 1a and 2a: fix the
whole list before opening, and keep the file store rather than move to a
database). It was measured first, on made-up sites.

**A request reads its own space.** Every list read every course and deck on
the site and dropped other spaces' ones. `readIndexHere` chooses by a map of
record to space kept in memory (`WHERE`), filled as records are read and
written. It narrows what is read and never decides what is shown: `inScope`
still does, from the record. It rests on one process serving the site, as
the store's locks already do. A cache of the records themselves was not
added: it would have to be right about every write, and reading twenty small
files is not what was slow.

**My space is cleared after the site answers**, and only for whoever is
written down as having some (`stamp:personal-owners`). It went through every
deck once per account, before listening: 16 seconds at 550 accounts, 60 at
1,100. A restore writes through `writeJson` and so is written down too.

**Different wrong answers are counted, not requests** (`server/limits.js`).
A class shares one address and a phone with a replaced key repeats it for
days; neither is guessing. The right code is refused too while waiting, or
the refusal would say which guess was right. The address is the first in
`x-forwarded-for`, which Railway's edge writes; its `X-Real-IP` was said by
their staff to be wrong behind the CDN.

**The sync door asks the courses store whether the token is an account's.**
This ends what `sync.js` still said of itself, that there are no accounts.
Reading and deleting are left open, since a token nobody has finds nothing.

**The nightly copy is read twice when put back**, once to check the whole of
it and once to write, instead of being held in memory. It is still sent in
one piece, which S3 takes up to 5 GB: sending in parts is wanted before the
stored material reaches that.

## A space's storage is counted off its cards (0.932)

The owner chose a limit with a meter, "but let's start with 50MB" (7a). The
limit is on the space, since that is what a teacher who signs up will have,
and no space has one until it is set, so nothing that exists is suddenly
full. (Since 0.954 every space has 50 MB unless told otherwise.)

It is counted from what the cards and number systems name at the moment of
asking. A running total would have needed every way a recording leaves a
card to remember to subtract. What that costs is reading a space's cards at
each upload, which a 50 MB space has few of. Uploads on no card yet are
noted for a day (`recentmedia:<org>`), or never saving the card would be a
way round it. The files of recordings no card names are not deleted, as
before: another space may use the same bytes.

**A space admin may delete a space they run alone.** The App admin's own
account is never deleted along with it: it is refused while they are in it.
Nights of the nightly copy still hold it for thirty days.

## Signing in by email (0.933)

The owner chose a six-digit code, with keys and links going on working (4a).

**A device signed in by code gets a key of its own**, beside the account's.
The account's key is stored only as a digest, so it cannot be handed out
again, and replacing it would sign out every other device. Ten at most, the
oldest going first, and a new key from an admin ends them all. Practice is
found through `syncToken`, as it is for sign-in links.

**An address written on an account is not its own until confirmed.** Two
people may write the same one; the first to type the code sent to it has it.
Signing in by email works only for a confirmed one, or somebody could open a
space under a stranger's address and wait for them to walk into it.

**A code is only good on the device that asked for it**, so nobody can use
up a stranger's five tries. The answer to asking is the same whether or not
an account has the address; the email itself says which. Opening a space
does say an address is taken, since the person has to be sent to sign in.

**No words a stranger typed go in an email**, not even their name.

A teacher who signs up is in at once and their space is closed to everyone
else until they confirm (5a). It has no key to save, so its account page
shows none.

## Counting, under-16s and reports (0.934)

**Counts are three numbers a day in one record** (15a): nothing says who, so
there is nothing to ask consent for and nothing to delete with an account.
Somebody is counted as practising once a day, by the day their last practice
was stamped. Kept 400 days.

**The under-16 box is asked around every link and code** (10a), by
BeforeInviting, and only in a space its teacher opened. It is a promise by
the teacher and not a lock: the server does not refuse a student for it,
since the student could do nothing about it. The email is a lock.

**A report about content is feedback, not a card report**, because a card
report goes to the teacher who made the card (8a).

**Someone's email is never written on their feedback**, only looked up when
the App admin reads it, so taking it off the account takes it from there.

## Privacy, terms and age, for an owner in the United States (0.935)

The owner is in the United States (16) and chose Brevo (17).

**Nobody under 13.** The owner's 10a let younger students in through their
teacher. US law (COPPA) wants a parent's verified permission under 13, and
the FTC says a school may give it for them but advises against leaving it to
one teacher. A private teacher's tick would not do, so the tick now says 13.
Put to the owner as question 19; 13 to 15 is as 10a had it.

**The pages say what the app does and nothing more.** Whoever adds a service
that receives anything about people, or keeps something new, changes
public/privacy.html with it. Which terms a teacher agreed to is kept on
their account, by the date at the head of the page.

**Brevo needs HTML even for plain words**, so the text is sent as both.

## Five languages with basic cards only (0.937)

The owner wanted the homepage to name more than three languages, and chose
French, Spanish, Italian, Portuguese and German with basic cards rather than
an "another language" choice, which would have marked answers by rules nobody
could state. Each is a pack like the others, made by `basicPack` and marked
`basicOnly`: no tables, no composer, no grammar, so everything built on those
is absent without being switched off anywhere. Three things had to be told:
the card editor's advanced box, the Quality tab, and the exercises that ask a
word inside a phrase, all of which rest on what only an advanced card says.
Plain sentences are ordinary basic cards.

Accents are marked as Vietnamese tones are, letter by letter as harakat are:
left off is incomplete, wrong is wrong. Ñ, ä, ö and ü are the exceptions,
because año/ano and schön/schon are different words; the cost is that a
student with no ñ key must use the on-screen one.

## The privacy page opens without a name or an address (0.938)

The owner wanted to open without waiting for a finished policy. Dropping
the page was the other way, and California's law asks many sites for one,
so it stays, saying what is kept and giving an email address. The name, the
mailing address and the clause on which state's law applies are left out.
The cost: less certainty in a dispute, and no lawyer has read either page.
`TERMS` keeps its date: nobody could agree to the draft, sign-up was off.

## The homepage and the app share the plain address (0.939)

`/` is the homepage for a visitor and the app for everybody else, and no one
place can tell them apart: the server cannot see who is signed in, and a
browser that has opened the app once is answered by its service worker
without asking the server. So the rule (`src/front-door.ts`) is applied
three times. The server gives the homepage unless the address carries
something the app reads; the homepage, before it draws, sends on anyone
signed in, or in the installed app, or with a sign-in key after `#`; and the
app, before it draws, sends a visitor to `/home`, which the worker leaves to
the server and which shows itself as `/`. Offline, the app stays, since the
homepage could not be fetched.

The language pages are under `/for/` and the comparisons under `/compare/`
because a space may already be called `french`.

The pages are plain HTML put together from `site/parts` at build time, not
React: they have to be light for a first visit, readable by a search engine,
and kept out of the installed app's offline copy. Fonts are served from here,
so that a visit tells no other company anything. The beta site asks search
engines to stay away.

The card a visitor makes waits in localStorage, with its recording, and is
put in the new space by the browser, through the same requests the app makes
(`src/first-card.ts`). The page's own example is put in only when the course
is in its language. If it fails, the space is open all the same and nothing
is said. The picture is never kept: Taleb asked that it stay in the browser.

## The sign-in page looks like the homepage (0.941)

**1 January 2027** · `SignInFrame` and `SignInPage` in `src/email-screens.tsx`, `Onboarding` in `src/spaces.tsx`

Somebody who tapped "Sign in" met "I have a code or an invitation" first.
The owner chose each part from pictures.

- **Email first, the key behind a second button** (2b), over the two side by
  side, which had been recommended because most students have no email. Until
  the site says whether it can send email the form's place is held empty, for
  2.5 seconds at most; then the key is shown, which needs no email.
- **The key keeps a form of its own with a password box**, so that password
  managers still fill it. One box for either would have lost that.
- **The front page's buttons are never greyed.** With nothing typed, pressing
  one puts the cursor in the box.
- **A space's page has its name and logo, not its colour** (5a). The colour
  was used nowhere else, so its setting and the contrast check are gone; the
  server still keeps and accepts it.
- **The homepage's face is loaded as "Nunito Site"**, because the app names
  "Nunito" in its own list and would have changed on every device without a
  rounded face.
- Languages at sign-up are alphabetical with none chosen: the owner wants no
  language put before the others.

## Found by search engines, and kept out of them (0.942)

**1 January 2027** · `site/pages.mjs`, `site/lessons.mjs`, `server/index.js`

- **Every page names www.manytongues.co as its address**, whichever host it
  was opened at, rather than the visitor's own (0.939). Railway's address and
  beta would otherwise each call themselves the original. 0.942 named it
  without www, where only the front page answered; changed in 0.945. www is
  also where people are signed in, and a browser keeps that for one host, so
  the name without www should forward there and not open the app itself.
- **The app's empty page is marked noindex in a header, not in index.html**,
  so that the same build serves both, and a space's address says nothing
  about whether the space exists.
- **Beta is marked noindex and not closed in robots.txt.** A robot that may
  not read a page never learns that it should leave it out.
- **Only what can't be a space is a 404**: under /for/ and /compare/, and any
  address ending like a file. The server doesn't look up the rest.
- **AI training is allowed** (3a), on the public pages.
- **No llms.txt.** Google says it ignores such files.
- **The language pages' lessons wait for a speaker.** The owner was told they
  would be checked before going live, and everything on beta goes live at the
  next merge, so the page leaves them out unless it is beta's.

## Teachers can sign up by default (0.943)

`OPEN_SIGNUP` had to be `on`, because sign-up was built before the privacy
page and terms were ready. They are, and the owner asked why a switch was
still needed. Now it is open wherever email works, and `off` closes it. A
site without email is closed whatever the variable says, since a teacher
signs in by email. What is accepted: setting up email on the live app opens
it in the same step.

## A new version is not a crash (0.944)

The crash email (0.933) went out at nearly every deploy. The mark of a
running site was taken away without waiting, and the process exited first:
15 normal stops of 15 left it. Waiting is not enough on its own, since
Railway's default is no time at all between asking a deployment to stop and
killing it. So the mark names its deployment, and only the same one starting
twice is a crash. What is given up: a version that crashes and is replaced
before the host restarts it is not told.

## The owner's emails carry numbers, not names (0.947)

The owner asked for an email when somebody signs up. It says how many and by
which way, and sends them to Super admin for who. The privacy page names what
goes through Brevo, and some students are 13; a name in an alert would add
them to it, and would carry whatever a stranger typed as theirs.

One email an hour, because the free plan's 300 a day also carry sign-in
codes, and a busy day of sign-ups must not stop people signing in. Running
low is judged from inside the app, so a shortage that stops it at once is
told only as a crash.

## Watching the site from outside (0.948)

The app can say it is failing only while it runs (11a). GitHub asks it
instead, since that needs no new account: a schedule on this repository,
which being public pays nothing for it. **It speaks by opening an issue**
rather than by failing, because a failed run is an email every ten minutes
for as long as the site is down, and an issue is one, with one more when it
closes. The issue is public, so it says only that the site is down. A
schedule can run late, and GitHub stops one after 60 days without activity
in the repository.

It asks www.manytongues.co: without www, only the front page answered when
this was written, by a forward that is not the app.

## Teachers are counted by name, students are not (0.949)

The owner wanted to know how the app is used, first without names and then,
since only they see it, by name. Everything but how often somebody comes was
already stored, so it is worked out when the page is opened and no second
copy exists to drift. The cost: the page reads every teacher's cards, so it
takes longer as the site grows.

A teacher's account keeps which of the last 30 days they came. For students,
some of them 13, only the day's total goes up, which gives the average the
owner chose and no record of one student.

The owner was offered a note in the app before this applied, as the privacy
page promises for changes that matter, and answered with new words for the
page instead. Replaces "numbers, not names" (0.947) for teachers: the privacy
page now says what passes through Brevo.

## The first 100 teachers are worked out, not listed (0.950)

The homepage promises "Free forever for the first 100 teachers and their
students". The owner asked for them to be tracked (49a, 1 January 2027).

No list and no numbers are kept. A space is one of the first when its
teacher opened it, has confirmed their email, and it isn't marked `late`.
Only spaces opened after the offer came down are marked, so the ones opened
before this release count without being touched. Somebody who signed up
under the promise and confirmed after the hundredth still has it, so there
can be slightly more than a hundred: better than taking back what the page
told them.

Counting confirmed emails keeps made-up sign-ups from using up the places.
Once a hundred is reached that is written down and never looked at again,
so the offer can't come back when somebody deletes their space. The server
takes the words out as it sends the page, since the pages are built long
before anyone can know. See `server/first-teachers.js`.

## Beta watches the live app (0.951)

GitHub's check (0.948) had not run once in the twenty minutes after it went
live, and the owner wants to know at once. An outside service would see more,
but needs an account somebody has to keep alive. Beta already runs all day
and can already email the owner, so it asks every half minute and writes
after a full minute without an answer: sooner, and every new version would be
a false alarm. **What it can't see is a failure it shares**, of Railway or of
Brevo; GitHub's check is kept for those. Its issue now names the owner, since
a name with @ is emailed by default and watching a repository is a choice.

## The privacy page is dated, and promises no notice (0.953)

It promised that the app would say so before a change that matters. The owner
chose the date it was last updated instead. Whoever changes the page changes
the date, with TERMS in `server/api/courses.js`. The terms keep their own
promise.

## Every space has a limit unless told otherwise (0.954)

The owner asked for 50 MB as the default of all spaces, new ones above all
(1 January 2027), which replaces "no space has one until it is set" (0.932).
It is read, not written: a space with no `limit` on its record has
`FREE_BYTES`, so a space made by any route has it and no record needed
changing. A limit of 0 is "None", chosen on purpose, and stays. A space
already over it keeps everything and can add nothing until the App admin
raises its limit. Putting back a backup is not held to it.

How full a space is moved above the list of people, and the App admin sees
it there too: the owner looked for it and could not find it, as it was under
the list and only for space admins.

## People out of place are listed by two signs, not one (0.955)

Super admin lists whoever is on a course of a space they are not in. That
alone misses an account another space made that then joined: joining makes it
a member. So a teacher whose account was made elsewhere, by somebody who is
not an App admin, is listed too. **The cost:** a teacher who honestly works
in two spaces, and whose first space made their account, is on the list. It
says why each is there, and nothing is taken off by itself.

**An upload must be named by its own bytes.** The first to send a name keeps
it, so the server now works the name out itself before storing. Files
fetched are still served to anybody signed in who has the name (the owner's
24b): a check for every picture and recording would slow each one, and only
somebody who was sent the file has its name.

## The homepage shows rather than tells (0.956)

The owner went through the live homepage from top to bottom as a visitor on
a phone (1 January 2027) and decided each change on a page of mock-ups.

- **The card maker starts empty.** Filled with an example, it read as part of
  a picture and nobody saw that they could type. The example is still what
  the exercises are made from until something is typed, so that part of the
  page is never blank. It is no longer put in a new space.
- **An exercise that waits for a recording or a picture is greyed, and its
  button is outside its frame,** in the look of the card maker's own buttons:
  the owner didn't want an instruction to the visitor taken for part of the
  exercise. The one that needs both asks for the recording first.
- **"You are the author" is gone from the four agreed points.** Thirteen
  pictures were tried for it and none worked; ownership of what a teacher
  makes, which the terms already promise, took its place.
- **The first picture is the same exercise in every language,** because it
  has no word in it. The card above it is in the visitor's own.

## The website promises only what the app does (0.957)

The marketing document of December 2026 was held up against the homepage and
the app (1 January 2027), and the owner decided each difference.

- **Whoever runs a space sets its name, logo and address.** The homepage had
  promised it while only the App admin could. The same server action serves
  both, and refuses a space admin anything else it can change. An old address
  is kept for its space for ever, so a space admin may leave five behind and
  no more: otherwise one person could use up the good ones.
- **A new address reloads the app there,** since which space somebody is in
  is read from the address.
- **"Learned" is described as the rules have it** (`src/progress-rules.ts`):
  written from its meaning, and right again on later days. The document had
  said "when they know it every way", which stopped being true at 0.924.
- **The example address stays without "www."** though only the name with it
  opens today (the owner's 2b); connecting the plain name is planned.

## A place that waits still lets in the keys it knows (0.958)

Wrong keys and codes are counted by where they come from, and past forty
that place waits. Making everybody there wait would have been simpler, but a
school is one place: one person's tries would stop the whole class. So
`limits.js` remembers, in memory, the digests of keys that have worked at a
place, and a waiting place refuses every other key without looking it up, so
that no answer says whether it was right. A restart forgets both lists.

An email is left only with a code sent to it, and the pass that gives
belongs to the key that typed the code. Somebody who can't read the old
address has one way round, a new key from the App admin; a space's admin
can't give it. Codes past the daily share for unknown addresses are refused
silently, as any other answer would say whether an account has the address.

## Filling in cards one after another (0.959)

**1 January 2027** · `src/fill-in.ts`, `src/fill-card.tsx`, `src/fill-in-screen.tsx`, `src/card-body.ts`

The owner's answers: from Select only (1a); every box, other forms too, each
saying how many cards lack it (2c); every picked card shown, filled or not
(3b); one card a screen with all its ticked boxes (4a) and all its forms
(5b); saved on moving on, published at the end (6b); the sentences of the
picked sentence cards and any using a picked word (7b), a card's to a screen
(8a), after the last card (9b); new cards made one after another from the
start, with no list (10b).

- **The draft is the editor's own.** `FillCard` holds `useWordDraft` and
  `useSceneDraft` and saves through `cardBody`, which the editor's save now
  uses too, so a card filled in here is the card its page would have saved. A
  plain card stays plain (`basicCard`) unless something fuller is said on it.
- **A form's box is named by its label** (`form:plural`), not by where it is
  stored: a noun's plural is a form and an adjective's a table cell, and they
  are one thing to tick.
- **A save sends only what changed** (`touched`), into `changes` on a
  published card, so a run never overwrites what somebody else edited.
- **The sentences are worked out after the last save,** never before, since
  the cards just filled in are what makes new ones.
- **A new card is the same screen with no id.** Its boxes are those of every
  kind of word put together; one that only some kinds have ticks the kind as
  well. A verb is asked its card name, which the editor requires, and its
  first tense where none was ticked: without either its tile was blank.
- **Publish skips a new card with only its word** (`readyCard`), the rule Add
  cards always had. One queued offline has no id to publish by, so it arrives
  as a draft and the last screen says so.
- **Rows kept by the old list** are read still (`readKept`) and seed the first
  new cards, each leaving the device as it is saved.

### A new card in the middle of a run (0.960)

The owner asked for it the same day. The run keeps its own list of ids
(`order`) from Start, and a new card takes its place in it once the server has
given it one; one kept offline has no id, so it is counted and not returned to.
It is always asked its word and its English, ticked or not, since a run over
transliterations alone would otherwise make cards with nothing to ask.
"Don't add" goes back to the card it was opened from. Where the new card goes
was Claude's choice, not the owner's: the open module, else the modules of the
card it follows, leaving out personal sets and modules whose cards are fixed,
which have no Add a card at all when they are the one open.

## Forms of one card are not put up as separate words (0.966)

The owner noticed forms of one card presented as separate cards. A session
already asks one form of a card, but what stood *around* the questions did
not know which card a form was on. Over 600 simulated sessions, 24% of
"Choose the word" questions had two wrong answers from one card, and 245
sessions had a grid with another form of a card they asked. The owner chose:

- **Wrong answers: one to a card** (`familyOf` in `optionsFor`). The asked
  word's own card may give one, the form worth telling it from. A card from
  outside the session comes before a second form, and a second form before a
  question with fewer answers. A verb's own example is left alone: its wrong
  answers are its other persons on purpose.
- **Grids: no other form of a card the session asks** (`askedIn` in
  `withGrids`), the words of earlier grids included. Fewer pairs rather than
  another form.
- **The sheet on an underlined word** says whether the learner knows another
  form of it. It is still underlined, and the tap still costs the mark.
- **Catch up** still asks every form that is due.

"Not …" named a form of the asked word's own card when the word was on two
cards: سخن alone, and beside شوب on "Hot". `formAmong` asks the other card what
it calls the word, and shows that. Where it has no name for it nothing tells
the two apart, so they are twins as they would be on one card, and either is
right. عندِك and عندَك on two cards are named as they would be on one; their
gender is in the table's column, which `genderAmong` does not read.

## Room is counted afresh only now and then (0.962)

What a space stores is worked out from its cards each time, so that nothing
drifts. That was fine for a picture or a recording; now that cards count
too, an import of hundreds would go through every card for each one. So
`hasRoom` remembers what was left, takes from it, and counts again when it
runs out or after ten minutes. Deleting something can therefore take a
moment to help only when the space was full, and there it counts afresh.
An existing card may grow by 10 KB in a full space, so that a mistake can
always be put right.

The size of a picture is read from its first bytes rather than by opening
it, as opening it is what fills a phone's memory.

## The address is www.manytongues.co (0.963)

The name without www can't reach the app from GoDaddy: Railway gives a name
to point at, never a number, and a root domain there can only point at a
number. GoDaddy's forward covers the front page and drops the rest, and a
visit that never arrives can't be redirected by the app. The owner chose not
to move the DNS or add a forwarding service for now (1 January 2027). So www
is the address, and everything shown says so.

If the short name is wanted later: the `gh-pages` branch holds a page that
sends every address on to the same one with www. It needs GitHub Pages
switched on for that branch with the custom domain manytongues.co, and at
GoDaddy the forwarding deleted and the four GitHub Pages A records on @.

**Replaced in 0.967.** The owner added a forwarding service the same day,
redirect.pizza: the A record on @ points at it, and it sends every address on
to www with its path and query kept. So the short address is shown again.
The app still lives at www only, since sign-in is kept per host: the bare
name must forward and never serve the app itself. The `gh-pages` branch is
not used.

## A Vietnamese name, noun and number in a sentence (0.965)

Vietnamese words don't change for gender or number, so nothing agrees, and
three sentences still came out wrong: "Anh tên là Lan", "hai mèo", "two cat".
The owner chose 1b, 2b and 3b of the page that set them out.

- **The link is the teacher's to make, never guessed.** "Anh tên là Lan" and
  "Anh thích Lan" have the same two blanks. So the name's blank is linked to
  the person's (`agrees`, which already said which blank follows which), and
  `NO_PARTNER` is somebody else's. Unanswered is as before, so no sentence a
  teacher had approved went away. Both sides have to be known for a pair to be
  refused (`unfitName`): "em" says nothing about who is speaking.
- **Whose kind of name is an axis of its own** (`bearer`), not `gender`, which
  Vietnamese doesn't declare and which would bring agreement with it. `hearer`
  on a pair is the same fact about the one spoken to.
- **The classifier is in the blank's name** (`{{noun-classifier}}`), as the
  readings `-is` and `is-` are, because it is a choice about the sentence and
  has to hold in both fields. It changes the script and not the English.
- **English for more than one is on the card's word** (`enMany`), not a plural
  form: a form would be asked, and the Vietnamese is the same word. It is read
  where the English has a number above one just before the noun, past blanks
  that describe it ("2 black cats"). A noun without it is left out there, by
  the owner's choice, rather than made into "2 cat".
- **`initialForms` copies a card's own word field by field.** A new field on a
  form has to be added there or the editor drops it on the next save, which is
  how `enMany` was lost the first time it was tried in the real app.

## What a page may run is read from the page (0.968)

The policy sent with each page allows the site's own files, and the few lines
of script written into the public pages by their fingerprint. That is worked
out from the built file when it is first served, not kept in a list, so that
changing those lines can't quietly break the front page. It is taken from the
file alone, never from text a request had a part in. Anything loaded from
another company (a font, a counter, a player) is refused until it is added to
`server/page-rules.js`, and so is anything drawn in a frame.

"Always https" names this address only, without `includeSubDomains`: the name
without www, and others of the domain, are served elsewhere.

The App admin key goes on working once there is an App admin, as it is the
last way back in for the owner. Using it sends an email instead.

## A worker follows the policy of its own file (0.969)

The service worker isn't ruled by the page that registers it but by the
headers `sw.js` itself came with. 0.968 gave every answer that isn't a page
`default-src 'none'`, the worker with them: it registered and took charge,
with nothing in it. Every script file now carries the site's own files as its
policy. "The worker is in charge" says nothing about whether the app opens
offline: the way to check is to stop the server and open it.

## The homepage, second round (0.970)

The owner's answers of 2 January 2027, on the same page of mock-ups as 0.956.

- **A finished recording is a state of its own,** not the record button with
  other words: green, with Play, and recording again as a quiet link. It
  plays back once by itself, as in the app. Changing the word still drops the
  recording without a word about it (28c, the owner's choice).
- **"With or without translation" is no longer a section.** It said at length
  what "Your method, your way" says in a line, so the three ways are in that
  point's picture.
- **The sign-up form is drawn on the homepage** rather than described, and the
  drawing opens the real one. It has to follow that form
  (`src/email-screens.tsx`) when it changes. It doesn't say "in a minute": the
  marketing document wants teachers timed first.
- **The footer names Quizlet and Anki,** though the homepage's own text still
  doesn't: Anki's page could only be reached from Quizlet's.
- **Help, Privacy and Terms get the footer when the site is built** (`written`
  in `site/pages.mjs`), over the plain copies in `public/`, so that there is
  one footer to keep.

## The About page and the homepage's languages (0.971)

The owner's answers of 2 January 2027 (About page 1a, 2a, 3c, 4c; homepage
37a, 38a).

- **The About page never says "no AI" or "AI-free".** The app has none, but a
  teacher can bring in cards written with one. It says who is in charge.
- **The week says that existing material can be given again,** at the owner's
  request: "Add existing cards" and "Add to another course" do it. The mock-up's
  "No AI does it for you" went, as the section after it says it better.
- **On the homepage Arabic, Hebrew and Vietnamese speak of vowel marks and
  tones, not grammar,** so that the eight stay equals there; only their own
  pages speak of their grammar.
- **The languages are buttons, not links.** Without the page's script they do
  nothing, and the links in the footer still lead to the eight pages.

## The website and the app at an address each (0.972)

The owner's choice of 2 January 2027 (1a), made while no teacher or student
was using the app yet: everyone signed in has to sign in again, so it only
gets harder.

- **Two addresses, one server.** Two servers were offered and turned down:
  more to run, for little today. The website can move elsewhere later
  without anybody having to sign in again, which was the point.
- **Switched on by `APP_ADDRESS`,** not by the release: the address needs
  records at GoDaddy and Railway first, and sending people to one that
  doesn't answer would take the app away from everybody.
- **The browser knows the app's address by its `app.`,** so the build is the
  same everywhere and the copy kept offline needs nothing from the server.
- **Every redirect is temporary (302).** A browser remembers a permanent one,
  and taking the variable away would no longer undo it.
- **The card crosses in the link, after the `#`,** which is never sent to a
  server, so the homepage's promise holds. Over 900,000 characters the
  recording is left out: Firefox takes a million in an address.
- **At the old address `/sw.js` is one that removes itself.** Otherwise a
  browser that had the app there would go on showing it. What was stored
  there is left alone, and `/api` still answers, so that an app still open
  can send what it holds.
- **The homepage no longer looks for somebody signed in** once the app is
  elsewhere: an account left at the old address would hide the website.
- **Short addresses are still shown without `app.`** (manytongues.co/sara).
