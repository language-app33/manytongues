# ManyTongues

A spaced-repetition app for learning languages, built as a progressive web
app. It started as an Arabic trainer and now also supports Vietnamese
and Hebrew in full, and French, German, Italian, Portuguese and Spanish with
basic cards only (`basicPack` in `src/languages.ts`); adding another language
is a matter of describing it in one file.

Teachers publish decks of cards to a course; students join with a code and
the material appears on their devices, along with any recordings. A card is
a **Draft**, **Ready for review** or **Published**, and only a published card
reaches a student; a published card that is changed keeps its published
version for students until the changes are published too. Progress
is tracked per exercise type, not per card, so knowing a word when you read
it and knowing it when you hear it are scheduled separately.

**The rules of progress — how a card moves up, moves back and is learnt —
are in one file, `src/progress-rules.ts`, and nowhere else.** The file opens
with the fourteen of them in plain words, and `tests/progress-rules.test.mjs`
holds each one: it fails if other work changes a rule. Do not change either
unless the owner has asked for that rule to change.

Three rules shape what a session asks:

- **A card is recognised before it is produced.** Every exercise type stands
  on a level, and a card is asked the next level only once it has finished
  the one below:

  | level | what it asks | exercises |
  |---|---|---|
  | 1 | what the word means | choose the meaning · {script} → English · listen → English · read a scene · choose a scene sentence's meaning · choose what a verb's example means |
  | 2 | which word it is | fill a verb's row · match the pairs · match the recordings · match recordings to numbers (both kinds of figures) · English → choose · choose the missing word · choose a scene's missing word · choose a scene's sentence from its meaning |
  | 3 | write it from a cue | change a verb's person · {translit} → script · listen → script · listen → tone · choose the reply · put a scene in order |
  | 4 | write it from its meaning | English → script · fill the gap · phrase heard → script · type a scene's missing word |

  **Two right answers finish a level, in any of its exercises** (since
  0.924; it was four, with every exercise right once). Where a card has
  several forms — a plural, a feminine, the lines of a conversation, the
  persons of a verb's tense — each form is right once on the level, two at
  the least in all, and the card climbs as one: a form that is done waits
  for the others (`formsWaiting`). One wrong answer changes nothing; two in
  a row on the level the card is on move it back one level, or start the
  count again on the first. A small spelling slip is neither right nor
  wrong. The count is one tally per form and level, kept on every exercise
  record of it (`lv`), and the level is read as a whole (`levelDone`), so
  an exercise never asked, or one added later, holds nothing back. A record
  from before counts were kept is read off its last answers. A whole ladder
  can be climbed in one sitting, and a level a card has no material for is
  passed straight through. Each exercise declares its own level in
  `src/languages.ts`.

  **Clearing a card is bought with effort; keeping it is bought with
  time.** They used to be one thing. Every level waited on an interval — a
  day below, four days before the writing — so the ladder could only be
  climbed at the speed a calendar allows, eight days was the floor for
  anybody, and an evening's work bought nothing. The gap has not gone; it
  is asked *after* the climb instead, where it means the most. A card that
  has been up every level it has is **cleared**; it is **learnt** once it
  has been right on two later days (`DAYS_TO_LEARN`), each time on a review
  that had come round, on whichever of its top questions and whichever of
  its forms. A day counts once, and practice before a review is due counts
  towards levels and never towards the days (`countsAsDay`, gated on
  `cameRound`). Two wrong in a row take the days back with the level.

  **While a card climbs its questions do not wait for the calendar**
  (`dueWhile`), and the first review comes a day after the last level is
  finished, whatever gap a question had built up on the way (`setReviews`).
  Before 0.924 a tense waiting on one person had its gap grow to months, so
  the two later days never came.

  The top of a form's ladder is the form's own, read with `topLevelOf`
  rather than from `TOP_LEVEL`, so a conversation that tops out at putting
  a scene in order makes its days there.

  **How long the gaps are.** One question — normally the card's top one,
  writing the word from its meaning — answered right every time, and each
  review answered the day it falls due:

  <!-- gaps:start -->
  | answer | comes back in |
  |---|---|
  | first time asked | 10 minutes |
  | second, 10 minutes later — the card is cleared | 1 day |
  | first review — one pass | 2–3 days |
  | second review — two passes, the card is learnt | 5–8 days |
  | third review | 12–21 days |
  | fourth review | 29–55 days |
  | fifth review | 69–144 days |
  | sixth review | 164–365 days |
  | every review after | 365 days |
  <!-- gaps:end -->

  So a card cleared tonight is learnt in three or four days at the
  earliest. From a day on, each gap is the last times the card's ease —
  2.5 to start, `reschedule` in the scheduler — give or take 5%, so cards
  learnt together do not all come back together; that spread is why the
  rows are ranges, and why they widen. A year is the most (`MAX_DAYS`).
  What moves them:

  - *Answering early* is counted but moves nothing: neither the gap nor
    the date, and it makes no pass.
  - *Answering late* is worth what answering on time is; the next gap
    grows from the one asked for, not the one waited.
  - *A small spelling slip* leaves a review as it was: the question comes
    back in the same session, and that answer is the one that counts. A
    nearer miss of another kind, or being told the answer, still adds at
    least a day, but lowers the ease, so every gap after grows more slowly.
  - *A miss* halves the gap and asks again in 10 minutes, and every 10
    minutes after until it is right, when the halved gap stands; it lowers
    the ease too. (On a question not yet past its first 10 minutes, a miss
    asks again in 1 minute.) Two in a row take the card back
    a level, and its passes to nought.

  `tests/gaps-readme.test.mjs` replays the table against the scheduler at
  both ends of the 5%, so it fails if one changes without the other.

  **A card is asked the level it is working on, and nothing under it**
  (since 0.833; the owner's rule, after a simulation showed one question
  in five going to levels already passed). The door is the app's
  `openTypes`, which narrows a form to the highest level it has reached;
  where the quiet window leaves that level nothing to ask, the levels under
  it stand in. A number part held under its top by a weaker member is the
  one exception, asked as before. The top level was the first case of
  this, and its rules follow.

  **Once a card has climbed, it is reviewed on its top level only**
  (since 0.453; the owner's rule). The whole of it:

  - *Who.* Any form that has passed every level below its own top —
    Learnt, Cleared, or working on its top level. A form still below its top is asked as before.
  - *What.* Only its top-level questions: writing the word from its
    meaning, from its picture, into its phrase, from its phrase heard,
    and one per accepted spelling — whichever the card has.
  - *When.* It is due when one of those top questions is due. Its easier
    questions no longer make it due, and are left as they were.
  - *How many.* Only the due top questions, at most two per form (and two
    forms per card), as for any form; the rest wait for the next session.
    If none is due but the card is dealt anyway — marked high priority, a
    practice — it is asked its top questions regardless.
  - *Two wrong in a row* on its top level take the card back one level
    (0.924), like any other card.
  - *By ear.* Once Learnt, every third review is *Listen → English* in
    the writing question's place (since 0.878), where the card has a
    recording and its courses ask in English. Right, the writing question
    waits the gap it had; wrong, it stays due (`earTurn`, `byEarNow`).
  - *Everywhere.* Every kind of session, the "ready to practise" count,
    and the matching grid: such a card is not used as an extra tile in
    another word's grid, since every tile there is marked.
  - *Unchanged.* What a card shows, the progress figures, how Learnt is
    earned (two later days, on any top question), and the review date kept
    per question rather than per card — so a slip on one question brings
    back that question alone.
  - *Costs, accepted.* Get started, which asks recognition only,
    has nothing to ask such a card, so on a mostly climbed deck it comes
    out short. A climbed card takes one place where it took two, so a
    learner practising many times a day meets it in more sittings, one
    question each time — about the same number of questions overall.
  - *Exception.* A number part held under its top by a weaker word is not
    on its top, and is asked as before.

  In the code: `atItsTop` in the app, read inside its `openTypes` — the
  one door every dealt question, every due date (`mixCardsOf`), every
  count of what is waiting and every spare grid tile goes through — and
  the due-only filter in `planOf`. A card counts as met (in learning, not
  new) over its whole ladder, so one that has just reached its top is held
  by the twenty-in-learning limit. The ladder and the standings do not
  read any of this. Tests: `tests/top-level.test.mjs`; why, and what was
  weighed: DECISIONS.md, "A card past its lower levels is asked its top".

  **One letter out is a typo, not a miss.** On an answer of four letters or
  more — measured in the language's own letters — a spelling a single
  letter off is not marked at all: the question is asked again, once, and
  what counts is the second try. `typoed` in `src/spelling.ts`, and
  `TYPO_MIN_LETTERS` for why three-letter words are left out of it, this
  being a script full of them that are one letter apart. The retry does
  not show which letter was wrong; the marking below is what it would
  show, and showing it first would make the retry a copying exercise.

  **A misspelt answer says which letter.** "Not quite" and the word
  underneath is a true thing to say and a poor thing to learn from: on a
  script a learner is still reading letter by letter, finding the one that
  differs is most of the work and the part they are least able to do. So a
  question answered by typing in the language's own script comes back with
  the two spellings lined up — the letters that do not belong marked in
  what they wrote, and the ones they left out marked in the answer, which
  is the only mark there is when a letter is missing rather than wrong.
  `spellRuns` in `src/spelling.ts` does the lining up and knows no
  language: **what counts as a letter is the pack's own fold**, `letter` on
  the language, and it is the same fold the marking measures its skeleton
  on. That is what keeps a mark from contradicting the verdict beside it —
  a word right in its letters and wrong in its harakat has nothing
  highlighted, because the line that already says so is the one that should
  say it. Nothing is marked either when not one letter belongs: that is a
  word nobody knew rather than a word misspelt, and painting all of it adds
  nothing to "wrong".

  A nudge — the pronunciation, or the meaning — is beside every question
  that has one, closed until it is asked for. Two questions ask for the
  word in the script and offer its transliteration: *English → script* and
  *fill the gap*. On those the nudge is the answer said another way, so an
  answer written with it up is marked as wrong: `hintTells` in
  `src/languages.ts`.

  **The same ladder is what a learner is shown.** `standings` in the
  scheduler reads a card as one row per level it has material on, each
  *not started*, *learning*, *cleared* or *done*, with how many right
  answers it has of those it needs ("Level 2 · 1 of 2 right"). A
  level is *done* exactly when `openTypes` opens the one above it, so the
  screen and the scheduler cannot come to disagree; a test walks every
  combination to hold them together. The top row is the one exception,
  having nothing above it to open: it is *cleared* until the card's passes
  are made and *done* — learnt — after, and it carries how many of them
  there are, so one line can say *Cleared · 2 reviews to go*. `standing`
  picks the one row to put on a card. The Progress tab counts cards by
  level — with cleared a tile of its own between the top level and learnt,
  so the one milestone an evening's work buys is not hidden inside the
  rung below it — and a card's own screen lists them.

  **And what changed is shown as well as where things stand.** A ladder
  that takes days to climb and four more to keep makes a stock-take say
  nearly the same thing on a hard day as on an idle one, so the app also
  says what *moved*: `movedTo` in the scheduler judges one card across one
  answer, from the same standing every screen reads, and reports it as up
  a level, cleared or learnt — never as slipping, which is the card's own
  screen's to say. `movesAmong` runs it over the cards an
  answer marked, which is the only moment both the before and the after
  exist; afterwards nothing on a card records the day it moved. It feeds
  two things at once: the screen at the end of a session, which lists them
  and is absent altogether when nothing moved, and `moves` on the
  document — a count per day, beside the activity log and merged the same
  way, which is what lets Progress open with what today and this week came
  to. `dayKey` is the learner's own day now rather than Greenwich's, which
  the note over it had been asking of whoever first read the log back.

  **And it is the first thing the home screen shows.** `Climb`, above Start
  session, draws the same ladder in one line: a ring of how much of the
  collection is learnt — `deckPercent`, shared with the Progress tab so the
  two cannot disagree — and a band beside it of every card filed under the
  level it is on, in the colours Progress gives those levels. It is drawing
  and not a readout: the home screen answers "how far have I got" in a
  picture, and the counts behind it live a tab away.
- **The shape of a session is the app's to decide, not the learner's.**
  Two files say it, and they are written to be read top to bottom.

  **The session mix (`src/session-mix.ts`) decides which cards.** One rule
  for every session, wherever it is started. The *pool* is the cards a
  session may draw from: every card for a regular session, the prep's decks
  for a prep, the cards picked for a custom session, narrowed by its mode.
  Each session is split into three shares — **40% cards in learning, 30%
  Cleared cards due for review, 30% Learnt cards due for review** — the
  same three stages the learner sees on a card. A share that cannot be
  filled passes its places on, in order, to overdue Cleared cards, overdue
  Learnt cards, cards in learning, then cards not yet due. Cards practised
  in the last three hours are left out for now, unless a review on them was
  already overdue; they come last rather than never, so a pool of nothing
  else is still a session. **New cards come in only to fill a gap in the
  learning share** — never more than twenty cards in learning in the pool,
  and none while overdue reviews add up to more than three days' practice,
  when the app says "catching up first". So somebody who comes back within
  three hours has a gap for new cards and somebody who practises once a day
  works through what they have; nothing is counted in sessions or in days.
  A card the learner asks for always gets in, on top of the shares, and a
  digit card comes in with its word and shares its place. **When every card
  in the pool is Cleared or Learnt and none is due**, no answer in a
  session could move one on, so the app asks first: "All caught up", when
  the next review falls, the next unit of the path (or every card) where
  that would count, and "Practise anyway" (`caughtUp` in the mix, since
  0.833). The numbers were
  measured with a learner who forgets (`tests/pace.test.mjs`); see
  DECISIONS.md, "The session mix".

  **The session layout (`src/session-layout.ts`) decides the rest.** Twenty
  questions, or six a minute when timed, a matching grid counting as one
  screen; a short session asks each card again, up to four times; each
  form asked two ways, one form of a card (the most overdue) and two
  lines of a conversation; at least two kinds of question. The order is easiest first,
  the shares mixed within each step, never one card twice running nor one
  exercise twice running, no more than two cards of one kind (word,
  sentence, number) running where that can be kept, and a missed question
  back later rather than straight after. The order is planned as a whole,
  by a search that keeps to easiest-first wherever it can and bends, the
  kind rule first and the card rule last, only where the material allows
  no clean order — `varyTypes`, `mayFollow`, `requeueMissed`. A grid's
  partner cards come from the pool, most overdue first.

  **Being due settles priority, not whether there is a session.** A learner
  who is up to date is dealt the cards furthest through their wait
  rather than an empty screen, and what makes that safe is in the scheduler: **an
  answer given before a card is due is counted and moves nothing**, so the
  card comes back exactly when it was always going to. Getting it *wrong*
  early still pulls it back, because forgetting is news whenever it
  arrives.

  The custom modes on the Build screen are the same rule over a narrower
  pool or a narrower set of questions: Not seen lately narrows the pool,
  Weak spots (in place of Fix mistakes since 0.671) narrows it to what is going wrong and asks
  the questions that went wrong, Get started asks recognition alone, and
  Ultimate asks every question each card has — every card the mix lets in,
  since it has no length of its own. It lets in every new card, without the
  limit on cards in learning, and leaves out Cleared and Learnt cards that
  are not yet due.

  **Catch up** is the one mode that steps outside the mix. Its pool is the
  chosen Cleared and Learnt cards with a question due now — reviews come
  round — and it asks only those due questions, longest waiting first.
  It is the home screen's "ready to review", by the same rule
  (`dueForReview`), so a Catch up of everything always takes that number
  to nought. Cards still climbing are left to a regular session, and the
  home line counts them apart: "12 cards ready to review · 5 in progress".
  No new card comes in (a question never
  yet asked is not something to catch up on), and nothing not yet due is
  brought forward to fill a short session: twenty questions with eight due
  is eight. Besides a count or minutes it offers "Everything due", which
  asks the lot. With nothing due it says the learner is caught up rather
  than starting.

  They were six sliders under an Advanced disclosure, under a sentence
  saying the defaults were sensible — and two of the defaults were why the
  same handful of words kept coming round. Three exercises a form made an
  eighteen-question session six cards; letting a card bring four of its
  forms made a session of verbs two words and eighteen questions about
  them; and grouping similar cards made sure those few were as alike as
  the due list allowed. A setting is not the answer to that, because the
  learner cannot see what it costs them. Marking leniency went the same
  way: what counts as a near miss is a fact about the language, so each
  pack states it in `marking` and nobody is asked to rule on harakat
  before they can read one.

- **Words are learnt to be read without their vowel marks.** Arabic's
  harakat and Hebrew's niqqud, declared by the pack as `marks`, are on a
  word while its meaning is being learnt and off from the second level of
  its ladder (`readsBare` in the scheduler); a sentence never has them.
  A learner taps a bare word to have its marks back for that question, or
  presses "Show the harakat" over options. That is free until the word is
  Cleared, and says so; after that the question counts as wrong
  (since 0.879). A line saying a word can be tapped is under a bare prompt
  in the learner's first three sessions with one. The answer screen puts a word's marks back. Display only: the
  stored card, the marking and the typing are unchanged. One exception:
  where the marks are all that tells two spellings on the question apart —
  two of the learner's words, two options, two persons of a verb — they
  stay. See DECISIONS.md, "Students learn to read without harakat".

- **A session has a word or two to say out loud** (since 0.880): the
  meaning, then the recording, and the learner judges. It moves no
  schedule and is on no card's ladder. See `src/say-aloud.ts`.

- **A learner can choose practice days and get one quiet reminder** (since
  0.882). Web push with nothing in it: the server knows when and wakes the
  service worker, which shows words left on the device. It signs with a key
  pair it makes for itself under `DATA_DIR/reminders`, so there is nothing
  to configure. See `server/reminders.js`, `src/reminder.ts` and
  `public/reminder-sw.js`.

- **The public pages** (since 0.939): the homepage, a page per language, the
  comparisons and About. They are put together by `site/pages.mjs` from
  `site/parts`, with one script (`public/site/site.js`), and are not part of
  the React app. Under `npm run dev` the homepage is at `/home`. Which of the
  two `/` opens is in `src/front-door.ts`.
  Since 0.942 the build also writes `robots.txt` and, except on beta,
  `sitemap.xml`; a page added to `site/pages.mjs` is listed by itself. Each
  language's own lesson and answers are in `site/lessons.mjs`, shown on beta
  only until its id is in `CHECKED` there.

- **The website and the app can have an address each** (since 0.972), from
  the same server: `APP_ADDRESS`, below. Which request goes where is in
  `server/index.js` (`sentAcross`) and `server/addresses.js`. The card a
  visitor makes crosses over in the link (`src/card-handover.ts`).

- **A learner says how they like to learn** (since 0.899): Latin letters (or
  Vietnamese pronunciation notes) and English, asked once and changed in
  Settings. The answers narrow what the course allows and never widen it.
  See `src/learn-ways.ts` and DECISIONS.md.

- **Finished texts are on Home, and Focused training has a quick round**
  (since 0.881). Both ask nothing of the schedule. See `textsFinished` and
  `src/quick-round.ts`.

- **What keeps going wrong can be practised on its own.** *Weak spots*,
  on Focused training behind the dumbbell on Home, and a mode of the Build
  screen over the cards picked (0.671), deals nothing but the exercises
  that have been missed — wrong twice running, which is the app's own
  definition of a gap rather than a slip and what shuts a level
  (`missedTwice`), and anything missed once in its last two outings, worst
  first on each card. Since 0.414 the session mix picks among those cards
  as it does in any session, so which card leads is the usual easiest-first
  order rather than the worst-going one. It
  picks per *exercise* and not per card, which is the whole of what the
  name means: a word that keeps failing when it has to be written from its
  meaning is drilled on that and not on the reading it has always got
  right. Everything else a session does still holds — the ladder, the
  quiet window, what a device can play, one form of a card per session — with
  one exception: it is never refused for want of variety, because the one
  thing you keep failing is a session worth having. `weakness`, `isWeak`
  and `buildWeakSession` in `src/ArabicTrainer.tsx`; the button is live
  exactly when `isWeak` finds something, so pressing it is always a session
  that builds. On the days it finds nothing the button is `off` rather than
  `disabled` — dimmed to the eye and to a screen reader, and still taking
  the press, which answers with a line saying there is no weak spot to fix
  right now. A dimmed button that swallows the press explains nothing; the
  reason is worth saying at the moment it is asked for, and not before.
- **A learner can ask for a card.** Marking one *high priority* on its own
  screen, under Cards, is the one place a learner overrides the schedule:
  the card counts as waiting however far off its next review is, opens the
  next session, and stays in every session until the mark is taken off.
  Nothing underneath it moves — what has been learnt, and when the card
  would have come round anyway, are both still there when the mark goes.
  **Every** card that is marked, not as many as a session has room for: how
  many cards a session takes is worked out from its length and what a card
  costs to ask, and that arithmetic is about the cards the app picks. The
  session is as long as it needs to be to hold the cards the learner picked,
  and exactly the length it always was when they have picked none.
  `priority` on the card, `isUrgent` in `src/ArabicTrainer.tsx`, which the
  count of what is ready and the session builder both read so the two
  cannot come to disagree. It is the learner's and not the teacher's, so it
  is written through a course card's lock rather than refused by it;
  `foldCourses` carries it over a refresh beside the schedule, and `parked`
  keeps it while a card is away, so a card that leaves the material and
  comes back comes back asked for. Carried *cleared* as well as set, with
  the time on it: "no longer wanted, as of then" only beats an older yes on
  another device while it keeps its stamp — see `priorityAt` in
  `src/types.ts`.

- **A learner can prepare for a date.** Set a goal (Your goal once one is
  set; Prep mode until 0.681), on Focused training (under Progress until 0.671), takes
  a name ("Start of class"), a day and the decks to have learnt by then,
  and keeps the one prep in the settings (`prep`, read through `prepOf`),
  so it syncs as they do and the learner can change or clear it. Being
  ready means every card in those decks learnt before the day starts. As
  it is set, `readyFor` says what that takes: the work spread over the
  days left, or the earliest they could be finished if there are fewer
  days than the cards can take. The home screen offers "Practice for …" while
  the prep is still to come and not yet learnt; it is `begin` with the
  prep's decks in place of the chosen deck, so every rule of an ordinary
  session holds. Under it, today's sessions against the day's goal
  (`prepToday`: the rate with today's sessions put back, so the goal does
  not shrink as it is worked towards), then the days left and whether the
  learner's own pace gets them there. Both of those are read off
  `prepLog`, a daily count of questions on cards in the prep's decks, kept
  beside the log and merged the same way (`tallyAnswer`): the goal is
  counted off those cards, so what is held against it is too, whichever
  kind of session asked them. Read off the whole log, practice on another
  deck filled today's sessions and moved the prep nowhere.
- **A saved session keeps a history, and draws it.** Progress in its panel
  opens `saved-progress-screen.tsx`: its cards in the Progress tab's three
  groups and the ring's percentage, by days, weeks or months. A card says
  only where it stands now, so `savedLog` in the document takes one line a
  day for each saved session, written between sessions and only on a day it
  changed; a missing day reads as the one before it. The rules are in
  `saved-history.ts`. The view last chosen is the setting `chartBy`.
- **A deck says when it could all be learnt — an estimate, by
  arithmetic.** A deck's tile under Progress opens the deck on a screen of
  its own: how far it has got, every card in it by where it stands, and two
  dates — at the learner's own pace, which it names in sittings, and the
  earliest possible, with the practice a day that takes. `workloadOf`
  counts what the cards still need off where they stand: the right answers
  each level still asks, over all a card's forms, plus the later days still
  to make (`answersLeft`). Sessions are those
  questions over the length of a session times `PROGRESS_SHARE`, the part
  of a session that moves cards forward. The earliest is a calendar floor
  — `LEARN_DAYS` for a card not yet learnt, the wait for its passes for a
  cleared one, `CLEAR_DAYS` more for a sentence whose words are not
  cleared yet, and never-met cards coming in `NEW_PER_DAY` a day at most.
  It is instant, and approximate. **It restates the rules rather than
  running them, so a change to the ladder, the passes, the session mix or
  what a session deals has to be carried into it by hand** — nothing will
  fail if it is not. It replaced, in 0.287, a forecast that played the
  app's own rules forward and took most of a minute on a phone.

  A card's phase is still read over the levels it has reached, and the
  Progress screen shows it: *New* is never met, *Learning* is met and not
  yet through the steps somewhere, *Young* is graduated everywhere it is
  open, *Mature* is three weeks out everywhere.
- **One tense of a verb is ever new at a time.** Where a language lays its
  verbs out in a table — Arabic in nine persons (one *I* unless a word
  has two: `keepsApart` in `src/verbs.ts`) and three tenses, Hebrew in
  twelve and four (one *I*, *we* and *they* in the past and future unless
  a word has two, decided row by row: `keepsApartIn`), Vietnamese in
  one person and four markers — each cell of it is a sub-form, drilled and
  scheduled in its own right by the exercises every other form gets. (Where
  the language offers the practices of a tense, as Arabic and Hebrew do, it
  is the tense that is drilled and scheduled, and the cells are its persons:
  see *A tense is learnt as one thing* below. The rows still open in turn.) The
  rows open in the order the language teaches them, one waiting on the one
  above it being cleared, so the past of a verb is not asked until its
  present is known and a lapse closes the rows above. Cleared since 0.368;
  it was mastered — every cell held at a four-day gap — which no practice
  could bring forward, so the next tense came a week or more after the
  present was known. Where a language has
  no infinitive it names the cell a dictionary would list instead — Arabic
  cites the he-past — and that cell stands in for the card's own word
  rather than the two being drilled as one word twice. On those languages
  it stands in for it in the editor as well: the block asking for the
  card's own word is not shown, the cell is what the card is saved as, and
  a word first called a verb moves into that cell rather than being asked
  for twice. Where a language cites nothing — Vietnamese cites the bare verb,
  which is a word and not a cell — the block is the verb and stays.

  **No cell of the table is required, and none of them is what the card is
  listed as.** A verb is listed as its `name` — the teacher's own words for
  it, *to eat* — which is the one thing about the whole card that can stand
  for all of it, and is therefore asked for rather than offered on a verb
  whose table stands in for its word. What a save is held to besides is one
  form written with its English, whichever form that is: a teacher who has
  taught the present and not the past writes the present. The cited cell
  was demanded until 0.200, because it was also the card's face; it is an
  ordinary box now, and a card whose teacher has left it blank carries no
  word of its own and is its name and its table. `canSaveVerb` in
  `src/card-editor.tsx`. A verb card may also
  carry a sentence with its own place marked in it — `{{name}} {{verb}}
  {{object}}` — and the form that stands there is the one whatever filled
  the subject calls for, read off the number and gender its card already
  carries. See `src/verbs.ts`.
- **A verb's tenses are practised in examples of its own.** The subjunctive
  only ever there (`src/examples.ts`); the others also there, where the
  teacher wrote some (`tenseExamples`, `src/tense-examples.ts`): up to three
  a tense, written for one person and asked of each, the pronoun always
  written, with at most one blank beside the verb. They reach the exercises
  through `buildContextIndex`, as a phrase does.
- **A verb's tense is also practised as a whole.** Every question above
  holds up one form, so a verb was thirty unrelated words: nothing showed
  a tense laid out by person, or put the forms that look alike side by
  side. Where a language's verb table lists them in `practices` — Arabic
  and Hebrew, not Vietnamese, whose verb has one form for everybody — each cell
  of a tense with something to tell apart climbs five more questions, all
  in the ordinary exercise table and marked `verbDrill`:

  | | what it asks | level |
  |---|---|---|
  | `vpattern` | the tense on its own, "I get it" or "I don't get it" | 1 |
  | `vread` | the tense with each pronunciation blurred: read, uncover, say whether you read it right | 1 |
  | `vwho`, `vwhorec` | one form, read or heard: who is it about? | 1 |
  | `vrow` | the tense with its forms taken out and put back from tiles, each person in both languages | 2 |
  | `vshift` | a form already met, and the same tense for another person: two rows, one to write | 3 |

  The three asked of the whole tense (`verbDrill: "row"`) are dealt once
  per tense in a session (`withRows`) and mark every form in it, each on
  its own, from one answer (`tense` in `marksForAnswer`) — the seeing and
  the reading by the learner's own word, form by form for the reading.
  **The tense is seen before it is asked**: until "I get it" has been said
  once, `vpattern` is all a cell is dealt (`patternFirst`) — and where
  the session has a phrase or sentence that uses the verb, the table comes
  straight after it (`afterItsUse`), with no Learn more under it. **One
  table a session, and practised in it**: a session keeps one `vpattern`
  and asks `vwho` of the same tense `FOLLOW_GAP` questions later, in place
  of its last question (`oneNewTable`); after "I don't get it" that
  question follows the table's second showing (`behindItsTable`). Two persons
  spelt the same stay two rows and two tiles, either tile is right in
  either place, and either person is right in "who is it?"; "change the
  person" never asks between them. Where the tenses are cells, the cell a
  dictionary cites is asked none of them — it is met before its tense
  opens; where they are skills, it is one person of the past and is asked
  them like the rest. They are on the ladder
  for everybody, so a verb learnt before them goes back to learning until
  they are answered. On the table shown first, the letters that change from
  person to person are coloured (`src/changing-letters.ts`, 0.879). See
  `src/verb-drills.ts`, and `drillFits` for when a cell can be asked one.
- **A tense is learnt as one thing.** Where a language offers the
  practices of a tense — Arabic and Hebrew; Vietnamese's verb is one form for
  everybody and is asked as above — every tense the teacher has filled in is
  a **skill**, the way a stretch of the number line is: one schedule, one
  ladder, no words of its own, and a person drawn for every question
  (`src/tense-skills.ts`). It is stored as a form of the verb card with a
  `tense` naming its row and nothing else on it, under an id made of the
  card's and the row's (`withTenses`), so the merge between devices, the
  fold of the teacher's card and the drawer a withdrawn card waits in carry
  it as they carry any form. The persons are the cells they always were and
  keep their own states, and every answer about one is written on it as
  well as on the tense; they are never dealt, and neither is the verb's own
  word, which is the past *he* and so one person of the past like any other
  (`HELD_UNITS` in the trainer). What the persons' states decide is three
  things:

  * **whom to ask** — somebody not asked yet this sitting, then somebody
    who went wrong on this very question, then somebody not yet answered
    right on its level, then whoever has gone wrong on anything, then
    whoever has been asked it least, split by a seed that moves on a right
    answer (`drawPerson`). The person rides on the question (`person`), so
    a miss put back at the end of the session asks the same person again;
  * **how far up the tense may go** — a level is finished by two right
    answers, as everywhere, and once every person who can be asked
    something there has been answered right on it at least once (`capOf`,
    in the same map that holds a number part below its weakest word). Two
    persons spelt the same are one word, so a right answer on either
    counts for both; "I get it" is about the whole table and counts for
    nobody. A tense held there makes no passes, and the next tense opens
    only once this one is cleared with every person in it (`quietTenses`);
  * **who stands in somebody else's sentence** — a person of a tense that
    is cleared and who has not gone wrong lately (`heldStands`). A sentence
    answered right credits the tense, by the rule every word is credited
    by, and the person beside it.

  A question about the whole tense — reading the forms, filling the row —
  is one answer about the tense, right only where every person was, and an
  answer about each person on their own. Each tense starts, the first time
  it is made, where most of its persons are on each question
  (`middleState`): a learner who had the present half climbed is not sent
  back to the start, nor handed a tense they had not got.

  A verb shows one line a tense on its own screen, saying where it stands,
  who it is waiting on and who keeps going wrong (`TenseLadder`), and the
  Progress tab and the home screen's ring count each tense as a card of its
  own (`tenseCardsOf`, `asCounted`) — "to write · present" — which opens the
  verb. Anywhere a verb is one line, it stands where its tense furthest
  behind stands.

  **And every skill keeps the same rules.** A stretch of numbers, a
  sentence with blanks and a tense are all a schedule with no words, asked
  about something drawn fresh from a seed of the skill, the question and
  its right answers; all of them wait on their parts being known, mark the
  parts that stood in them, and are never further up than those parts
  allow. `src/skills.ts` says the rules once and holds the two pieces every
  kind shares: the seed (`skillSeed`) and the line a skill is held below
  (`cappedAt`, over one map of where each skill is held).
- **A word carries the pronouns its language attaches to it.** Arabic and
  Hebrew write *my book* as one word, and the same endings carry a
  preposition — عند is *at*, عندي is *I have*. Those are forms of the word,
  so they are cells of a table like a verb's: one row, a column per pronoun,
  each drilled and scheduled in its own right. A language declares the
  columns or declares none and no such table exists. The row waits on the
  word itself — it opens once the card's own word has climbed past level
  one, which is the ladder's *recognised before produced* turned sideways,
  because meeting كتابي before كتاب is meeting a word you have not learnt in
  a shape you cannot read. Which table a cell belongs to is read off the row
  it sits in, so one card never lays out both. Where the space has the
  Endings set (0.851), a chosen word's endings are also practised with the
  verb drills, named for endings ("See the pattern", "Whose is it?",
  "Change the owner"; `drillWords` on the spec).
- **A language declares the tables it lays a word out in, by name.** A
  verb's persons and tenses, the pronouns on the end of a word, the forms
  an adjective takes beside a noun, the faces a numeral wears — each a table of
  cells over the card's own sub-forms, told apart by the row a cell sits
  in. A table says what its cells wait on (the row above, as a verb's do,
  or the word itself, as pronouns do — which also means one exercise a
  level once the word is known) and whether every form carries one or the
  card does; the trainer reads those two facts and knows no table by name
  except the verb's, which its own sentence and the dictionary form ask for.
  What kind of word a card is decides which table it is offered and which
  grammar axes it is asked about — a preposition has neither number nor
  gender, a noun is asked whether it is a person or a thing — and nothing
  stored is narrowed by that: `dimsFor` is display and editing, `dimValues`
  is storage. See `tablesOf` and `WORD_CATEGORIES` in `src/languages.ts`.
  The teacher answers it in a drop-down (`WordKind` in
  `src/card-editor.tsx`), and an answer shuts to the answer with a pencil
  beside it — the same `.at-shutrow` the card's ID wears, because it is
  the same state: decided once, read often, and changed on purpose rather
  than by a stray tap. Every answer carries a line saying what it gets
  you, which is why the list inside is rows and not a track of segments.
  Where a saved card's table is laid out by one kind of word and no other
  — a verb's, in every pack today — there is nothing to choose between, so
  the answer is shown and not asked: the same row with a padlock where the
  pencil sits, as the kind of card above it wears. The question going away
  is right; the fact going with it is what left a saved verb saying
  nothing about what kind of word it was.
- **A form can be kept without being asked about, and lent without being
  asked.** A card is a word and a pile of forms of it — other spellings,
  the pronouns on its end, every person and tense of a verb — and a
  teacher may want some of that written down for a student to read rather
  than drilled. Each of those is a part with two answers on it, ticked in
  the editor under the very fields it is about:

  | | what it means | stored |
  |---|---|---|
  | on its own | dealt as a question — what it means, how it is written, how it sounds | `ask` |
  | inside sentence cards | lent to the frames that leave a blank it fills | `lend` |

  A word is usually worth both. A name is worth the second alone —
  *what does Raphael mean* is not a question — and a table written out for
  reading is worth neither. Switched off either way it stays on the card,
  keeps its recordings and keeps whatever progress a student has made on
  it. Absent means yes for `ask`, and for `lend` it means whatever `ask`
  says, which is what one tick for both could only have meant — so a card
  written before the split is read exactly as it was written. `askParts`
  in `src/card-editor.tsx` is what a teacher is shown, `isAsked` in
  `src/scheduler.ts` and `isLent` in `src/variables.ts` are what every
  reader goes through, and a card's own `drill` — which keeps a value out
  of the grids and the wrong answers as well as out of the deal — is read
  off the ticks rather than asked for a second time. A form's own table
  follows the form off *as asked* — the pronouns on the end of a word wait
  on that word being known, so under a form nobody is asked they could
  never open — and never off as lent, because lending waits on nothing.
- **A sentence is a card made of blanks, and the vocabulary fills them.** A
  card may leave a hole in itself — `اسمي {{name}}` — and the question fills
  it before anybody reads the card, with a different word next time round.
  A blank is filled four ways, in rising order of how much filing it
  costs the teacher. `{{word}}` takes any word in the language, with
  nothing written on any of them. A blank named after a **kind of word** —
  `{{noun}}`, `{{verb}}`, whichever its pack declares — takes the cards
  that say they are one, which they already did when they said what they
  were. A blank with a name of the teacher's own takes the cards that name
  it back, in `fills` — the card's **group tags**, which is a **list**,
  because a word stands in more than one kind of hole as soon as somebody
  writes a second frame about it, and saying so used to take a second card
  carrying the same word. A card written when it was one name reads as the
  list of one it always meant; `fillNames` in `src/variables.ts` is the one
  answer to what a card fills, and the server reads it through the same
  function. And a blank named after **one card's ID** takes that card and
  no other: `{{colour-red}}` asks for that word where `{{colour}}` asks for
  any of a group. The ID is the teacher's, optional, given whenever they
  want one and stored in `ref`; `cardRef` reads it and narrows it the way every
  other name that goes between braces is narrowed, so what the editor
  checked and what the server stored cannot come apart. All four kinds of
  name are one namespace, because all four are what a sentence writes
  between braces: `refClash` refuses a name that another card's ID,
  anybody's group tag, a kind of word the language declares or the built-in
  `{{word}}` already answers to, while the teacher is still looking at it.
  It is the editor that refuses, not the server, so a name that collided
  before the rule existed is stored and read as it always was.
  Every form of a filler lends itself, not only its
  own word: a plural stands in a sentence its singular does not.

  **A building block is cleared before anything is built from it.** A
  building block is any card used inside another card: a word in a
  sentence's or a conversation's blank, a word of a number or a time, the
  noun a number counts. It stands there only once the learner has
  cleared it — been up every level of its own ladder — and in the form
  it is shown in: the feminine an adjective agrees into, the person of a
  verb, the face a numeral wears inside a bigger number, the plural after
  three. One bar for every question the sentence asks (`valuesAt` in
  `src/variables.ts`, `standsAsShown` in the app). A combination that
  cannot be made yet is passed over for the next one rather than waited
  on. A card or a form that is never asked on its own — a name, or a
  plural kept only for sentences — can never be cleared, and is
  introduced by the sentence instead, read off the sentence's record of
  having met it. A sentence or a number part waiting on its building
  blocks holds no place among the new words (`waitsOnBlocks`), since the
  places are how those words come in. A card with a blank in it never fills
  one — a sentence dropped into somebody else's hole is a sentence with a
  gap where the point was — and `{{verb}}` on a verb card's own sentence
  means its own place in it rather than any verb, which `ownSlot` in
  `src/verbs.ts` is the one answer to. A word whose forms agree with what
  they stand beside — an adjective, a number — stands in a blank as its own word,
  and the sentence goes back to its card for the form the first other
  blank calls for (`agreedValue` in `src/verbs.ts`, `agreeTook` in
  `src/review.ts`): the cell a column picks, the word where none does, and
  nothing where the cell is blank. **A verb drawn into a sentence card's
  blank agrees the same way**: its row is the cell's — a blank narrowed to
  the past lends the past — and its column is the first other blank's, a
  pronoun naming it (`person` on the card) and a name or noun picking it
  by number and gender, exactly as a verb card's own sentence reads its
  subject. A partner that names no column, or a cell the teacher left
  blank, is a sentence not asked. Such a blank lends a verb **once per
  tense** rather than once per cell (`rowLead`, read by `blankAdmits`
  where the blank has a partner — `partnerOf`), so the count of sentences
  is the count a learner meets; a verb beside no other blank takes every
  cell in turn as it always did, and so does one in a language whose
  table has one column.

  **Every blank changes each time (0.869).** `valuesForTurn` in
  `src/variables.ts` moves all of a sentence's blanks on each right answer,
  and still reaches every combination before repeating one. The editor
  tells a teacher what several blanks do to a card, in one line and a sheet
  (`BlanksGuide`).

  **And a blank can be told which other blank it agrees with.** The first
  other blank is right for "{{noun}} {{adjective}}" and wrong for
  Palestinian Arabic's عطشان، بدي مي, which drops the pronoun: there the
  adjective has to follow the verb, which comes second. So a sentence may
  link a blank to another by name, or to nothing (`NO_PARTNER`), stored as
  `agrees` beside `tenses` and read through `slotLinks` and `partnerOf` in
  `src/verbs.ts`. A blank something follows is never turned round to
  follow it back, so the verb an adjective is linked to goes through its
  persons; the editor offers no link that would make a ring, and a blank
  nobody linked keeps the old rule. What the adjective reads off a verb or
  a pronoun is the person it is in, and what the language says that
  person is — `is` on each column: *I (f)*, *you (f)* and *she* a feminine
  singular, *we*, *you (pl)* and *they* a plural of people (`asSubject`).

  **One "I", said by a man or a woman (0.851).** A column whose pronoun is
  the same word as another's (`samePronoun`: Arabic's and Hebrew's "I
  (f)", Hebrew's "we (f)") has no pronoun card and no row on Pronouns; a
  sentence with "I" is filled as a man and as a woman in turn
  (`speakerVariants`, `speakerTurn`) wherever the answer differs, and who
  says it, or is spoken to, is a quiet line under the sentence ("Said by a
  woman", `said` on a fill) rather than "(f)" in the English. And a
  column can be optional (`optional` on the person): Arabic's women-only
  plurals, switched on for a whole space from the Pronouns or Attached pronouns screen
  (`set-space-columns`, `setColumnSwitches`). Why: DECISIONS.md.
  `agreeTook` fills a blank after the one it follows, so a chain reads
  the form its partner ended up as.

  **And linked to nothing, an agreeing word goes through every form.** An
  adjective or a demonstrative with no blank to follow stands in a
  sentence as its own word, which is right for "the weather is
  {{adjective}}" with the noun written out and wrong for "what is
  {{this}}?", which wants هاد, هاي and هدول in turn. So such a word lends
  its whole table (`lendsForm` lends everything now), and `blankAdmits`
  takes its own word only, unless the blank is linked to `NO_PARTNER`
  (`linkedToNothing` in `src/verbs.ts`): then every cell, and the own word
  only where no cell it lends is spelt the same. A sentence's only blank
  is asked this as *Which forms it uses* — `agreeingBlanks` offers it
  where an agreeing word stands behind it — and nothing changes for a
  sentence until a teacher answers it.

  **A pronoun reads three ways in English, and the blank says which.**
  Arabic and Hebrew drop *to be* in the present — أنا تعبان is *I am
  tired* — and ask a question without moving anything, where English turns
  *I am* into *am I*. So one pronoun card fills three blanks that differ in
  the English alone: `{{pronoun}}` reads *I*, `{{pronoun-is}}` reads *I am*
  and `{{is-pronoun}}` reads *am I*, while the script and transliteration
  are the pronoun as it is and a verb beside it agrees the same way
  through any of them. The readings are worked out from the pronoun's
  English (`beReadings` in `src/variables.ts`, which is about English and
  nothing else), shown filled in on the Pronouns screen, and stored on the
  card as `enIs` and `enAsk` only where a teacher wrote something else —
  so a pronoun written before this reads correctly without being opened.
  A value carries them as `readings`, by blank name, and `fillText` puts
  the reading in the English where the blank asks for one. Both names are
  reserved the way `{{word}}` is. The screen a blank is chosen on
  (`BlankScreen` in `src/card-editor.tsx`) lists the pronoun once, and
  choosing it turns to the three readings, which is what put that picker
  on a screen rather than a sheet.

  **In a language with classifiers a noun also stands with its own in
  front** (0.965): `{{noun-classifier}}` is *con mèo* where `{{noun}}` is
  *mèo*. It changes the script rather than the English, works on any name a
  noun answers to, and is filled only by nouns whose card says theirs.

  **And a noun reads the same three ways, with *is* or *are* by its
  number.** بيتي كبير is *my house is big* and بيوتي كبار *my houses are
  big*. A teacher can write *is* into the English for a singular, but not
  a word that is *is* beside one form and *are* beside the next, so a
  noun fills `{{noun-is}}` and `{{is-noun}}`, and the `-is` / `is-`
  readings of every tag and ID that reach it. The verb is read off the
  form's number, not its English (`nounNumberOf` and `nounReadings` in
  `src/variables.ts`): a plural, dual or counted plural is *are*,
  anything else *is*, and a pronoun on the end takes the number of the
  form it is on. The blank screen asks for it only where a noun behind
  the blank has a plural (`nounsBehind` in `src/card-editor.tsx`), then
  asks the pronoun-on-the-end question as a second step (`next` on a
  `Reading`). Where an adjective reads the same `-is` about a person, the
  nouns in that blank stand aside (`besideAdjectives`), as they did
  before nouns read at all.

  **And an adjective can say who, with the pronoun left out.** تعبان
  answers "how are you?" by itself, and تعبانة اليوم is *I am tired today*
  with no word for *I*. `{{adjective-is}}` is that blank: every adjective
  fills it once for each form it takes about a person — the persons of
  the verb table, read through `asSubject` and the agreement table exactly
  as a pronoun beside the adjective would be — and the English of each is
  every person that form fits, as alternatives: *I am tired / you are
  tired / he is tired*. Which form it is — *masculine*, *feminine*,
  *plural* — is said beside the sentence in a word, by the name its
  agreement table gives it (`tag` on the value, carried as `tags` by
  `fillForm` and shown by `lentTags`), never written into the sentence as
  a note. `aboutPersons` in `src/languages.ts` makes
  those values and `lendsInto` hands them to all three readers of a blank;
  `fillEnglish` in `src/variables.ts` puts each alternative into the whole
  sentence before joining them, so a learner turning تعبان اليوم into
  English is right with any person it fits, and one asked to write it is
  shown one person at a time. The value is already agreed, so `agreeTook`
  leaves it alone and the Blanks section asks it nothing. Offered as the
  second step of choosing an adjective blank, where the language's verbs
  say who each person is (`saysAboutPersons`). Marking English accepts a
  person note left off or typed — *you are tired* for *you are (m) tired*,
  and the other way round — and no other bracket (`PERSON_NOTE` in
  `checkEn`).

  **And both readings belong to any name, not only the kind.** A group tag
  or a card's ID with adjectives or pronouns behind it is read the same
  way: `{{feelings-is}}`, `{{tired-is}}`, `{{is-ana}}`. `readingNames` in
  `src/variables.ts` is the one rule, and the three names above are it
  applied to the kind of word. Only an adjective or a pronoun fills a
  reading, so a tag with nouns in it lends its adjectives alone; the blank
  screen asks the second question wherever there are any.

  **And a list of cards shows a language's pronouns as one entry.** The
  Pronouns screen writes a card per person, because each is practised,
  recorded and lent on its own — but a teacher wrote them as one set, on
  one screen, and a list showing eight tiles for it was showing storage.
  `groupPronouns` in `src/card-facts.ts` folds them into a *Pronouns*
  entry where the first of them stood, which opens that screen; only the
  list draws it, and every other reader still sees eight cards. Anything
  done to a selection goes through `pickedCardIds`, which opens an entry
  back out into its cards. A pronoun saved before the screen existed
  carries no person and stays a tile of its own.

  **A pronoun is asked who it is, singular ones first (0.852).** On a card
  the Pronouns screen wrote, the choose-the-meaning question reads "Who is
  it?" and offers the other pronouns most like it (`whoIsItWording`,
  `pronounLookAlikes`); a recorded one is also asked it heard, as a
  question of its own (`rec2who`, 0.853, asked of a pronoun only). The plural ones wait, quiet, until every singular
  one is learnt (`quietPronouns`), and the sentences they fill wait with
  them. A module holding the Pronouns set with no sentence that has a
  pronoun blank says so, with "Write one" (`hasPronounBlank`, 0.855). Why:
  DECISIONS.md, "Hebrew's endings, 'Who is it?', pronouns singular first"
  and "Pronouns in context".

  **Vietnamese's "I" and "you" are pairs of people (0.925).** A language
  whose pack has `people` (rows of `src/people.ts`: who is spoken to; the teacher writes the words)
  has a People word set in place of Pronouns, edited in
  `src/people-editor.tsx` and saved as one card a row, with the row's id as
  the card's `person`. Each step is a group with a page of its own and goes
  in a module by itself (`PEOPLE_GROUPS`, 0.928): `groupPronouns` lists an entry for each,
  with its `step`. A row is taught if its words are written; cleared and
  saved, its card is kept and switched off (`isPersonOff`, 0.961). Each word of a pair is
  recorded once for every pair that has it (`wordClips`, 0.964). A pair's card holds both its words, and lends them to
  the blanks `person-i` and `person-you` together; `person-he`,
  `person-she`, `person-us`, `person-we` and `person-they` are filled from
  the others. Those blanks are written in the sentence only, never in its
  English, and the line under the question says who is meant. A pair is
  asked its meaning and "Who says what?" (`whosays`, `src/who-says.tsx`),
  no other exercise. What the learner says is limited to the pairs of the
  sex they chose (`self` in `src/learn-ways.ts`); what they read or hear is
  not. In a conversation both blanks play one member of the cast, the
  couple (`COUPLE` in `src/cast.ts`): whoever speaks first says one pair, and
  whoever answers says the pair with its words the other way round, or the
  same one where the row is `mutual`. Why: DECISIONS.md, "Who is talking to
  whom is part of the question".

  **A blank says whether its words carry a pronoun on the end.** A noun
  with its attached pronouns written out lends every one of them, so
  "how was {{day}}?" used to be met as *day*, *my day* and *his day* in
  turn. A sentence now narrows such a blank the way it narrows a verb
  blank to tenses, in the same `tenses` list: the attached table's own row
  admits only the forms with a pronoun on the end, and `BARE_ROW` only
  the forms without — see `blankAdmits` in `src/languages.ts`, which every
  filler of a blank goes through. The blank screen asks it as a second
  step, as it asks a pronoun's reading, only where some word behind the
  blank has those forms (`endsBehind` in `src/card-editor.tsx`), and the
  Blanks section shows the answer to be changed. A blank that has not
  said admits both, which is every sentence written before this.

  **Two answers let a form into a sentence, and the screen says which
  shut it.** A word's own "Inside sentence cards" tick says whether a form
  may be borrowed at all; the sentence's blank says which kinds of form it
  wants. A form is used only where both allow it, so a blank can come out
  empty with neither answer wrong. `whyStarved` in `src/card-facts.ts`
  names the cause — nothing fills the name, the words keep the forms asked
  for out of sentences, or none of them has such a form — and the editor
  says the way out for each. The count of words behind a pronoun-ending
  choice counts only forms their cards lend.

  **Only a sentence may have a blank in it, and a sentence is one because
  the teacher said so.** The editor asks which kind of card it is — a word,
  a sentence, or a conversation — and that answer is now kept, in
  `sentence` on the card, which `isSentence` in `src/variables.ts` is the
  one answer to. It used to be read off the braces instead, so the question
  was thrown away the moment it was answered and worked out again from the
  words each time the card was opened: a sentence typed out before its
  first blank came back as a word, and a blank typed into a word made it a
  sentence whether or not anybody meant that — on a word with a table under
  it, hiding the table and offering to drop every box in it on the next
  save. A card written before this carries no answer and is read the way it
  always was, which is the whole of the migration and leaves nothing to
  rewrite: a card with a hole in it was a sentence then and is one now, and
  pins the answer the next time it is saved. The other half of the rule is
  a refusal — `strayHoles` in `src/card-editor.tsx` stops a save of any
  card that is not a sentence and has braces in one of its own forms, and
  names the one way out, which is to take them out. To have the sentence
  you start one, which is the rule below.

  **And what kind of card it is, is settled before the editor opens.**
  New card asks which of the three — `NewCardKind` in
  `src/card-editor.tsx`, over `shapeChoices`, which is the one list of
  what the three are and what each means — and what comes up is a screen
  for making that one, named for it and asking nothing further about it.
  The editor says what the card is and never offers to change it; a card
  that exists answers for itself through `shapeOf`. A card is what a
  student's whole record hangs on, what every other card's blanks are
  written against, and the three kinds are asked, dealt and filled in
  three different ways, so a card changing kind is a card whose past means
  something it no longer is. It was the first field inside the editor
  until 0.187, which put a teacher in a screen for making a card before
  asking what sort of card it was going to be — and before 0.180 a word
  with no table could be called a sentence and back again. Whoever wants
  the other kind wants another card. The same rule holds where the editor
  cannot be reached — `keptKind` in `server/api/courses.js` takes a saved
  card's kind from the card as stored, through the same `isDialog` and
  `isSentence` the app reads it through, so a stale build or a queued save
  cannot change one.

  **The editor's Blanks section is four named subsections, and they are
  not the same shape, because they are not the same question.**

  *Blanks in this card* is a **readout with one question in it**. What a
  card leaves is written in its own words — the braces are in the text —
  so the holes are a fact about the card and most of this subsection's job
  is to say what that fact is worth: each hole, and, when one is pointed
  at, the words that will go in it. That last is the only place a teacher
  can see whether the right vocabulary is behind a blank without leaving
  the card. A blank lives in the fields, so that is where it is put in and
  taken out; every field with words in it must leave the same blanks, and
  `slotTrouble` refuses the save and names the field that is short of one.

  **And which tenses a blank asks its verbs for, which is the one thing
  about a hole that cannot be read off anything.** A verb card is right to
  carry every tense — that is what the table is — and the sentence is what
  says when the thing happened: "Yesterday {{name}} {{verb}} an apple" was
  met as the present, then the past, then the command, and two of those
  say something nobody means. So under a blank that verbs fill is a tick
  per tense, in the order the language teaches them. **Nothing ticked is
  every tense**, which is what every card written before this says and what
  a frame about nothing in particular wants, so unticking the last one is
  how the narrowing comes off and there is no third state to explain.
  A word narrowed to the past stands in the hole **through its table and
  nowhere else** — the dictionary form is in no row, and Arabic's is a cell
  the table already lends — while a word of a kind that has no tenses, a
  name in the same hole, is there whatever is ticked. `slotRows` and
  `standsInRows` in `src/verbs.ts` are the two halves of the rule and know
  no language; `tensedOf` and `blankAdmits` in `src/languages.ts` are which
  kinds of word have tenses to be asked about, which is why a pack whose
  verbs take one form is asked nothing. The question is offered wherever
  the *words behind* a blank have tenses rather than wherever the blank is
  named after the part of speech, so a teacher who gathers their verbs
  under a tag of their own is asked too — `tensedBlanks` in
  `src/card-facts.ts`. Stored on the form beside the holes it is about, and
  read by the session, the teacher's preview and the read-out through the
  one door they all ask this at.

  **And it is put in rather than typed.** Under each of a sentence's three
  fields is a **bar**: a chip for every blank the card knows, and a button
  for one it does not. A chip the field already has reads as a fact about
  it; one it has not is a tap from being in it, at the caret — which is the
  whole of keeping the three fields in step, a rule the save has always
  enforced and never once helped anybody keep. Dragging a chip instead puts
  the blank exactly where it goes, and moves one already there: while a
  chip is held, a **rail** appears under the field showing the sentence as
  its words with a target in each gap. **The gap and not the character is
  the unit**, for two reasons — nobody puts a hole in the middle of a word,
  so word-sized targets ask for the accuracy a thumb has; and asking the
  browser which of its own elements a finger is on has one answer in every
  script, where measuring laid-out text a second way does not. `dropRail`,
  `withSlotAt`, `withoutSlot` and `movedSlot` in `src/variables.ts` are the
  string rules, spacing a blank like the word it stands in for and never
  letting one land inside another; `BlankBar` in `src/card-editor.tsx`
  draws them. The **sheet** behind the button lists every name that means
  something in this language — any word, each kind of word, each group tag,
  each card's own ID — with what would stand in the hole and how many words
  are behind it today, counted through `fillsOf` so it is the number the
  question will actually find. A name nobody has written yet is offered as
  what it would be: a new group tag, waiting for the cards that say they
  are in it.

  *Examples of this card with filled blanks* is the card as a student will
  actually meet it, and **all of it**: every word behind one blank, every
  pair of words behind two, each in the script, in how it is said and in
  what it means, filled from the words that exist today. It is a list to
  be read down — whether the right vocabulary is behind a blank, and
  whether every one of those sentences says something — and that question
  is asked of the whole list or not at all, which is why it stopped being
  the three examples it printed as a preface to the holes.

  **It is folded away until it is asked for**, on every card, because what
  a frame the whole collection fills is met as is hundreds of sentences,
  and a section that opened on them would put the rest of the card below
  them. Its heading says how many are in there, which is the answer a
  teacher wants oftener than the sentences, and so does the section's own
  line — `combos` in `src/card-editor.tsx`, counted rather than built, so
  it is there while the list is still folded. `EXAMPLES_CEILING` is the
  only thing that shortens the list, and only on a card met as more
  sentences than a screen will draw at once, where the foot of the list
  says so and says how many there are. Empty where a blank has nothing
  behind it, which is its own answer, and said in a line.

  **And the card list narrows by a blank, from either side of it.** Teaching
  → Cards has a *Blanks* filter: which side a card is on — it leaves one,
  it fills one, or it fills none — and, for the first two, a list of every
  blank anybody has written, each saying how many cards leave it and how
  many fill it. The two sides are never the same card, because a card with
  a hole in it fills nothing; ticking `{{name}}` and switching sides is
  therefore how "what is going on with this blank" is answered — the
  sentences that ask for a name, and the names. `filterCards` and
  `blanksInUse` in `src/spaces.tsx`, both read off the cards in hand, so a
  blank appears the moment a card writes it and goes when the last one
  stops.

  *The card's ID* is the name this one card answers to, and it is
  **optional** — a card is its words, and a name for pointing at it is a
  thing a teacher wants while writing the sentence that points, which is
  usually another day. It is offered on every card and demanded of none;
  what a save does refuse is a name something else already answers to,
  whatever the card's age, because two cards answering to one `{{x}}` is
  the one thing an ID is for preventing (`refOk` in
  `src/card-editor.tsx`). What it says back is as short as it can be: a
  name that is free gets a green rim and no sentence, and the only line
  here is for a name something else answers to, which names what
  has it. It is typed once and then **shut** — the tick beside the box,
  which lights only on a free name — because an ID is written once and read
  a hundred times, and a box you can type in is a box you can type in by
  accident. The pencil opens it again, which is the state a saved card
  arrives in.

  *The card's group tags* is the opposite job, and there a list is right:
  what a card fills is nowhere in its words and nothing can be read off, so
  it is the teacher's answer and this is where they give it — a box that
  names a new group, above the groups somebody has written, with this
  card's ticked.

  **Two runs, because a card wears two sorts of tag.** The first is what
  follows from the card: the kind of word it says it is, and `{{word}}`
  where it is one, each filled with nothing ticked (`fillsOf`). Those are
  shown flat rather than ticked — the answer to them is the kind of word,
  further up the screen — with the ones this card actually fills marked,
  and every one of them saying how many words are behind it. They were left
  out until 0.189, on the grounds that a tick for one would do nothing,
  which is true and was the wrong conclusion: it left a teacher reading a
  list of the blanks their card fills that did not have the commonest two
  in it. The second run is the tags somebody wrote, ticked, each with the
  pencil that renames it — because a tag is a name several cards share and
  the only place a misspelt one is visible is a card that has it. What that
  run offers is what somebody *wrote* rather than what is not built in,
  because a language may declare a kind of word whose name a teacher also
  uses by hand — Arabic declares `name`, and `{{name}}` is the oldest frame
  in the app. A card that leaves a blank of its own fills none, so on one
  of those the subsection says that rather than offering a control there is
  no answer to.

  **And beside the pencil, on a group cards actually fill, the bin that
  takes it off all of them.** For the same reason the pencil is there, and
  offered nowhere else: a group nobody wants any more is only visible from
  a card that is in it. There is no "only here" to ask for — taking this
  card out of the group is the tick two rows to the left — so the one
  question is whether to do it at all, and what it asks is what it costs:
  how many cards lose the tag, that they lose nothing else, and that the
  sentences leaving a blank of that name go on asking for it with nothing
  to fill it. It is called *taking a group off every card* and not
  *deleting a tag* because that is all it is: `droppedIn` in
  `src/variables.ts` takes the tags off the words and never the braces off
  a sentence, so a name outlives the last card that filled it for exactly
  as long as some sentence still writes it. Rewriting those sentences would
  be acting on an absence — the teacher said nothing about them. The editor
  holds one card, so the answer travels out beside a rename's and the Cards
  screen does the walking, after the renames and over the same pool, so a
  tag renamed and then taken off in one sitting comes off where it landed.

  **Renaming either asks one question: does the name follow, or does this
  card alone move?** A name lives in two sorts of place — on the card that
  answers to it, and in every card that asks for it — so changing it here
  and nowhere else is a real answer and so is changing it everywhere.
  *Everywhere* rewrites the braces in every field of every form and every
  turn of every card that writes the old name, and swaps the tag on every
  card that carries it (`renamedIn` in `src/variables.ts`, which comes back
  null for a card nothing moved in, which is almost all of them). *Only
  here* leaves them: an ID renamed alone is a card with a new name while
  the old sentences go on asking for the old one, and a tag renamed alone
  is this card leaving the group for one of the new name. Neither is safe
  to assume, so neither is the default and both buttons say what they will
  do. The editor holds one card and saves one card, so it carries the
  answer out with the card being saved and the Cards screen does the
  walking — the same `sendOrKeep` every card goes through, in a loop, so a
  rename made on a train is kept and sent like anything else.

  **The braces are how a card is stored and not how one is written.** A
  sentence's fields draw each blank where it stands, as a pill: dragged
  along the words to move it, crossed off to take it off the form's three
  fields together. `BlankText` in `src/card-editor.tsx` is that field — a
  contenteditable box the app draws, which is why nothing in it is
  repainted while anybody types — and `dropBlank` beside it is what a
  cross means. The bar under each field keeps what the words cannot say:
  the blanks the card leaves that this field has not got, and the button
  for one nobody has written yet. Every gesture ends in the same string
  rules, `withSlotAt`, `movedSlot` and `withoutSlot` in
  `src/variables.ts`, which is where a blank's spacing is decided. No
  screen shows the braces: a card listed anywhere draws its blanks the
  same way, through `splitSlots`.

  **Which way such a field reads is decided by its words and not by its
  blanks.** A blank is named in Latin letters whatever the card is written
  in, so `dir="auto"` — which reads the first strong character of
  everything in the box, the pill included — laid an Arabic sentence
  beginning with a blank out from the left, and did the same to a field
  holding nothing but blanks, which every field of a frame is while one is
  being written. `wordsDir` in `src/variables.ts` is the one answer to it:
  the blanks are passed over, what the teacher wrote decides exactly as
  `dir="auto"` would have decided it, and a field with no words in it yet
  takes the language's own direction. The rail a blank is dragged along
  asks the same function, so the words on it stand where the words in the
  field stand and the gap under a thumb is the gap it looks like.

  **Answering a sentence credits the words that stood in it**, on the form
  that was actually shown — the feminine an adjective agreed into, not the
  word it came from. Three limits, in `fillerMarks` in `src/grade.ts`: only
  a right answer counts, because a sentence cannot say which part of it was
  wrong where a grid can; a word's own schedule moves only if it was
  already due, as a word dealt into a grid to fill it out does; and a
  sentence keeps a review up to date without opening a rung the word has
  never been asked on its own, because the top of the ladder is writing a
  word with nothing on the screen to go on. A card that is not practised in
  its own right — a name — is left to the frame's own `met` record, and a
  verb's own place in its own sentence to its table's gate.
