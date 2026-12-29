# Implementation plan: one "I", the feminine plural, and the endings word set

**Status: settled; built in one release (see `CHANGELOG.md` and
`DECISIONS.md`).** Every product decision below was made by the owner
before building. Where the build had to choose something the plan did not
cover, the choice is written down in `DECISIONS.md`.

Line numbers in the original were from release 0.850 and drift; find
things by name.

## 1. What is being built

**A. One "I".** In Arabic and Hebrew the Pronouns list shows one "I" (and
in Hebrew one "we"), because the word is the same for a man and a woman.
Sentences still need a speaker: where the answer differs (أنا تعبان / أنا
تعبانة), the app asks it as a man and as a woman in turn, and a quiet line
under the English says "Said by a woman". The same line replaces the
"(m)", "(f)", "(pl)" notes inside English sentences ("You are tired" +
"Said to a woman").

**B. Feminine plural.** Some Palestinian dialects have إنتن and هن. On the
Arabic Pronouns screen, a tick beside "you (pl)" and beside "they" adds a
women-only row. The tick applies to the whole space and adds an empty box
to every verb, every word's endings, and every adjective. A word whose box
is empty is simply not used about women only.

**C. Endings word set (Arabic only).** A new word set, "Endings": the
teacher writes ـي, ـك, ـها… once, and picks at least five existing words
(nouns or prepositions) to practise them on. Learners get a first look
("See the pattern", "Read the forms"), learn what each ending means, then
practise "Whose is it?" and "Change the owner" on the chosen words,
singular endings first.

## 2. The owner's decisions (do not reopen)