- **A scene is lines in order, and its blanks are one cast.** A scene is a
  **conversation** — speakers, a part for the learner, the reply to choose
  and the order to restore — or a **text**, prose nobody speaks, learnt a
  sentence at a time and read through as one paragraph at the end. Either
  is also asked for **a
  word taken out of one of its sentences**, chosen out of four and then
  typed (`gap2pick`, `gap2ar`): the scene's own text is all they need, so
  a text with no meaning or recording has more to it than reading. The
  word is every one of three letters or more in turn, and every shorter
  one that a card of the learner's teaches on its own (`gapsOf`, `gapAt`,
  `taughtShortGaps` in `src/dialogs.ts`), walked by the scene's count of having been asked
  and fixed for the question when it is cast (`castGap` in the trainer),
  and the wrong ones are the scene's own words first, never one still
  standing in the sentence on screen. Where its sentences carry their
  English, a scene is also asked **a sentence's meaning, and the sentence
  from its meaning**, both chosen out of four (`sen2en`, `en2sen`;
  `meantAt` and `sentenceOptions`), walked the same way; and the typed
  missing word shows that sentence's meaning under it as the clue.

  **A text asks these of each sentence, not of itself** (`bySentence` on
  the four, `dialogRoleOf` in `src/offers.ts`): every sentence keeps its
  own progress, so a sentence missed is the one that comes back, and each
  is shown alone with its meaning before its first question
  (`withReadThroughs`). The whole text is read through once every
  sentence is cleared (`sentencesCleared` in `quietUnits`), and the
  progress a text made before 0.434 is handed down to its sentences once
  (`carryToSentences`). A sentence not yet met waits until its words
  are known — every word card found in it (eight in ten until 0.820), each
  with the bottom of its own ladder cleared (`sentenceWaits`, matched by
  `sentenceWords` in `src/sentence-words.ts`), in a text begun before as
  much as a new one, since progress handed down is not practice
  (`practisedAlone`); a word with no card, or whose card is never asked on
  its own, is not counted. Since 0.820 a conversation's lines and a phrase
  or sentence card wait the same way, the whole conversation with any of
  its lines, and so do the example sentences a word is shown in
  (`knownContexts`): those whose other words are known. The editor lists the words with no card under each sentence, with a
  warning when a sentence passes the language's `longSentence` (twelve
  words unless it says otherwise). One kind with a subtype, the way
  a word is one kind whether it is a noun or a verb: `sceneKind: "text"`,
  absent on a conversation, read through `sceneKindOf` in `src/dialogs.ts`,
  and changeable, because a line's progress means the same in either.

  **A line may be picked from a sentence card** rather than typed: `from`
  on the line names the card, and the line carries the sentence's words as
  a copy that `pickedLine` refreshes wherever the sentence can be read —
  the editor on opening, the server on saving the scene and again on every
  download to a student. A picked line is reviewed on its sentence card,
  not on the scene (`lineGate` in `src/review.ts`).

  **Every blank of a scene plays a member of its cast** (`src/cast.ts`),
  by default the member named after the blank, or another one named in
  the line's `roles`. A member draws one card for the whole scene and each
  line takes the form of it that its own blank admits, so "{{name}} lives
  here" and "{{name}} likes it" are one person, and *the house* and *my
  house* one house. Two members never draw the same card. `sceneFill` in
  the trainer fills the whole scene once, for every question about it, and
  the editor's *Who is who* counts the words behind each member from the
  same function.
- **A sentence is shown once a teacher has read it.** A frame is filled by
  rules — the kind of word that fits, the form that agrees, the cell of a
  verb's table — and a language is full of the places a rule is right in
  general and wrong in the case: *I drank a bread* is grammatical and
  nobody says it. So every sentence a card makes waits for a teacher before
  a student meets it. `src/review.ts` is the whole of the rule:
  - **A sentence is named by what a student sees** — `sentenceKey`, a
    fingerprint of the filled script, pronunciation and meaning. A card's
    `review` holds the fingerprints approved (`ok`) and struck (`no`), so
    an edit needs no bookkeeping: change the frame or a word that fills
    it and the sentences it makes are new words, not on the list, and wait.
  - **The teacher's list is the student's list.** `sentencesOf` walks the
    combinations in the order a device does and takes the agreement step
    too (`agreeTook`, `finishTook`, shared with the trainer), so the
    feminine a student is shown is the feminine the teacher approved.
  - **A device shows a reviewed card only in approved sentences.**
    `fillFor` in the trainer walks forward from the turn to the next
    approved one; none approved is no question. A card with no `review`
    — every card written before 0.246 — is asked as it always was, and
    sits on the teacher's list until it is reviewed. The server starts an
    empty review on a card that makes sentences when it is made, or when
    the words it is filled into change (`save-card`), and only
    `review-card` fills it — a merge of approvals, strikes and clears.
  - **Past `REVIEW_CEILING` sentences a frame cannot be approved**, because
    nobody reads three hundred sentences; the review screen offers to
    narrow a blank instead (`narrowed`: the blank renamed to a group of the
    teacher's own, and the words they tick tagged with it).
  - **A report names the sentence.** The trainer puts `reviewKey` on the
    filled question and a report carries it as `sentence`; `my-reports`
    hands an administrator the reports (teachers too until 0.412), where
    one tap strikes it. `src/review-sheet.tsx` is the three screens.
  - **Numbers and times are sent as saved.** They run to millions, so
    nobody reads them sentence by sentence: students are sent the version
    recorded under `syssigned:`, and since 0.325 every save records its
    own version there (`save-system`). There was a separate Publish step
    (`sign-system`, still answered for old builds); it was one decision
    split over two buttons, and the second was the one forgotten.
- **A deck says how well it is built to be learnt from.** Every module under
  Teaching › Modules carries a quality out of 100, in green from 80,
  amber from 50 and red below; the deck's own page shows it large on its
  Quality tab (0.753), with the three changes that would raise it most
  folded under it. Teachers only.
  The owner's rules, in `src/module-quality.ts`:

  | part | points | what earns it |
  |---|---|---|
  | words met in sentences | 45 | every form a student is asked, in sentences of the same deck: three for the word itself, one for each other form. A card is half its own word and half its other forms, and every card counts the same |
  | no untaught word | 25 | the share of sentences, and of a verb's own examples, using no word not yet taught (a card never practised teaches nothing). Taught means, for a unit, by it or an earlier unit of the path; for a deck in a course, by any module of the course; for a deck in no course, by its own cards (0.828) |
  | sentences well made | 5 | the share linked to a word card, and whose blank makes a sentence a student meets |
  | earlier words back | 5 | a unit of a path only, read in the course its page was opened from: the share of its sentences holding a word an earlier unit teaches, half of them for full marks |
  | recordings · pictures · pronunciation · reviewed · no repeats · not too long · a scene | 5 each | the share of forms and sentences with a recording, of nouns (unless the teacher ticks "No picture fits", `noPicture`) and of other words that have one with a picture, of forms and sentences with pronunciation written, of cards with blanks fully reviewed, of words on one card only, of sentences no longer than the language's long mark; and whether there is a conversation or text |

  A sentence is a phrase or sentence card, or a line of a conversation or
  text. A word is in one through a link the teacher confirmed, a blank it
  fills — exactly the forms that blank can take, in the sentences review
  lets through, so one sentence card can cover every form — or a verb's own
  examples. Names, and cards there only to fill blanks, are not asked to be
  in sentences, nor are forms switched off. A check with nothing to measure
  (pronunciation in Vietnamese, review where nothing has a blank) shares its
  points among the rest; a deck with no sentences is not spared, and a deck
  with nothing to learn from shows no number. It reads the deck and nothing
  about students. The sentences a blank makes are the list review already
  works out, and finding unknown words in a sentence goes through `keyed` on
  the language's context, a lookup rather than a comparison per word, which
  is what lets every deck in the list be scored at once. A module's
  Quality tab shows the three suggestions worth most, any about words the
  course doesn't teach, and the rest behind "more"; opened, each lists its
  cards as rows saying what each lacks (0.812), with the teacher's own
  card to add for an untaught word, Make a card, Write a sentence, and
  their sentences elsewhere that would count (0.813), and Yes or No to
  each word the app spotted in a sentence (0.814). Every Add there is
  offered only where it would raise the score, and an Add under a sentence
  links that sentence to the card (0.816); a card whose Add would not is
  left out, with its word (0.817). Where what it found is another form of
  a card, not its word, the tab names that form (0.818). Tests:
  `tests/module-quality.test.mjs`; why: DECISIONS.md, "A deck's quality
  (0.461)", "The Quality tab says what each card is missing (0.812)" and
  "The Quality tab uses what the teacher already has (0.813)", "Spotted
  words are confirmed on the Quality tab (0.814)", "Following a Quality
  suggestion never lowers the score (0.816)", "The score after a review
  against the research, and sentences that wait for their words (0.820)".

  **Improve (0.857)** opens when the Quality tab is held, and nothing on
  the tab says so: a text for an LLM, holding the module, its suggestions and
  the teacher's other cards, and a box its answer is pasted into, checked
  card by card with the score they would give: each opens in its place in
  the list to be accepted, edited or rejected, and only what is accepted is
  saved, for review or published (0.860). The teacher says what the module is
  about and how many words and cards may come in; what is over is set apart,
  and cards off the topic can be suggested for taking out (0.865). It asks
  for sentences with two blanks first, about six sentences a card (0.869). `src/improve.ts`, `src/improve-screen.tsx`; tests:
  `tests/improve.test.mjs`; why: DECISIONS.md, "Improve, behind a hold on
  the Quality tab (0.857)". The App admin can switch it off for a space
  (0.858), under the space's Features.

- **A course's path: units, in order (0.613).** A course holds a second
  kind of element beside its decks: the **unit**. Underneath, a unit is a
  deck with `unit: true`; a course lists its units in `path`, in order,
  drafts included, and everything else about the path is per course too,
  because one unit can be in several courses. Two principles govern it:
  **cards are free objects** — a card can be in any number of units, decks
  and courses, and nothing about where it already is may block adding it
  somewhere else — and **progress belongs to the card**, so a card cleared
  anywhere is cleared everywhere and nothing about the path stores
  progress of its own. The word *unit* alone is taken in the code (`Unit`,
  `unitsOf`, `quietUnits` mean one form of a card that can be asked), so
  the thing here is a *path unit* in code and "Unit" only on screen.

  **The rules, in brief (the owner's, R1–R37 and A1–A7 in the plan).** A
  unit holds word cards, at least five sentences with a blank, and at most
  one text or conversation at the end. Each blank needs five different
  words a teacher approved in it, from this unit, the published units
  before it on that course's path, or names kept anywhere; every word of
  the unit is in one of its sentences, numbers excepted. A unit is
  published per course once that holds, and stays live with a warning if
  an edit breaks it later. Units open in order: the first always, the next
  once every word and sentence of the one before is cleared — the text
  need not be read — and once open, never closed again. A teacher may open
  any published unit early for the class. A new word comes as soon as any
  place it lives is open; a word already met is never held. A learner can
  look inside any unit, practise an open one alone, and mark an open one
  as cleared, which clears its words and sentences everywhere and makes
  nothing learnt. Word sets in a unit — pronouns, number and time parts —
  wait for it, count toward it and are cleared with it. Ordinary decks are
  unchanged and always open.

  Every rule lives in `src/path.ts`, which is pure and read by the app and
  the server alike. `pathRows` says where a learner stands: the first unit
  is open; a unit opens when every unit before it is finished — every word
  and sentence card cleared, the text or conversation at the end not
  needed; and a unit once reached is reached for good, so the list of
  reached units only grows (`mergeReached` joins two devices' lists by
  union). Nobody is sent back by a teacher adding, reordering or
  inserting. `cardHeld` is the one thing the path does to a session: a
  never-met card is held only while every deck it lives in is a unit not
  yet reached, so a word also in an ordinary deck, or in an open unit,
  arrives as it always did.

  **A unit is published per course once it holds a card (0.740).** Rules
  R7, R9 and R10 — five sentences with a blank, enough approved cards for
  each blank, every word used, one closing scene — were withdrawn by the
  owner in 0.740 because the checklist added complexity and confusion; a
  unit publishes when it has at least one card or word-set part, and
  `publish-unit` refuses only an empty one, with `unit-empty`. The
  course's unit order is saved by `order-units` (0.750), the whole order
  at once from the Move units screen, refused with `not-on-path` unless it
  names exactly the course's units, each once; `move-unit`, one unit to
  one place, is kept on the server. What follows is how it was from 0.614
  to 0.737, kept for its history.

  **Until 0.740, a unit was published per course once its checklist was clear (0.614).**
  `create-unit`, `move-unit`, `publish-unit` and `open-unit` in
  `server/api/courses.js`; `attach-deck` puts an existing unit at the end
  of another course's path as a draft, and `detach-deck` and `delete-deck`
  take it off. `unitProblems` in `src/path.ts` is the checklist: at least
  `MIN_SENTENCES` sentences with a blank, every word card of the unit in an
  approved sentence of it, and each blank with `MIN_FILLERS` different
  cards approved in it — approved meaning on the card's `review.ok`, not
  merely passing, since a card with no review has approved nothing. What
  may count toward a blank's five is `countingCards`: this unit's cards,
  those of the units before it published in that course (`drawsFrom`),
  every card never asked on its own (`neverAskedAlone`, the quality score's
  own test), and the number values of the parts those units hold. Finals —
  a text or conversation, one at most — are not examined. The server
  judges published cards only; `my-material` sends a unit only through a
  course that publishes it, and the course's path goes into
  `materialVersion` only when there is one, so nothing changes for a course
  without units.

  **A device follows the path (0.615).** `pathIndexOf` in the trainer
  builds, from the courses and decks last downloaded and the learner's own
  progress, which decks each item is in (from each deck's `cardIds`, never
  `source.deckId` or the tags; a number or time item from the `deckIds`
  `fileIntoDecks` now records beside its tags), each unit's items
  (`unitItems`, the one way to find them), each course's rows and the
  units open somewhere. `pathHolds` is `cardHeld` for a never-met item
  (`everMet`, the one test the mix, the home count and the path share),
  applied where `buildSession` makes its pool, where the home screen
  counts, and to a grid's spare tiles, which are marked and so would meet
  a held word. `buildSession`'s `pathUnit` lets one unit's new cards
  through, for "Practise this unit". A unit is finished when every item of
  it but its text or conversation, and anything that can never be asked,
  is cleared. What `pathRows` finds reached is written to
  `settings.pathReached` by an effect, only when it holds something new;
  `mergeData` joins two devices' lists by union rather than taking the
  newer settings, and the sync endpoint does the same against what it
  holds before it writes. `installIndexes` takes the courses and decks, so
  a test can deal a session with a path.

  **Since 0.740 a course's screen holds one Modules list** (`CourseModules`
  in `src/spaces.tsx`): "Units, studied in order", each a row with Publish
  while it is a draft, arrows to move it and three dots (Open it early,
  Remove from the course, Delete this unit), and "+ Add a unit"; then
  "Decks, studied in any order", each with three dots, and "+ Add a deck".
  Since 0.748 an empty course has a line under each label instead of a
  box above them, and with nothing to choose from either add button goes
  straight to one shared name box (New unit or New deck).
  Since 0.749 both add buttons open the same `AddSheet`: a search,
  Create a new unit or deck, then each one as Add or Added.
  Since 0.750 the course's first tab is named Modules (the key is still
  `course`) and the list sits under the course's name with no heading of
  its own; the student code moved to the top of the People tab. A unit's
  row has no arrows: Move unit, first in its three dots where the course
  has more than one unit, opens `MoveUnits`, the units on slim lines with
  arrows that change nothing until Apply sends the whole order with
  `order-units`; Cancel leaves it, and the close cross asks first when
  something was moved. A module with no cards shows one line and
  dotted rows, New card, Add existing cards and (0.808) Add word sets, and its Restore from a
  backup file moves to dots on the Cards heading's line.
  Since 0.753 the course's name, its line (language · students ·
  modules) and, for an administrator, a pencil that renames it
  (`admin-rename-course`) sit above the tabs and show on all three; the
  Modules list starts the first tab.

  **Since 0.753 a module's screen is in tabs**, under its name, pencil
  and line of facts: Cards (the list, with no heading over it), Courses
  (which courses carry it, with an amber dot on the tab while it is in
  none) and Quality (`ModuleQuality`, where a row used to open a screen of
  its own). A My space module has no Courses tab, a module with nothing to
  score has no Quality tab, and with one tab there is no strip. While a
  module is empty, Restore from a backup file is in the screen's own
  three dots. Something to put right inside a screen — a module in no
  course, number words or pronouns to write, a course's cards that don't
  reach students — is a `Heed`: one line, its first words in amber, and a
  dotted button. Teaching's Home's To do is one white list of slim rows
  (`TodoSection`), each saying what is missing with its fix as a green
  link; the first three show and the rest wait behind "Show N more"
  (`src/todo-list.ts`).
  A unit's own screen is titled "Unit" and lists its courses with its
  place in each; a row opens that course. `countingCards` still feeds the
  unit's quality score. What follows is the screen as it was from 0.616.

  **A teacher builds the path on the course's page (0.616).** `PathSection`
  in `src/spaces.tsx` lists a course's units in path order above its decks
  — which no longer list units — and calls the four path actions,
  `attach-deck`, `detach-deck` and `delete-deck`, putting what the server
  answered on screen rather than fetching everything again. A unit opens
  on the deck page, headed with its number in the course it was opened
  from, with `UnitChecklist` above its cards: `unitProblems` over
  `countingFor` — `countingCards` over the teacher's whole collection and
  its number values — in the words of `problemLine`. The checklist and the
  quality score's `known` are the only things that read it; the card
  editor and the review screens are handed the pools they always were.
  Under the score, `sameFormBlanks` lists blanks whose approved words share
  every grammar field the language declares (`dimsOf`), as advice.

  **A learner sees the path (0.617).** `pathLinesOf` gives each course's
  rows with their titles, for the courses of the space and languages
  shown. `PathHomeLine` puts one above Start session per course — the
  current unit, "Unit 3 of 8", and `unitStages`: words (word-set items
  among them), sentences, and the text or conversation, counting only
  what can be asked, so that both stages full is exactly the path's
  "finished". Progress lists every published unit in order with
  `pathStateWord`, and leaves the units' titles out of the deck tiles and
  out of the decks a saved session or a prep picks (`moduleTags`). A unit
  opens on `UnitScreen` — `ModuleScreen`, fed by `unitItems`, with its state
  and stages above — locked ones too, read only; one open for the learner,
  or opened early, offers "Practise this unit", which is `begin` with the
  unit's items as the pool and `pathUnit` set.

  **And a learner may mark an open unit as cleared (0.618).**
  `clearPathUnit`, modelled on `creditNumbers`, writes through `liftLevel`
  from a key on each form's top level — every form `drillableUnits` gives,
  and a part's own skill — over the unit's items but its text or
  conversation. `liftLevel` gives no passes and leaves solid keys alone,
  so nothing becomes learnt and what is already cleared is untouched; the
  cards come back a day later as ordinary reviews. A number part's
  questions in figures open only once its figures are cleared, so for a
  unit holding a part the skills are lifted a second time against the
  figures as the same press left them (0.620): one press clears the part
  whole. Shown on a unit that is open or opened early, behind a
  confirmation, with no undo. Tests:
  `tests/path.test.mjs`, `tests/path-server.test.mjs`,
  `tests/path-device.test.mjs`, and a walk in `tests/smoke.mjs`; why:
  DECISIONS.md, "Units: a course's path".