| # | Decision |
|---|---|
| 1 | In an "I" sentence the app picks a man or a woman each time, and says which, only where the answer changes. |
| 2 | Hebrew "we" is merged the same way as "I". |
| 3 | Existing "I (f)" (and Hebrew "we (f)") pronoun cards are combined into the one "I"/"we": their recordings become extra recordings of it; the old card is retired. |
| 4 | The speaker is shown as a quiet line under the sentence ("Said by a woman"), **not** as a pill or chip. |
| 5 | Feminine plural is switched on by a tick beside "you (pl)" and beside "they" only, on the Pronouns screen. |
| 6 | Once on, every verb gets a new **empty** column. A verb with nothing there is not used with that pronoun. No copying from the masculine. |
| 7 | The same tick adds the matching endings on words (كتابكن, كتابهن). |
| 8 | The endings set is for learning each ending and then practising it on chosen words. |
| 9 | The app never fills in or suggests a word's endings. The teacher writes them. |
| 10 | Learners practise meanings, taking apart, and putting together. |
| 11 | The set covers nouns **and** prepositions; one card per pronoun, meaning both ("my, me"). Not verbs. |
| 12 | Arabic first. Hebrew gets no endings set in this release. |
| 13 | The set asks for five words, including one ending in ة. Five is a nudge; the teacher may add more. |
| 14 | A word with no endings written can still be chosen; it shows a link to write them, and is not practised with endings until they are written. |
| 15 | When a deck takes the set, the chosen words come with it (plain word first, then its endings). |
| 16 | Two exercises of its own: "Whose is it?" and "Change the owner" (the verbs' "who is it about" and "change the person", used on endings). No "pick the ending" tiles. |
| 17 | Singular endings first; plural ones open by themselves once the singular ones are learnt. |
| 18 | An ending is learnt when its own card is learnt **and** it has been answered right, at level 3 or above, on two different words. |
| 19 | Questions move from word to word, least seen first. |
| 20 | Endings start with "See the pattern", then "Read the forms", before anything is asked. |
| 21 | Every "(m)/(f)/(pl)" note on "you" moves to the quiet line too ("Said to a woman"). |
| 22 | The feminine plural tick applies to everyone's cards in that space. Unticking hides the boxes; nothing written is deleted. |
| 23 | The same tick adds a women-only plural to adjectives (تعبانات). |
| 24 | A bare ending has no recording. Listening happens on whole words. |
| 25 | A deck may take the set with fewer than two words written; the teacher sees a warning, and "learnt" counts as many words as exist (one, or none). |
| 26 | For a learner who has the set, endings on **any** noun wait until the set has introduced that ending. |
| 27 | One release for everything. |

Also agreed: only the pronoun *list* merges (a verb keeps its "'I' has two
forms" tick); "five" counts prepositions; a chosen word comes into a deck
as the whole card and a learner who already has it keeps their progress;
ـكن and ـهن open with the plural endings; the first look uses a word that
does not end in ة when one is available.

### Wording to use exactly

| Where | Text |
|---|---|
| Speaker line | `Said by a man` · `Said by a woman` · `Said by men` · `Said by women` (Hebrew "we") |
| Listener line | `Said to a man` · `Said to a woman` · `Said to several people` · `Said to several women` |
| About line | `About women` (they, women only) |
| Several lines on one sentence | joined with ` · ` |
| Pronouns tick | `Also a form for women only` |
| Word set name | `Endings` |
| Chosen words heading | `Practised on these words` |
| Counter | `3 of 5` then, past five, just the count |
| Missing endings link | `Write its endings` |
| ة hint | `Add a word ending in ة, so learners see how it changes.` |
| Deck warning | `Only 1 word has its endings written.` / `No word has its endings written yet.` with a link `Write more` |
| Exercise names (endings) | `See the pattern` · `Read the forms` · `Whose is it?` · `Change the owner` |
| Exercise instructions (endings) | `See how the ending changes the word` · `Read each one, then tap to check` · `Whose is it?` · `Write the missing form` (0.898) |

## 3. Phase A: one "I", and the "Said by" line

- Columns whose pronoun is the same word as the column they join
  (Arabic "I (f)", Hebrew "I (f)" and "we (f)") are marked so; the
  Pronouns list, its counts and the teacher's card lists leave them out.
- A saved "I (f)" pronoun card has its recordings folded into "I" when
  the teacher opens Pronouns and saves; the old card is deleted then.
  Students already stop receiving it: the server folds it into "I" when
  it hands out material.
- Where a sentence's answer differs for a man and a woman, it is asked
  both ways in turn, and both ways are listed for the teacher to approve.
- A quiet line under the English says who speaks, to whom, or about whom
  ("Said by a woman", "Said to several people", "About women"), and the
  "(m)/(f)/(pl)" notes inside filled sentences go.

## 4. Phase B: the feminine plural tick (Arabic)

- Arabic verb columns "you (f pl)" and "they (f)", attached-ending columns
  "you (f pl)" and "them (f)", and an adjective column "feminine plural"
  are optional: shown only when the space has switched them on.
- The switch is a tick under "you (pl)" and "they" on Pronouns, for any
  teacher in the space; it is stored on the space and reaches learners
  with their material.
- The server always keeps every column; the editor carries over cells it
  does not show, so unticking deletes nothing.

## 5. Phase C: the endings word set (Arabic)

- An ending is a card of its own kind, one per column of the attached
  table, with no recording.
- A chosen word is any card of the teacher's marked "practised with
  endings"; a deck taking the set takes the chosen words too.
- Learners see "See the pattern" and "Read the forms" first, then
  "Whose is it?" and "Change the owner"; singular endings first, plural
  ones once the singular are learnt (own card learnt, and right at level
  3+ on two words, or as many as exist); endings on any noun wait for the
  set; questions move from word to word, least seen first.

## 6. Checking it for real

Built app, its own server, an emulated phone (see
`docs/DEBUGGING-on-a-phone.md`): Pronouns with one "I" and the ticks;
a sentence with "Said by a woman" under it; a verb table with the switch
on and off; the Endings screen; a learner's first look at endings;
Hebrew unchanged apart from one "I" and one "we".

## 7. Not in this release

- Endings set for Hebrew; a feminine plural tick for Hebrew (it already
  has those rows).
- Any suggestion or auto-fill of a word's endings.
- "Pick the ending" tiles on endings.
- Recordings of bare endings.
- Object endings on verbs (شافني).
- Changing how a pronoun card reads when practised on its own.