- **Personal sets: a picture asked with each student's own word
  (0.629–0.632).** A personal set is an ordinary deck with a `set` field,
  switched on in the deck screen's Personal set section. Its pictures are
  its cards whose lead form has a picture; its word lists are other,
  ordinary decks of the same course, named in `set.lists`; its wording —
  the question asked once, the doesn't-apply button and the three practice
  questions — is the teacher's, as is which words are said with the name
  and what is asked. Each student answers the question once per picture,
  choosing a list first where there are several, and is then asked the
  picture taking turns between its name, their word and both together,
  from the picture or from a recording. The seven rules: a set is a deck;
  everything taught is a card in an ordinary deck, so a device that knows
  nothing of sets sees ordinary decks; an answer is a progress record,
  `s["set-answer"]` (`SET_KEY`) on the picture's lead form — not an
  exercise, carried untouched by every device since 0.626, so syncing,
  backup, deletion and privacy are the practice document's, and Reset
  scheduling keeps it, re-stamped; a picture is asked only through
  `img2pick`, `img2ar`, `rec2img` and `rec2ar`; what one asking shows is
  worked out when it is shown, by `turnOf`; progress stays on the picture;
  and every word a student reads is the set's wording. Who is speaking on a
  recording is `voices` on a form, a name per recording hash, asked on the
  recording screen of every card. Every rule is in `src/sets.ts`; the plan
  is `docs/PLAN-personal-sets.md`; why: DECISIONS.md, "Personal sets".
- **Modules: the word for a deck, a unit or a personal set (0.686).** On
  screen, *module* is whatever a teacher hands a course to learn from;
  the tabs, lists, pickers and messages that mean any of the three say
  "module", and a module's own screen names its kind ("Delete unit",
  "Personal set name"). `src/modules.ts` holds the one
  rule (`moduleKind`). The code says *module* too (0.687): the type is
  `Module`, and every name a programmer gives it says module. What is
  sent to the server or kept — a card's `decks`, `deckId`, the `deck:`
  records, the server's actions such as `create-deck`, backup files,
  changes waiting to be sent — still says deck, so nothing saved had to
  change; why: DECISIONS.md, "Modules".
- **Word sets: lists every language has, written once (0.569).** Numbers
  and pronouns so far, months and days of the week to come. The app knows
  the list; the teacher writes the words once for the language, and a deck
  takes the set as a whole (numbers a range at a time). All of them are
  reached from one **Word sets** row on Teaching → Cards, whose screen
  lists each set under its language with how much is written and how many
  decks hold it. A set can go into a deck before it is finished: students
  get what is written, and a pronoun written later joins the decks that
  already hold the set. The word was "built-in" before 0.569, which wrongly
  said the app supplied the words. Why: DECISIONS.md, "Word sets".

  **One teacher's set per course (0.696).** A set is one teacher's. In My
  space each set has **Share with** the space: pronouns go in as a copy
  (sharing again updates it, `share-word-set`), numbers are marked with
  the space (`spaces` on the system) and stay one document. Material's
  Word sets tab lists the teacher's own sets, then every other
  teacher's shared set by name (`space-word-sets`); any teacher of the
  space may edit one, and a pronoun added to another's set is saved as
  theirs (`forOwner`). A course uses one set of each kind
  (`course.wordSets`, chosen on its page, `set-course-word-set`), or the
  earliest written of those reaching it; `my-material` sends each deck
  holding pronouns that set's cards in place of its own. Why:
  DECISIONS.md, "One word set per course". Since 0.713 a space uses one
  set per kind and language, the first written (`schoolWordSet`), and a
  course's stored choice is no longer read.

  **Endings, Arabic's third set (0.851), called "Attached pronouns" on
  screen since 0.854.** The attached table is a word set
  (`wordSet` on the spec): the teacher writes each ending once as a card of
  the Ending kind with `person`, no recording, and ticks words to practise
  them on (`withEndings` on the card, any teacher's word). A module holding
  the endings is sent the words ticked by the set's teacher or the course's
  teachers (`my-material`), and sharing the set copies the sharer's.
  It is shared, chosen per course and listed exactly as the pronouns are
  (`CARD_SETS` on the server). The learner's order is in `src/endings.ts`
  and `quietEndings`: a first look on a chosen word, then the ending cards,
  the plural endings once the singular ones are learnt, two new endings at
  a time from word to word, and endings on any other noun only once the
  set has introduced them. Hebrew has the set too (0.852), with a second
  list for plural nouns ("pl_" on the card's `person`, practised on the
  plural form's own table) that opens once the first is learnt, and its
  women-only columns always shown. Why: DECISIONS.md, "The endings word
  set" and "Hebrew's endings".
- **A number is built, not memorised, and so is a time.** A learner who
  knows *forty* and *seven* knows *forty-seven*, so numbers are not cards
  one at a time. A language's numbers are **one document** — the words it
  builds them out of, each with the faces it wears — written on one screen
  and never a card: the teacher reaches it from **Teaching → Cards**,
  through the **Word sets** row above the list. Its first screen only lists — the parts of
  the numbers (0 to 9, 10 to 19, 20 to 99, 100 to 999, 1,000 to
  999,999,999, and the billions up to eleven digits),
  the clock, and the numbers written out by hand — and each opens on a
  screen of its own, which is where it is edited and saved. A part's words
  are a panel per number, the way a card's editor puts each form in a
  panel, and under each number's boxes is how it counts a thing — read
  only, made of the boxes above and the teacher's noun cards. A language and not a deck, because the words are the
  language's.

  **The lexicon is data; the composition is code.** There is no rule
  language a teacher writes in: what a box is for is declared by the
  language's composer in `src/numbers/`, and where the app gets a number
  wrong the teacher taps the line and writes it out, which is an
  **override** and beats everything for that number and wherever it turns
  up inside a bigger one.

  Everything that differs between languages is in that composer. Arabic
  puts the unit before the ten and a joining word in front of every chunk,
  and its numerals agree with what they count — one face for counting, two
  for the gender of a word beside them, two more for standing directly in
  front of a noun. Hebrew puts the ten before the unit and one joining
  word in the whole number. Vietnamese is regular enough to need fourteen boxes
  against the Semitic pair's thirty-eight, and puts its irregularity in
  the face a word wears inside a bigger number.

  **A time is a number with a feminine noun in front of it.** The hour is
  the number composer asked for its feminine, and *twenty past* is twenty
  counting a noun — so the clock has no agreement rules of its own, and a
  language whose numbers are right has a clock that is right.

  On a learner's device a system is **cards and skills**: one card per word
  the teacher wrote, with the faces under it as a table, and a **range**
  per stretch that can be asked — 0 to 9, 10 to 19 and so on, telling the
  hour, to the minute, which part of the day. A range holds a
  schedule and climbs the ladder like a card and has no words on it: the
  number or the time is made up when the question is dealt and thrown away
  with the sitting. A right answer says two things and files both — that
  the learner is getting better at the range, on its own key, and that
  they read the word for *forty* and knew what it meant, on each component
  card's ordinary key.

  **A number is learnt in the figures its language writes it in.** Arabic
  writes three as ٣, and that is what a learner meets on a price or a bus,
  so in a language whose pack declares `numerals` the top of a number's
  ladder — where "learnt" is decided — asks from those figures and from
  nothing else: the word from ٣, a stretch from ٤٧, the clock from ٠٧:١٥.
  `own2ar`, `own2num` and `own2time` in `src/languages.ts`, each in place
  of the question that asked from 3, 47 and 07:15 (`unless` on that one).
  The questions below the top that show figures show both, ٤٧ · 47, so the
  figures are met on the way up. A key of its own, so a number learnt from
  3 before this has to be proved again from ٣. A language that writes its
  numbers the English way is asked exactly what it always was.

  **A number waits on its words.** A learner who knows *forty* and
  *seven* knows *forty-seven*, and one who does not know *forty* yet
  cannot be asked it. Each word is a building block (see above), so a
  number is asked only once every word in it is cleared, in the face it
  is said in, and a counted question only with a noun cleared in the form
  the number puts it in — and number by number rather than range by
  range: 47 the day *forty*, *seven* and *and* are, whether or not
  *ninety* has been met. Recognising the words was the bar until 0.351.
  Until any can be, a session asks the words alone. Among the numbers
  that can be asked, the draw still leans towards a word not yet learnt
  (`steeredAsk`). A word that could never be cleared (not held, not
  practised, nothing to ask) holds nothing back. `askingsKnown` and `askKnown` in
  `src/numbers/generate.ts`, read through `knownNumbers` in the app.

  **A session of numbers alone keeps to them.** Every card in it from a
  number system, and no question stands a word in a sentence from
  another deck, and each carries `within: "numbers"`, so the wrong
  answers and the grid are other number words — *fourteen* beside
  *forty*, not *house*. A deck that mixes numbers with words is dealt as
  any other. `keptToNumbers` and `companyOf` in the app.

  Every id is derived from the system and the box, so a teacher correcting
  a word gives back the same cards and nobody loses their year on one. A
  range is offered only once the whole of it can be said, so a system that
  stops at ten is a practice that counts to ten and stops.

  **The number line is learnt bottom up.** 10 to 19 is said out of the
  words 0 to 9 teaches, so a stretch is not asked until the one below it
  is through — its own questions *cleared*, or every word it is built from
  cleared, whichever comes first — and every one under that too. The words
  were added as a way through in 0.368: a stretch is asked about one
  question in thirty of a numbers session, so waiting on its questions alone
  held the next stretch shut for days after its words were known. Until then the stretch is held back the way a verb's
  unopened row is (`stretchBefore` in `src/numbers/generate.ts`, read by
  `quietUnits`), so it keeps its place and its schedule and opens the
  moment the one below is through; a stretch below that slips back on
  both counts shuts it again until it is recovered. Only a stretch the learner
  actually has is waited on — a deck that teaches 10 to 19 alone is not
  held behind a 0 to 9 nobody sent. A word waits with the stretch whose
  screen it is on, and a number written out with the stretch it is in
  (`homeStretch`), so *ninety* and *a million* are not met before their
  stretches open — and the clock is not a stretch of
  the number line and waits on nothing. A stretch's own questions are its
  number questions alone: its counting question never holds the stretch
  above back (`stretchOpen` in the app).

  **And a part is learnt once its words are known.** A part whose own
  reviews are made is held at Cleared while any word it is built from, or
  any of the ten figures, is not yet cleared — and no longer while one is
  not yet *learnt*, which was the bar until 0.368. That asked twenty cards
  for 0 to 9 to have made their passes at the same moment, and with a slip
  anywhere taking one back a learner drilling 0 to 9 every day sat at
  Cleared for weeks. Each word still has its own way to learnt, and the
  Numbers section still counts them by it. `knownCard` and `cardStandings`
  in the app.

  **And a part is never further up than its weakest member.** Its own
  questions ask only numbers whose words are cleared, so it could climb to
  level 4 while *one* and *eight* were still being learnt. Since 0.410 its
  rows stop at the level the weakest of its words or figures is working on
  — that row learning, every row above not started — and its questions
  above that line wait as well, so the screen and the session agree
  (`weakestLevel` and `cappedAt`, and `RANGE_CAPS` for the asking). Nothing
  is taken off its schedules. The other way round, **once every member is
  cleared it goes straight to its top**: every level under the top is
  written as done, the write "this was too easy" makes, and its top is
  still its own to answer and keep (`creditNumbers`, run after every
  answer).

  **A figure comes in with its word.** ٣ is not offered a place of its
  own among the new words: it comes in the session تلاتة is first met,
  right behind it, or any session after, and holds no place in the front
  door (`wordsOfDigit`, read in `buildSession` and `handCounts`). A figure
  whose box is empty comes in as any card. And one never answered beside a
  word already cleared is given its reading as done and starts on writing
  — `creditNumbers` again.

  **A course's numbers come from one person** (since 0.696; a deck's own
  choice from 0.541): the teacher chosen on the course under Word sets ›
  "Numbers from" (`course.wordSets.numbers`), or else the earliest written
  of those its decks reach it from (`wordSetPick`). The server stamps each
  deck it sends a learner with that person's system and clock ids, and the
  device files a system only into the decks that name it
  (`modulesForSystem` in `src/number-modules.ts`), so two teachers with
  numbers no longer give a course every number twice. Pronouns go the same
  way — see "Word sets".

  **A deck holds the parts it teaches.** A system is one document per
  language and not cards, so a deck cannot list it among its cards: it
  names the ranges it teaches (`parts` on the deck, set through
  `set-deck-parts`), and each learner's device files the matching skill,
  and every word its askings are built of, under the deck's name —
  `fileIntoDecks` and `wordsOfRange` in `src/numbers/generate.ts`. So 11
  to 99 brings the tens and the units with it, and a word two decks need
  is in both. **A part in no deck reaches nobody**: numbers used to go to
  every learner of the language whatever their decks held, and now arrive
  the way every other card does. What a learner had earned on a part
  taken out is set aside by the fold like any card that leaves the
  material, and is waiting when it comes back. The same screen ticks
  pronouns in and out of the deck, one person at a time; those are
  ordinary cards and simply join it.

  **Counting things is a question each stretch asks, not a part of its
  own.** *How would you say this? · 3 books* stands on the top of a
  stretch's ladder beside writing the number out, drawn from the same
  stretch with a noun beside it (`countingOf`), and it joins the stretch's
  questions once one of the teacher's noun cards can be counted across all
  of it — never holding the stretch's other questions back
  (`RangeCheck.counting`). A language with nothing to agree, like Vietnamese,
  counts nothing (`counts` on the range). It was three parts of its own
  until 0.336; a deck that held one holds the stretch it went into
  (`partsNow`), what a learner had earned on one is handed to that stretch
  by `handOnCounting` and folded in beneath their own schedules, and a
  sentence written with `{{count-3-10}}` is still filled from the
  stretch's counted phrases. Whether a noun can be counted turns on its
  gender and which of its faces are written, never on its words, so nouns
  are checked once per kind (`countingWarnings`).

  **A face that counts things is never asked bare.** *Three* before a
  noun, *one* with a feminine word, Hebrew's gendered one to nineteen: each
  is asked as a small sentence made under the hood and shown to nobody —
  its number with one of the learner's nouns, cleared in the shape the
  number puts it in, a different one each time (`faceAsk`). Which faces
  those are is read off the composer (`countedAt`): two's gendered words
  meet a noun only in 22, so they are asked there. The face keeps its id
  and its schedule, is asked only to be read and written (`COUNTED_FACE_TYPES`),
  credits the noun through its tokens (`castFace`), and is quiet while no
  noun fits (`withFacesWaiting`).

  A box that has a word in it asks two more things about it — **how it
  sounds** and **a recording** — and both ride onto the card the word
  becomes, in the fields a card written by hand keeps them in. A
  transliteration is never joined up across a number: where the pieces sit
  against each other is a fact about the script the composer's tokens do
  not carry, so a romanisation of *forty-seven* would be wrong wherever a
  one-letter connector attaches. A number written out by hand carries its
  own.
- **A learner studying more than one language says which are in play.** A
  switch in the sheet behind where you are, at the top of every page, lists
  the languages they have cards in and holds the ones switched off in
  `settings.langsOff` — the ones *off*, so a language that arrives later is
  in play by default. Everything the learner is shown reads the cards it
  leaves: the card list, Progress, what is ready, and what a session is
  dealt from. It appears only where there is a choice to make, and the last
  language on cannot be switched off.
  Teaching carries the same switch over what a teacher writes: every
  language their courses, decks and cards are in, held off in
  `settings.teachLangsOff` — apart from Learning's, since narrowing what
  you teach is not narrowing what you learn. What it leaves off goes from
  Teaching's lists and nowhere else: students are sent everything, and an
  open course or deck shows all it holds. The space reports its languages
  up to the app, which draws the switch; `src/lang-choice.ts` holds the
  rules both switches read. With some switched off, the line at the top
  says so ("Arabic only").
- **A card is one meaning.** A word with two meanings is two cards, and so
  are two words for one meaning; each has its own schedule and decks. Which
  of a learner's cards share a side — the same word, or one accepted
  meaning — is worked out from what they say, never stored, because on the
  meaning side it depends on the language the learner reads meanings in
  (`src/meanings.ts`). A question whose prompt another card shares says
  which it means under the prompt (the card's `clue`, or the other card's
  answer ruled out), keeps the sibling out of its choices, and asks again
  unmarked when given the sibling's answer; questions only about the word
  are asked on the card made first.
- **What varies between askings turns on a right answer.** Which values
  fill a card's holes, which phrase it is shown in, which of its accepted
  spellings is put up and which of its meanings is asked about are all
  rotated rather than drawn, so a card with three of something is met as
  all three before any of them twice. The count is of right answers —
  `turnOf` in the scheduler — so a question that was missed is the one
  asked again, rather than the miss itself turning up a sentence nobody
  has been taught.
- **A question answered wrong is asked again before the session ends.** The
  same question, at the back of whatever is left — so the gap is the size of
  the rest of the sitting, which makes it a retest rather than a copy of an
  answer still on the screen. It goes through the same spacing rule the
  queue was built with, so it never lands beside another question about the
  same card: `requeueMissed` beside `varyTypes`. Where nothing is left but
  the card's own questions it is asked next, which is what keeps a session
  of one question from ending the moment it is missed, and is Ultimate's
  promise to repeat what you miss until you have it right. The count at the
  top does not grow for it: a miss is a question not yet answered, not a
  question more (`sessionCount`). In a timed session the misses come
  forward once the time left is only about enough for them at the
  learner's own pace (`lastCall`), and any the clock still beat are
  offered at the end as a short session with no clock (`missesLeft`).
- **A session keeps its length when sound or the connection goes.** A
  question that can no longer be asked is asked another way about the same
  card, or, where the card has no other way, replaced by one of the
  backups the session was dealt — met cards it did not take, never a
  listening question (`backupsFor`, `requeueUnaskable`). Only once those
  run out does the session get shorter.

- **A matching grid is five questions.** Every word in it is asked, marked
  and scheduled in its own right. Which words stand together is decided
  when the session is built: the grid is filled out from cards already
  met, the most alike first, and a word dealt in to fill it that was not
  due is credited for a right answer without its schedule moving.

  **No word and no meaning stands in one twice**, and `matchSet` in
  `src/chance.ts` is the gate that decides it — after the narrowing, where
  the meanings are final. `matchGroups` asks the same question when it
  chooses who stands together and cannot be the last word on it: it reads
  a card as the teacher wrote it, and what reaches a tile has been cut
  down to one accepted spelling and one meaning, so two cards that differ
  to that guard can be one tile twice to a learner. An answer that cannot
  stand is left out and a spare takes its place, so the grid keeps its
  size; it is simply not asked this time. Two tiles reading alike is not a
  hard question but an unanswerable one, and the grid holds its pairings
  by *where* a tile is rather than by what it says, so that it stays
  answerable even if one ever gets through.

  **A pair is begun from either column.** Tap a word then its meaning, or a
  meaning then its word: whichever side the learner is reading is where
  they start, and the pair that comes of it is the same pair either way.
  `MatchGrid` holds the tile picked up as a side and a place on it, so the
  two columns are one gesture written twice and cannot drift apart.

  **The same grid can be heard.** *Match the recordings* puts a play button
  on each tile where the word would be and the words in the script down
  the other side — no English on the screen. It is the grid in every
  other respect, `picks: "pair"` with `tiles: "audio"`: five words, the
  same tiles, and a tap that plays a tile also does what a tap on a word
  does, freeing a pairing included. Its words need recordings, so it waits
  for two more recorded cards beside the one asked (`heard`); its spare
  tiles are words and need none. It is a listening question for "can't
  listen right now" and offline (`isListening`).

  **Nothing is shown under "Learn more" after a grid**, of either kind,
  nor the teacher's note: both were about the first word alone.

## Running it

```bash
npm install
npm run serve      # build, then serve the app and the API on one port
npm run dev        # Vite alone: the UI only, with no API behind it
npm run build      # production build into dist/
npm test           # unit tests, including the server (no browser needed)
npm run test:smoke # renders the whole app in jsdom against a stubbed server
npm run typecheck  # types: every file, strict — see Types below
npm run check      # all of it, as CI runs it
```

Node 22.18 or newer — the first 22 that strips types without a flag, which
the server and the tests both rely on. The tests need no configuration;
`test:smoke` builds the app into `tests/.smoke-build/`, which is
git-ignored.

Use `npm run serve` to work on anything that touches an account, a course or
sync. `npm run dev` runs Vite on its own, which serves no `/api`, so the app
cannot get past its first screen — that screen signs in, and signing in
needs the server.

## Deploying

One Node process serves both the built app and the API, so it needs a host
that runs a process rather than static files alone. `npm start` runs it, and
it listens on `PORT`.

Before it listens, the server rewrites any stored document still naming a
language by an id the app has since renamed (`server/rename-langs.js`). If
that fails, it is logged — "language rename migration failed; serving
anyway" — and the site starts regardless; it runs again at the next start.

Nothing is needed at run time: the server imports only Node built-ins and the
app's own files, and everything else — React included — is compiled into
`dist/` by the build. The build itself does need the devDependencies, so
`.npmrc` sets `include=dev`; without it a host that installs with
`production=true` skips them and the build stops at `sh: vite: not found`.

Documents are stored as files, and **the directory they go in has to
survive a restart.** Most hosts give a container a disk that is thrown away
on the next deploy, and nothing about that failure is visible while the app
is running: accounts are made, courses are taught, and it all disappears at
the next push.

The server picks its directory in this order, and names the one it chose —
and where the choice came from — in its startup log:

1. `DATA_DIR`, if set.
2. `RAILWAY_VOLUME_MOUNT_PATH`, which Railway sets by itself once a volume
   is attached — so on Railway, attaching the volume is the whole job and
   there is no path to keep in step by hand.
3. `./data`, if neither is set. The server prints a warning at startup,
   because on most hosts this disk does not persist.

Environment variables:

| name | effect |
|---|---|
| `PORT` | port to listen on. Defaults to 3000; most hosts set this for you. |
| `DATA_DIR` | where documents are written. Overrides an attached volume. |
| `ADMIN_KEY` | if set, an account can promote itself to administrator once by entering it. |
| `BREVO_API_KEY`, `MAIL_FROM` | sending email (0.933), through Brevo since 0.935 (`docs/EMAIL.md`): its key, and who it is from, such as `ManyTongues <hello@example.com>`. Without both, nothing about email shows. |
| `ALERT_TO` | the address told when the app is failing or has restarted by itself (0.933), is running low on storage, memory or processor, or has new people (0.947). One email an hour at most of each kind, with nobody named but a teacher who opens a space (0.949). Needs email. |
| `APP_ADDRESS` | the app's own address (0.972), such as `https://app.manytongues.co`. The website then stays at the others, and each sends on what belongs to the other. Must begin with `app.`, and must answer before this is set: `docs/APP-ADDRESS.md` has the steps. Without it, both share one address. |
| `OPEN_SIGNUP` | Any teacher can open a space of their own (0.933) once the site can send email. `off` stops that, and spaces are made by the App admin as before (since 0.943; until then it had to be `on`). |
| `BACKUP_S3_ENDPOINT`, `BACKUP_S3_BUCKET`, `BACKUP_S3_ACCESS_KEY`, `BACKUP_S3_SECRET_KEY`, `BACKUP_PASSPHRASE` | the nightly copy off the server (0.774): where it goes and the passphrase that locks it. Without all five there is no nightly copy, and Super admin → Backup says so. `docs/NIGHTLY-COPY.md` has the steps. |

### Version numbers

Two numbers appear at the foot of the menu behind your initial, and they answer
different questions.

The **release** — `0.1`, `0.2`, `0.3` — is what you are on. It lives in
`package.json`'s `version` field, which is the only place it lives, and it
is bumped by hand in the same commit as the work it names: once per batch of
change a person would notice, not once per commit. The second digit counts
rather than divides, so `0.9` is followed by `0.10`, and `1.0` is reserved
for a launch. npm insists on a third part, so the field reads `0.1.0`; the
app never shows it. `CHANGELOG.md` says what each release contained.

The **commit** beneath it is the build, and it is the one that answers "is
what I merged actually running?" — see `scripts/version.mjs` for where it
comes from. The app compares its own commit against `/api/version` and
offers a Reload when a service worker is still serving an older copy, so a
release number alone is never taken as proof of a deploy.

## Spaces

A **space** is a walled-off part of the app for one organisation, with its
own people, courses, decks and cards; nothing in one can be seen or
touched from another. In code it is an **org**, because "space" already
names Learning, Teaching and Admin there. Everything that existed before
spaces is in the first one, **Main**. The plan, the decisions behind it
and the stages still to come are in `docs/PLAN-spaces.md`.

How the wall is kept, in `server/api/courses.js` (since 0.542):

- Every person, course, deck, card and report carries `org`. One written
  before spaces has none and is Main's: `orgOf` is the only reader of it,
  so no migration was written.
- A request acts in the caller's own org, or, for an App admin, in the
  one its `x-org` header names. That org is held for the request in
  `orgScope`, and while it is set the record readers (`readCourse`,
  `readModule`, `readCard`, `readUser`) answer null for another org's record.
  So something in another space reads exactly like something that doesn't
  exist, whichever action asked. Lists read straight off an index are
  filtered with `inScope` where they are read.
- `tests/spaces.test.mjs` tries every action across two real spaces, and
  fails if a new action is added without being placed in its table.

Addresses and joining (since 0.543):

- A space lives at `manytongues.co/<address>`. The app reads the address
  once at start (`org-info` gives the space's name, logo and colour, or
  where an old address moved to), shows that space's own sign-in page, and
  once someone is signed in keeps the address on their own space. An App
  admin stays wherever they opened, and works in that space.
- Every request says which space it acts in (`x-org`), and one function
  decides it: `actingSpace` in `src/courses-api.ts` (0.582). A member's
  is known from the account at once; an App admin at another space's
  address is not known until `org-info` answers, and a request then waits
  for it rather than leaving without it. What the device keeps of Admin
  and Teaching is filed under the same space.
- An account is made with a code: a space's invitation
  (`/<address>?join=<code>`) or a course code, and the code decides the
  space. The only account made without one is the very first on an empty
  site, which is the owner's. `SIGNUP_CODE` is gone.
- A key or code from another space is stopped and named, with the way
  there. A closed space refuses its people until it reopens.
- Whoever runs a space changes its name, logo and address in Admin → People
  (`SpaceFace`, 0.957), five old addresses at most.
- Spaces are made, renamed, given an address and logo, closed,
  reopened and deleted in Admin → Spaces. Deleting an account, or a whole
  space, also erases each account's practice history (`forgetSyncDoc` in
  `server/api/sync.js`).
- A student's sign-in link is `<origin>/<address>#key=<code>`
  (`src/sign-in-link.ts`). Since 0.640 the code is not the key: it is
  worked out from `ADMIN_KEY`, the handle and a count (`linkCodeFor` in
  `server/api/courses.js`), and only its digest is kept (`linkHash`, with a
  `keyOf` entry like a key's), so it signs in wherever a key does. A new
  key raises the count, which ends the old link. `ensureLinks` makes one
  for any student without one when an admin lists them or they ask
  `whoami`. `whoami` answers `syncToken`, the key's digest, because a
  device signed in by link cannot work out where its practice is kept.
  The code rides after `#`, so it never reaches a server, and the app
  takes it out of the address at start. `keyOnly` (runs a space
  or is the App admin) means no link: `whoami` refuses one with
  `key-only`, and drops it; being made a space admin
  (`admin-org-admins`) drops it at once. Teachers have links since 0.783.
  A 0.638 link, which carried the key, still works.
- A module shared with a student (0.848) is their sign-in link with the
  module's id in the query: `<origin>/<address>?module=<id>#key=<code>`
  (`moduleShareLink`). `module-share` sends the codes to teachers of a
  course carrying the module (for their own students on it only), space
  admins and the App admin. Nobody who runs a space or is in more than one
  space gets a link from it. The app keeps `?module=` until the module has
  been opened or dropped, then opens the deck on Progress or the unit's
  page.

Running a space (since 0.544):

- A space admin is an account named in its org's `admins`, never an App
  admin. In their own space they get `iManage` on the server — courses,
  people, every non-personal deck and card, reports — and the `admin-`
  actions in `SPACE_ADMIN_MAY`; the rest stays the App admin's. Only the App
  admin acts on a space admin's account.
- Suspending (removed by a space admin, or left by the person) keeps the
  account, takes it off its rosters and remembers them on `suspended`, and
  writes a Former members record (`former:<org>`). Reactivating puts them
  back.
- Deleting an account (`wipeAccount`) keeps what it made for the space and
  its numbers, deletes its personal material and practice history, keeps
  its name under `gone:<handle>` (so the handle is never reused and the
  material keeps its author), and writes a Former members record.
  `admin-hand-over` gives a former member's material to someone still here.

My space (since 0.545):

- A deck or card made in someone's My space carries `personal: true`, set
  once when it is made. `inScope` hides it from everyone but its owner, so
  every reader and list keeps it private without code of its own.
- A personal card goes only into personal decks; a personal deck never
  onto a course (`copy-to-space` makes a separate copy for that). Course
  cards can be borrowed into a personal deck (`borrow-cards`) and reach the
  owner only while a course of theirs still carries them.
- `my-material` adds the owner's practised personal decks as a course made
  on the fly, `my-space`, never stored, so Learning deals them like any
  course. Teaching shows one side at a time (`side` in `TeachSpace`); a
  learner's "My space" is `TeachSpace` with `personalOnly`.

A space's backup and restore (since 0.583; `docs/PLAN-space-backup.md`):
`admin-export-org-manifest` is the backup manifest limited to one org,
members' My space made there included, its chunks fetched like a backup's;
`admin-org-usage` counts what an org holds and the bytes of its media. Both
are the App admin's, from Super admin → Spaces (Back up this space, Restore
this space from a file, and Restore a space from a file for one that is
gone).

- Every manifest carries `bytes`, the stored size of each chunk kind
  (0.584), which the backup screen adds up per part before downloading.
- Every manifest says what it is in `scope`: `{ kind: "site" }` or
  `{ kind: "space", space, slug, name }`. A file without it is the site's.
- Both kinds carry people's practice as `progress:<handle>` and the
  recordings it names as `paudio:<handle>:<id>`, read from the sync store by
  the account's `keyHash`. Keyed by handle so a new key does not strand it.
- One engine restores both (`admin-restore-chunk`, `restoreOne`), deciding
  each person once with `restoreVerdicts` — kept, not a member, deleted
  (a `gone:` record exists), re-create, or another person (`created`
  differs) — and `admin-restore-preview` asks the same function first.
- A restore never overwrites and never removes: a record already here is
  left alone, lists gain what they lack, practice is folded in with the
  devices' own merge, and every record not written comes back with why.

Since 0.580 a space's backup keeps everyone who is a member of it, not only
those whose first space it is, and both kinds carry former members' card
lists, cards, numbers and recordings, which stay live for students after the
account goes.

Memberships (since 0.573; `docs/PLAN-memberships.md`, all three stages in one release):

- An account may be in several spaces. `orgs` on the user record lists
  them; one written before has only `org` and is in that one space.
  `memberOf` is the only reader of either. `org` is still written, as the
  first space.
- Suspension is per space (`suspendedIn`, read through `suspensionIn`,
  which also reads an old `suspended`), and so are "last practised" and
  "last changed material" (`lastLearnedIn`, `lastTaughtIn`). The
  account-wide moments stay, for Super admin.
- A request still acts in one org. For a member it is the one `x-org`
  names, when they may act there (in it, not suspended, not closed), else
  the first they may. Three actions read across every space the caller may
  use, and only those (`WIDE`): `my-material`, `report-flag` and
  `practiced`. Not `my-courses`, which is Teaching's list and of one space. `inScope` treats a user record as in scope when one of
  its spaces is.
- Joining is by code (`joinByCode`): a course code or an invitation, signed
  in or at sign-in, adds the space. `addMembership` and `removeMembership`
  are the two writes of a membership; reactivating, rejoining and the App
  admin's `admin-add-member` all go through the first, removal from one
  space of several through the second. `wipeAccount` walks every space.
- A space admin may give a new key only to someone in their space alone
  (`many-spaces`). A new key carries the person's practice with it: the
  server moves their sync document and its recordings to the new key's
  fingerprint (`moveSyncDoc`, 0.580).
- In the app, the address is the space you are in when it is one of yours
  (`atOwnAddress` in the trainer); a member's requests carry it as `x-org`.
  Going to another of your spaces, from the sheet behind where you are,
  reloads at its address; from Learning it goes with `?open=learn` and
  narrows Learning to that space first. Learning's choice of space
  (`spaceFilter`) narrows `inPlay`, the same test the languages switch
  narrows, so every reader of `shown` follows it. A
  card's space is its course's (`spaceOfItem`); a learner's own card is in
  none and is shown under every choice.

Trying a space (since 0.574):

- Super admin is a level above spaces, not a mode beside Learning,
  Teaching and Admin. `placeRows` in `src/places.ts` decides which places
  and modes exist: Super admin, the App admin's own spaces, the opened
  space, and the space's modes, none at Super admin. Since 0.601 one line
  at the top of every page says where you are and opens one sheet that
  changes it (`whereRows`, same file): a row per place, the modes of the
  space you are in under its row, then the languages. Only that space's
  modes are known; another of your spaces is a place to go. `whoami` names all of the
  App admin's own spaces in `orgs`, so the app can tell them apart.
- On the server, `trying` is `iAmAdmin && !memberOf(me).includes(acting)`:
  the App admin in a space they are not in. Then `my-material` and
  `my-courses` deal every course of that space as a learner's, with no
  codes, and the join handler refuses with `trying-space`. No roster or
  membership is written; `practiced` already counts only the caller's own
  spaces, so practice there counts nowhere.
- In the app, `tryingSpace()` (courses-api.ts) is read once at start.
  While it is set, the practice document, the material cache and the
  Teaching and Admin caches use keys ending in `:trying:<slug>`, sync is
  off, and the teaches flag is not saved. `dropTrial` removes those keys
  on every way out of the space, and every trial's keys on log out.
- Since 0.578, who may do what to a person. A space admin, and the App
  admin acting in a space, may suspend (`suspendedIn[org].why =
  "suspended"`: still listed, no Former members record, a code does not
  lift it) and remove (`why = "removed"`, `admin-remove-member`: under
  Former members, back with an invitation or a code). Neither deletes an
  account: `admin-delete-user` is the App admin's alone, and the app offers
  it only in Super admin → People; `admin-purge-former` refuses while the
  account exists (`account-exists`). The App admin's `admin-suspend-app`
  sets `suspendedApp` on the account, with every course it was on, which
  `admin-lift-app` puts back; while set, every request from that key is
  refused (`suspended-app`). Someone with no space they may use still gets
  a `whoami` answer, with `stranded` listing why for each space, and may
  use only joins and `STRANDED_MAY` (rename, key-saved, delete-account).
- Since 0.575 the App admin may be a member of a space like anyone else:
  `admin-add-member` accepts their own handle, and `leave-space` removes
  one of their memberships (`removeMembership`, no Former members record),
  never their first. The app's start-up `whoami` reloads when
  `tryingSpace()` no longer matches what the page started with.

## How it fits together

```
src/
  languages.ts     every language-specific rule: grammar axes, grading,
                   keyboards, exercise definitions. Imports nothing from the
                   app, so it can be read and tested on its own.
  variables.ts     a hole in a card — "My name is {{name}}" — and the cards
                   and forms that fill it. Pure, like the two above.
  cards.ts         what a card is made of: its own word and the forms it
                   carries, as one list. The single door everything that
                   walks a card's forms goes through. Pure, imports nothing.
  card-facts.ts    what a card *holds*: every field it can carry, what a
                   reader sees it called, who it is worth showing to and what
                   the screen says for it — plus the short list of fields
                   that are not information, each with why. The view-only
                   screen is drawn from it and a field it does not name yet
                   is still shown, raw, so the screen cannot fall behind the
                   editor. Pure.
  typing-fit.ts    a question with a box to type in, fitted to the room above
                   the phone's keyboard: what it gives up, in what order.
                   index.css says what each step does, under `data-fit`.
  picture-fit.ts   the four pictures of "Listen, then choose the picture",
                   as large as the room above the buttons allows.
  even-loudness.ts every recording played at one level: measured, turned up
                   or down, and held under a ceiling as it is played. What is
                   stored is never changed, and songs are left out.
  numbers/         a language's numbers and its clock, written down once by
                   a teacher and assembled by us. `types.ts` is the shapes,
                   `schema.ts` the total reader at the storage boundary,
                   `index.ts` the registry an app file asks, `generate.ts`
                   turns a system into the cards and skills a device holds,
                   `range.ts` decides what a skill can be asked and picks
                   it, `migrate.ts` reads a teacher's old number cards into
                   a system, `compose.ts` is what two composers turned out
                   to share — chunking, the counted noun and the whole of
                   a clock — and one file per language holds that
                   language's rules. **No file here holds a word**: a
                   composer knows slot names, an order and how the
                   connector attaches, and every syllable comes from the
                   teacher's system. Pure.
  clock.tsx        a clock face to read and a dial to set, in inline SVG:
                   no numerals on it on purpose, and the hands snap to the
                   marks the question asks about.
  number-system-editor.tsx
                   the one screen a language's numbers and its clock are
                   written on, with the composer itself drawing the preview
  verb-drills.ts   one tense of a verb practised as a whole: the table, the
                   persons to choose, the tiles, the person to change to
  tense-skills.ts  a verb's tense held as a skill: made once a tense is
                   filled in, started where most of its persons are, held
                   on a level until every person is answered right there,
                   and the person each question is drawn for. Pure.
  skills.ts        the rules every skill keeps — a stretch of numbers, a
                   sentence with blanks, a tense — said once, with the seed
                   each draws from and the line each is held below. Pure.
  verbs.ts         a word's forms as a table over the card's own sub-forms —
                   a verb's persons and tenses, or the pronouns a language
                   attaches to the end of a word:
                   where the rows and columns come from, what a cell means,
                   which cell a subject calls for, and which rows are open
                   yet. Pure, and imports nothing.
  grade.ts         marking an answer: what it counts as, what that does to
                   the schedule of the form it was about, and where it is
                   written back. Pure, no React, the clock passed in.
  spelling.ts      where a misspelt answer went wrong: the two spellings
                   lined up letter by letter, as runs a screen can mark.
                   Knows no language — what counts as a letter is a fold
                   the pack hands in. Pure, imports nothing.
  flag-export.ts   reported problems written out as text to paste elsewhere,
                   each with the card it is about. Pure: the clock, the
                   locale and every name it cannot work out are passed in.
  modules.ts       what a module is called on screen (0.686): a deck, a
                   unit or a personal set. Pure, imports nothing.
  sets.ts          personal sets (0.629–0.632): a deck's `set`, read and
                   narrowed; a student's answer under `SET_KEY` in a
                   picture's progress; which list is chosen, what is still to
                   ask, which kinds a picture takes turns between, the pair
                   of word and name, and the teacher's warnings. Pure, and
                   read by the server as well as the app.
  improve.ts       the text an LLM is given to raise a module's score, its
                   answer read back, and what the ticked parts of it make.
                   Pure.
  improve-screen.tsx  the two screens of that, behind a hold on Quality
  imports.ts       a teacher's import read against what they already have:
                   which cards are new, already theirs, or the same word as
                   one of theirs, and which decks they have; and a pasted
                   table of words read into rows (`parseLines`). Pure.
  pictures.ts      fetching a stored picture, once a session for every
                   screen, and the one list of recordings the server lacks
  learn-ways.ts    how somebody likes to learn: which questions a language
                   brings, the answers narrowed, and what they leave of a
                   form's exercises. Pure.
  learn-ways-screen.tsx  those questions, on their screens and in Settings
  ArabicTrainer.tsx  the learner's app: scheduler, session builder, screens
  spaces.tsx       the teaching and admin spaces, loaded lazily so a student
                   never downloads them
  card-editor.tsx  editing a card: the editor and the pieces it is built
                   from, apart from the spaces so each reads as itself
  shared.tsx       the component library both sides use
  sync.ts          merging two devices' documents, and clip sync
  tab-swipe.ts     swiping sideways across a page to change its tabs, with
                   the next tab's panel drawn beside it (TabPanels);
                   every Tabs strip but the bar's registers itself
  index.css        the stylesheet every screen loads, design tokens at the top
  teaching.css     the teaching screens' own rules, loaded with spaces.tsx;
                   written by scripts/css-split.mjs, and checked by
                   tests/css-usage.test.mjs
server/
  index.js         the process: routes /api, serves dist/, nothing else
  alerts.js        the emails to the owner: failing, low on something, new
                   people
  resources.js     the readings of storage, memory and processor for them
  live-watch.js    beta asking whether the live app answers, and the email
                   when it does not
  limits.js        what one visitor may try, and how much may be in hand
  store.js         documents on disk, with the conditional writes sync needs.
                   Flushed, and one version back kept beside each document,
                   so a host dying mid-write costs nothing
  api/
    sync.js        the per-person sync document
    courses.js     accounts, courses, decks, cards, recordings, reported
                   problems, backups
tests/
```

`docs/UI-COMPONENTS.md` lists every reusable component with its props and how
widely it is used — worth reading before adding UI. `DECISIONS.md` has the
choices that were not obvious, with what each one cost; `BACKLOG.md` has the
work that is wanted and not started, with why each item waits.

A few rules the code follows, learned the hard way:

- **Anything language-specific lives in `languages.ts`.** Divergent copies of
  a grader or an editor are where the subtle bugs come from. The one
  narrowing: a language's *number and time rules* live in `src/numbers/`,
  one file per language, imported by `languages.ts` and by nothing else —
  they are two hundred lines each and the pack is already three and a half
  thousand. What keeps that safe is checkable and checked: **no file under
  `src/numbers/` may contain a word of any language.** The lexicon is data
  a teacher typed or a golden table a speaker signed; the composer knows
  slot names and an order. An app file asks `composerFor(langId)` and never
  reaches for a language by name.
- **One implementation of a thing.** If two versions of a component coexist,
  the goal is to converge on one, not to keep both.
- **A teacher's card has one screen.** Opening a card in the teaching space
  shows the editor itself, locked: every field inside a disabled fieldset
  (`locked` on `CardEditor` in `src/card-editor.tsx`), so reading a card and
  editing it cannot look different — a field added to the editor is on the
  reading screen the day it is written. What only helps somebody read (a
  fold, a recording, a blank's words, a link to another card) is a
  `Pressable`, which a fieldset cannot reach; a control that is not a form
  element reads `Locked`. Edit unlocks the card in place.
- **The saved card is the contract between editing a card and reading one.**
  A student's card screen, and an administrator reading a reported card,
  still use the read-out, which shows everything a saved card can hold, not the fields somebody thought worth showing: everything
  the editor does ends as a card being saved, so a read-out that says
  everything a card holds cannot fall behind it. What each field is called
  lives in `src/card-facts.ts`; a field nothing there names yet is shown raw
  at the foot of the card rather than dropped, so the default is *visible and
  unlabelled* instead of silence. Two tests hold it: one fails when a field
  the editor writes is described nowhere or carried by no example card, the
  other renders the read-out over those cards and fails when a value on one
  is not on the screen.
- **The scheduler owns the schedule.** Exercise state is per card *and* per
  exercise type; states that have never been answered are not stored.
- **Merging is idempotent.** Sync can run twice with the same input and
  nothing changes.
- **An absence is not an instruction.** A read that failed, a list that came
  back short, a schedule with nothing in it — none of them may be acted on
  as though the learner had asked for something. A request whose read failed
  fails; a card that has gone leaves its progress behind in case it comes
  back; anything the learner said and can be undone by silence carries a
  stamp of its own. DECISIONS.md has the whole of it.

### Types

Every file is checked, in `strict` mode, by `npm run typecheck` — which
`npm run check` and CI both run. Nothing is compiled by tsc: it is a second
reader, and the server still runs from source.

**`src` is TypeScript, and there is still no build step for it.** Node 22
strips types on the way in, so a `.ts` module is imported by the tests and
by the server exactly as a `.js` one was — no loader, no transpile, and
nothing emitted by tsc. Only erasable syntax is used, which is what makes
that true: no `enum`, no `namespace`, no parameter properties. DECISIONS.md
records how the conversion went and what it found.

What Node will not do is guess an extension, so **an import names the file
it means**: `"./chance.ts"`, `"./shared.tsx"`. The server is JavaScript and
stays JavaScript — it runs the same modules `src` does, and has nothing to
gain from the move.

The records both sides pass are in `src/types.ts` — a card, a deck, a
course, an account, a report, a language pack. It has no runtime value; it
exists so the two ends of a request describe the same thing. `LangId` is a
string and a `Lang` is the pack that has one, and sending the second where
the first was wanted is the bug that prompted all of this.

`tests/types.test-d.js` tests the types themselves. Node does not run it;
tsc does, and its assertions are `@ts-expect-error` comments, which fail
the build if the thing they mark stops being an error. It is the only way
to test that something is *rejected*.

Types are a second reader, not a replacement for the tests. They would not
have caught reporting a card by the device's id instead of the server's —
both are strings. `tests/cards.test.mjs` catches that one.

## Notes on the data

Each device holds the whole document in local storage and syncs it under a
token derived from the sign-in key, so every device signed in as one person
shares one document. A sync carries the whole document both ways, so it is
rationed: once at launch, a few seconds after a change outside a session,
and during a session only when it stops, when the app is put away, and
otherwise at most every few minutes — `syncAfterChange` in `src/sync.ts`.
Recordings live in IndexedDB, keyed by a hash of their contents, and are
fetched on demand. Since 0.583 a backup holds each person's synced document
too (the Progress part), and putting it back folds it into whatever is there
by then with the same merge two devices use, never over it.

Course cards carry a `source` pointing back at the deck they came from. The
teacher owns their wording; the student owns their progress. When a teacher
withdraws a card it is tombstoned rather than merely deleted, so the next
sync does not hand it back — and the progress that was on it is set aside
beside the document rather than destroyed, restored if the card returns and
aged out on the same schedule as the tombstones. A card can go missing for
reasons nobody decided, and the device cannot tell those from a withdrawal.
Since 0.580 a sync ages both by the server's clock (the answer's Date
header), so a device whose clock is far ahead cannot age them out early.

Logging out sets the document aside on the device under the person's handle
and empties the main copy, so the next person to sign in there starts
clean; signing in again merges it back before the first sync (0.580, see
DECISIONS.md). Recordings and pictures that no card on the device names any
more are cleared from IndexedDB once a day, after a sync.

A card that fills a variable (`fills: "name"`) belongs to no deck: the server
sends it with every deck whose phrases leave a hole of that name. It is the
one thing in the material that crosses a deck boundary, which is why a
teacher's values carry a revision of their own — see DECISIONS.md.
