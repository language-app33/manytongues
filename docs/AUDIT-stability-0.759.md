# Audit: can anything be lost, and can the app fall over?

**29 November 2026 · release 0.759, commit b323c67, the tree on `origin/beta`.**
Read-only: nothing in the app was changed by this audit.

The question was put as an absolute: the app should be extremely stable,
and there should be no chance of any data loss, ever. So the whole of it
was gone over in eight parts, each read end to end and then run: the
server's store and its process; everything on the server that deletes or
overwrites; backups and restores; what a device keeps; how two devices
merge; the practice session; a teacher's work in the teaching screens;
and what happens when something goes wrong that nobody planned for.

A finding marked *reproduced* was seen happening: the built app in a real
browser (Chromium, an emulated phone) against the real server on a
scratch store, or the real server alone, or the real merge and marking
functions on documents as a device holds them. *Traced* was followed
through the code end to end and not run. The most serious were then
checked against the code a second time, by a separate reading. The
project's own checks were run on this tree first and are green: 2,411
tests, the linter, the types and the build.

## The short version

**The middle of the road is sound, and it was tested hard.** 660
questions answered in a real browser across every kind of exercise that
could be driven: 660 recorded, each once, each still there after a
reload. 1.65 million simulated answers through the scheduler: no date or
interval ever out of range. 1,150 random histories of three devices
syncing: the latest answer survived on all three every time. The server
was killed 25 times in the middle of large writes and never left a torn
document. A full backup restored into an empty server came back
identical, record for record, for cards, decks, courses, recordings,
number systems and every person's practice. Thousands of malformed
requests never brought the server down.

**"No chance, ever" is not where the app is.** Fifty-six findings,
twenty of them high. They fall into six groups:

1. **The last audit was never acted on.** `AUDIT-progress-saving-0.601.md`
   (10 November) listed 25 ways a student's progress is lost or misfiled.
   Nothing in the changelog or the decisions refers to it, and nearly all
   of them reproduce today, 158 releases later. The best known: an answer the
   app has just marked "Correct!" is thrown away unless Continue is
   pressed, while the Leave dialog says "Answers so far are already
   saved."
2. **There is no copy of anything that the owner did not make by hand.**
   The server keeps no backup of its own. If its disk is lost, what
   exists is the last file an admin downloaded. And "Verify a backup"
   passes a file that has been emptied of nearly everything.
3. **A shared device hands one person's practice to the next** in five
   more ways than the one that was fixed in 0.580, including the proper
   Sign out when a sync is running or a second tab is open.
4. **A teacher's work has no safety net.** Nothing typed is kept until it
   is saved; cards saved without a connection can be dropped, doubled, or
   sent up under the next person's name; and a card editor left open
   quietly undoes a colleague's correction.
5. **One person's ordinary action can break things for others.** A
   teacher who stops teaching takes the school's numbers with them for
   every student; any teacher can delete a deck another course uses; one
   space's admin can destroy another space's material.
6. **The app can be taken down, or made to take a bad build.** A busy
   moment on a large space, an unfinished upload from anyone on the
   internet, or one bad deploy.

**What they have in common** is what the last audit said, and it still
holds: the code for a moment was written for the ordinary ending only.
Added to it now: work that waits on a device (a queued card, a set-aside
document, a draft) belongs to nobody in particular, so it goes to
whoever comes next.

## What is holding up

Each of these was checked by running it.

- **An answer followed by Continue is recorded, once, in the right
  place.** 660 of 660, over choosing, typing both ways, matching grids,
  conversations, texts, sentences with blanks, verbs' tenses, number
  words and digits. 455 of them were changed with "my answer should have
  been accepted" first; each was recorded once, as right.
- **Unusual material does not break a session or a teaching screen.**
  Empty words, a card with no forms, a verb with one person, a text with
  no sentences, an unknown language, a missing recording, a deck of one
  card, a card from a "newer build" with fields this one does not know.
- **The scheduler cannot produce nonsense** from well-formed progress:
  no card answered when due that stays due, no interval that shrinks on
  a right answer, with clocks going backwards and across the clock
  change.
- **Two devices on the same material merge cleanly**, in any order, any
  number of times.
- **The server keeps what it is given.** Killed mid-write: the old or the
  new document, never half. Disk full: the write is refused by name and
  the stored copy untouched. Forty writes at once on one document:
  exactly one accepted. A damaged practice document is recovered from the
  copy behind it.
- **A backup that completes holds almost everything**, and restoring it
  never overwrites what is there: people can sign in, recordings play, a
  deleted teacher's cards come back, a reissued key is still the only
  key.
- **A failed save in the card editor is never reported as saved.** The
  editor stays open with the words and the reason. Escape and Cancel
  ask before discarding. A double tap on Save makes one card.
- **A deploy does not interrupt a question**, and an open app keeps
  working across one.
- **Bad answers from the server** (a gateway page, an empty answer, a
  list with holes) never blanked the learner's app in 57 combinations.

## Findings

Ranked within each group by what is lost and how ordinary the trigger
is. "0.601 #n" means the last audit's finding n, still open.

### A. Practising

**1. An answer already marked is thrown away unless Continue is pressed.** *High. Reproduced. 0.601 #1.*
Answer, see the verdict, then: leave the session (the dialog says
"Answers so far are already saved"), reload, put the app away, or press
the phone's back button. Two answers given; one recorded.

**2. A timed session that runs out discards the answer on screen.** *High. Reproduced. 0.601 #1.*
The summary read "0 / 0 · All correct" after one answer marked right.
An answer typed and not yet checked goes too.

**3. A teacher removing any other card wipes the question on screen.** *High. Reproduced. 0.601 #1.*
Material is checked every 45 seconds. If any card still to come in the
session has changed, the verdict or the half-typed answer vanishes and
the same question is asked again, to a student who has just been shown
the answer. The connection dropping with listening questions queued does
the same, by the same code (traced).

**4. A card deleted from another tab or device mid-question leaves a blank screen.** *Medium. Reproduced. 0.601 #4, partly improved.*
No question, no buttons, no way out but a reload. A teacher's withdrawal
is now skipped past, though only by a side effect, and when a whole deck
goes the session ends saying nothing is left "that works offline".

**5. "My answer should have been accepted" on a matching grid still records the misses.** *Medium. Reproduced. 0.601 #6.*

**6. "This was too easy" can say "Moved up a level", move nothing, and discard the answer.** *Medium. Reproduced. 0.601 #5.*

**7. A phone whose clock was once far ahead leaves cards that never come back.** *Low. Reproduced on the scheduler alone.*
Two right answers with the date set decades ahead put the card decades
away, and right answers after that change nothing.

**8. Small ones.** *Low.* Continue has no guard of its own (0.601 #18,
only reachable artificially). "I don't know" followed by "should have
been accepted" counts as correct. After "too easy" on a tense question
the person asked is still marked.

### B. Two devices, and a teacher changing material

**9. A device that is behind replaces better set-aside progress with its own older copy.** *High. Reproduced. New.*
The phone practises a deck for five days. The teacher takes the deck off
the course; the phone sets the work aside. The laptop, last used before
those five days, is opened: if its check for material lands before its
sync, its own older set-aside copy is stamped later and wins whole. The
deck comes back and both devices are at the laptop's old progress (7 and
5 repetitions became 2 and 0). Coming back from the background checks
material and never syncs, so this order is the ordinary one.

**10. A deck taken off and put back leaves one device with half a course, for good.** *High. Reproduced. 0.601 #23.*
The device asks whether its material changed and is told no. Nothing is
destroyed; nothing on the screen says why, and nothing can be pressed.
The same when a student is removed and added again.

**11. A device brought back from the background answers from an old picture.** *Medium. Reproduced.*
One answer on a tablet that has not synced for a week replaces the
phone's week on that card, on both. Last-answer-wins is recorded as
deliberate; what is new is that resuming the app does not sync first.

**12. Answers on a card withdrawn meanwhile are deleted, not set aside.** *Medium. Reproduced. 0.601 #10.*

**13. A setting changed on one device discards a saved session or prep made on another.** *Medium. Reproduced. 0.601 #12.*

**14. Practice on counting and on the old number cards was never carried over.** *Medium. Reproduced. 0.601 #3.*
Both hand-overs pass their tests and do nothing on a real device. What
was earned on counting can still be recovered until about April 2027.

**15. A device on old material can delete another's progress on a new form.** *Medium–low. Reproduced. 0.601 #9.*

**16. A device on a replaced sign-in key syncs happily into a copy nobody reads.** *High. Reproduced. 0.601 #2.*
The menu reads "synced today". The practice reaches no other device and
is lost if that phone is reset. Three faults in the handover itself are
also still there: the new key is reported issued when the practice could
not be moved; a save arriving during the move is accepted, then deleted;
a damaged document's good copy is thrown away by the move. And changing
`ADMIN_KEY` does the same to every student who signed in by link.

**17. Past four megabytes, sync stops for good.** *Low. Reproduced.*
The message says "Remove some recordings or cards". Nothing in the app
removes a card.

**18. Smaller ones.** *Low. Reproduced.* Reset scheduling's daily counts
come back at the next sync, and a card away during the reset returns
with its old progress (0.601 #17). Removing the first of two old unnamed
forms hands its progress to the other; two cards merged into one leave
the absorbed card's progress to age out (0.601 #11 in part). A phone
three hours fast can delete a deck's cards on other devices after it is
put back. Four writes still build on the screen's picture of the
document (0.601 #20).

### C. Shared devices and signing out

**19. Being signed out by the server leaves the practice for the next person.** *High. Reproduced. 0.601 #7.*
A suspended student's four answers showed as the next student's, and
were uploaded under the next student's key. Leaving a space and closing
an account go the same way (traced).

**20. Sign out pressed while a sync is running brings the practice back.** *High. Reproduced. New.*
On a slow connection: the device is emptied, and sixteen seconds later,
with nobody signed in, the previous person's practice and their sync key
are back on it. The next person inherits both.

**21. A second tab left open through a sign-out writes the old person's practice into the new person's.** *High. Reproduced. 0.601 #19.*

**22. Set-aside copies are never cleared, and a full device then cannot sign anyone out safely.** *High on a class tablet. Reproduced. 0.601 #8.*
Each student who signs out leaves a whole document behind until that
same student signs in again. With the device's store full: answers were
not written while the banner said "Your answers are being saved to your
account as you give them" and the server held none; a reload offline
lost them; and Sign out left the practice in place for the next person.

**23. The next student to sign in without reopening the app is told to join a course.** *Medium. Reproduced. 0.601 #24.*
An enrolled student had no cards and "Join a course to get started!",
and still had none a minute later.

**24. A stored document that will not load is replaced by an empty one.** *Medium. Reproduced. 0.601 #14.*
A document cut short, or one bad entry among six good cards: "Nothing
to practice yet!", overwritten within two seconds, no copy kept.

**25. A set-aside copy is taken back only at the last step of signing in.** *Low–medium. Reproduced. 0.601 #19.*
Put the app away on the "save your key" screen and it is never looked at
again; the next sign-out overwrites it.

**26. One malformed card stops the app at every launch.** *Low. Reproduced with a hand-damaged card.*
"Something broke", online or off, with Reload and Download the only
buttons.

### D. A teacher's work

**27. Nothing typed is kept until it is saved.** *High. Reproduced.*
No draft anywhere. Lost without a question: a reload, closing the tab,
the update banner's Reload, the phone's back button (which leaves the
app), Back in the pronouns editor with changes pending, a personal set's
wording on switching tab or when a colleague's save arrives, and the
"Same word" link inside the card editor, which opens the other card over
unsaved changes.

**28. A card editor left open undoes a colleague's correction.** *High. Reproduced.*
Tessa opens a card. Tomas corrects its English and saves. Tessa adds a
transliteration and saves: the English is back as it was, and both were
told "saved". The 0.580 fix covers two saves landing at the same
instant, not a save from a screen that is behind. Personal sets, a
deck's number parts and a course's practice switches are saved whole in
the same way.

**29. Cards saved without a connection can be lost in five ways.** *High. Reproduced except where said.*
- *Dropped by a server fault.* The 0.580 rule keeps a waiting card
  through a gateway's error page, but not through the server's own "500"
  answer (a full disk, too many open files): "could not be sent and was
  discarded … Try again in a moment", with nothing left to try with.
- *Sent under the next person's name.* The queue records the space, not
  the person. A teacher signs out with two cards waiting, a student signs
  in: "2 cards sent", and the student owns them. The sign-out dialog
  does not mention waiting cards.
- *The earlier of two edits.* Edit a card offline twice: the second edit
  starts from the old card and goes up whole. "2 cards sent"; the first
  change is gone.
- *Aged out.* After fourteen days a waiting card is never sent, is still
  counted as waiting, and is deleted by the next offline save. The 51st
  pushes out the first. (Run on the queue itself.)
- *Refused.* A replaced key or a suspension discards the card's content
  and keeps only its name (traced).

**30. A new card can be made twice.** *Medium. Reproduced.*
The save reached the server and the answer did not come back (a slow
network, a timeout): the card is sent again, and with Save and publish
students get both. Two tabs open when the connection returns send every
waiting card twice.

**31. Two saves of one published card at once still lose one.** *Medium. Reproduced, ten times in ten. 0.579 #4, half fixed.*
Drafts merge. A published card's changes are held as one lump, and the
later lump wins.

**32. A restore from a file that fails midway doubles on the second try.** *Medium. Reproduced.*
Three of six cards in, "Something went wrong"; pressing again made nine
cards and two decks.

**33. "Add existing cards" removes cards someone else added meanwhile.** *Medium. Reproduced.*

**34. Number words cannot be saved if a colleague saved the shared set first.** *Low–medium. Traced.*
The only advice is "Open them again", which discards what was typed.
Decided when a set had one author; sets have been shared since 0.696.
And one teacher saving twice at once gets past the check (reproduced).

**35. Deleting many cards asks for no typed word and has no undo**, and
no delete dialog says what students lose. *Low. Traced.*

### E. One person's action, everybody's loss

**36. A school's numbers vanish for every student when the teacher who typed them stops teaching.** *High. Reproduced.*
Suspended, left the space, taken off the course, or account deleted and
material handed over: students are sent no numbers, every numbers unit
points at nothing, and no teacher can open them to correct them. They
are still on the server and come back if that teacher does.

**37. In a school with two courses, only the first teacher's course gets numbers.** *High. Reproduced on the server.*
The other course's students get no number questions, even when their
own teacher has written numbers.

**38. One space's admin clearing a former member breaks another space.** *High. Reproduced.*
A teacher in spaces A and B is deleted; A's admin presses "delete for
good". In B, students stop receiving that teacher's name cards, hand-over
moves nothing, and cards in no deck are out of anyone's reach.

**39. Any teacher of a course that uses a deck can delete it for every course.** *Medium. Reproduced.*
A helper on course A deleted a deck owned by someone else; course B's
student went from three cards to none. No question is asked by the
server, and it cannot be undone.

**40. Reports from every space share one limit of 500.** *Medium. Reproduced.*
One student sending many pushed another space's unread reports out,
silently. Feedback to the App admin has the same shape.

**41. Smaller ones.** *Low. Reproduced.* A recording's bytes are not
checked against its name, so a student can put the wrong sound under a
recording a teacher has yet to upload. Issuing a new key writes the
whole account back and can undo a rename made in the same moment. More
than about forty people writing to one list in the same instant get
errors, and failed sign-ups leave accounts nobody holds the key to. The
last App admin can delete their own account. Any teacher's key can
delete the school's number system, though no screen offers it.

### F. Backups

**42. Nothing is automatic, and nothing off the server.** *High. Traced.*
No timer, no nightly copy, no second location. The one copy behind each
document sits on the same disk. Whether production keeps its data at all
cannot be told from the repository or from the app (0.601 #22): only the
server's start-up log says where data is going, and a wrongly typed
folder counts as safe.

**43. "Verify a backup" passes a file with nearly everything removed.** *High. Reproduced.*
Every picture, number system, report, sign-in key, card list and space
record deleted, every recording's sound replaced, every practice
document emptied: no problems found. The check sums written into the
file are never read. Restoring a file with no sign-in keys into an empty
site left nobody able to sign in, and the report did not say so.

**44. A backup leaves out what it could not read, and says it is complete.** *High. Reproduced. 0.601 #15.*
One person's practice, or a card's picture.

**45. One damaged record blocks every backup.** *Medium. Reproduced.*
The opposite fault, at the worst moment: a half-written card answers
"unreadable" and no file is made of the healthy rest.

**46. On a fresh site, Main's own settings do not come back.** *Medium. Reproduced.*
Every Main deck with a personal set went missing for students and
teachers (five decks became four), with Main's invite code and, unless a
box is ticked, its admins.

**47. Three things are in no backup.** *Medium. Reproduced.* Feedback
about the app (said in 0.552, still so), a space's logo, and students'
sign-in links, which are dead after a fresh restore until an admin opens
People, and only if the new server has the same `ADMIN_KEY`.

**48. A large backup can be made and never read back.** *Medium. Traced; the limit reproduced.*
Past about 500 megabytes the browser cannot open the file to verify or
restore it, and says a good file "isn't readable". Separately, making
one reads every person's practice first, and will pass the app's
twenty-second limit on a large enough site.

**49. A restore interrupted before its last step looks empty.** *Low. Reproduced.*
People can sign in, yet the admin lists show one user and no courses. A
backup taken then holds almost nothing. Running the restore again mends
it; nothing says so.

### G. Staying up

**50. One teacher's save can stall a large space for a minute.** *High. Reproduced at 2,000 cards and 200 students.*
A save changes what students hold, so every open app fetches all of it
within 45 seconds, and the server reads every card from disk for each.
At 200 students, 158 waited past twenty seconds and a teacher's own
request took 28. Thirty fetches in one instant ran the server out of
open files, which answers "500" to everyone, and that is what drops the
waiting cards of finding 29. The production limit was not checked.

**51. Anyone on the internet can fill the disk or the memory.** *Medium. Reproduced.*
The sync door takes any well-formed token, with no account behind it:
forty megabytes a second, until every save by everyone fails. Eighty
unfinished uploads took the server from 98 megabytes of memory to over a
gigabyte. Guesses at the admin key are unlimited (300 in under a
second). If that key leaks, any account can become App admin and any
student's sign-in link can be worked out.

**52. A bad deploy gives installed apps a blank page.** *Low–medium. Reproduced with altered builds.*
A build that fails at start is taken automatically; nothing is drawn,
and after the fix it takes two launches to recover. Worse: the server
answers a missing script with the app's front page, the phone stores
that as the script, and stays blank until the next deploy. Practice on
the device was untouched throughout. Whether the deploy waits for the
checks is set outside the repository and was not seen.

**53. A download that starts and never finishes stops syncing until relaunch.** *Medium. Reproduced.*
A tunnel or a lift mid-sync: nothing more reached the server for the 75
seconds watched, through reconnection and returning to the app.

**54. One crash screen for the whole app, and nobody is told.** *Medium. Reproduced.*
A fault in the card editor shows "Something broke" and the typed card is
gone. A fault that recurs in a teaching screen locks that teacher out of
practising as well. A fault inside a button press shows nothing at all.
No error is ever reported to the server, so the owner learns of a crash
only if someone says.

**55. An empty but well-formed answer about material is acted on.** *Low. Reproduced.*
All sixteen cards withdrawn and "Nothing to practice yet". It mended
itself completely at the next good answer.

**56. The server's rare ones.** *Low.*
- An emptied file still reads as "never written" (0.601 #13,
  reproduced): a deck silently missing from a student's material, or the
  list of courses rewritten with one course in it.
- The sync door stores anything shaped like an object (0.601 #14,
  reproduced): 500 cards replaced by one empty entry, and the copy behind
  it gone at the next write.
- A practice document is deleted without asking which version (0.601
  #16).
- Files left by a killed write are never cleared (25 kills left 41
  megabytes).
- Names over about 230 bytes cannot be stored; the start-up rename stops
  at one oddly named file; there is no last-resort handler for a fault
  nobody caught; the write lock assumes one server process and nothing
  in the repository holds the host to one.

### H. Deliberate, for completeness

**57–61.** My space's cards are deleted at every server start (the
owner's decision, 0.719), so a restore brings them back only until the
next deploy, and a test still says they are held. A device whose clock
is behind loses its later answers to another's earlier ones. Daily
counts take the larger of two devices', not the sum. Progress set aside
is destroyed after 180 days. A sign-in key is the only way in: a learner
who loses theirs depends on an admin, which the app does say beforehand.

## What to do, in order

1. **A copy off the server, made without anyone remembering** (42), and
   a backup that tells the truth about itself (43, 44, 45). Until this
   exists every other fix protects data that one lost disk still takes.
2. **Every door records** (1–6): settle the question on screen however a
   session ends.
3. **Work that waits belongs to somebody** (19–23, 25, 29, 30): practice
   set aside, queued cards and open tabs are stamped with their person,
   and every door out goes through the one Log out uses.
4. **A teacher's typing is kept** (27), and a save sends only what that
   teacher changed (28, 31, 33, 34).
5. **Merges that keep what they are about to drop** (9–15, 18), and a
   sync on returning to the app.
6. **A replaced key is refused by name** (16), with the sync door open
   only to real accounts (51, 56).
7. **Nobody takes another's material with them** (36–41).
8. **Staying up** (50, 52–54): one read of the material per version, a
   limit on what is read at once, a plain "couldn't start" page, a crash
   screen per part, and a crash log the owner can read.
9. **Restores** (46–49) and the rest.

Each with the test that was missing. The last audit's rule stands: a
fixture must be a document as a device really holds it. To it, add: a
test for a door out must be followed by the next person coming in.

## To check by hand, outside the repository

- The server's start-up log names the data folder and where the choice
  came from. It should say the volume.
- Whether the host runs exactly one copy of the server, restarts it when
  it dies, and how many files it may hold open.
- Whether a deploy from `beta` waits for the checks to pass.
- Real Safari on a phone: whether storage is kept for an app not added
  to the home screen, and what a week away costs.

---

## Technical appendix

Lines are as of commit b323c67. `AT` is `src/ArabicTrainer.tsx`, `CJ` is
`server/api/courses.js`. Reproductions were scratch scripts and are not
in the repository; each is described closely enough to be written again
as the test its fix should arrive with.

**1–3.** The only write is `applyGrade` (`AT:15787`). Leave:
`AT:18163-18172` calls `setSession(null)`. Time up: `AT:16047-16051`.
Re-deal: `AT:15410-15431` calls `resetExercise()` when any queue entry
changed. Chromium, real server: two answers, then each exit → one
recorded; saved session of 0.1 minutes → "0 / 0"; `delete-card` on a
later card with a verdict up → verdict gone, count 1/20 → 1/18.

**4.** Draw guard `AT:16672`; a `storage` event carrying the deletion →
empty body, root class `in-exercise`.

**5–6.** `gridMarks` (`AT:15250`) ignores `overridden`; `verbMarks`
(`AT:15219`) honours it. `easedFor` set at `AT:15747` before the write;
flash at `AT:15777` unconditional.

**7.** `src/scheduler.ts:284` returns early for an answer before due.

**9.** `src/sync.ts:245-249` takes a drawer entry whole by later `at`;
the fold stamps `at` now (`src/shared.tsx:6769`, `6978`, per form
`7006`). `useLiveRefresh` (`shared.tsx:5972`) refreshes on resume; sync
is triggered only at `AT:12408`, `12485`, `12585`.
`tests/sync.test.mjs:510` asserts the rule.

**10.** `materialVersion` assigned only at `AT:13847`, `13970`; merges
adopt at `AT:12240`, `12868`. Real server: last deck detached and
re-attached → `unchanged`; student removed and re-added → `unchanged`.

**12–15, 18.** `sync.ts:232-234` (tombstone filter, no parking);
`sync.ts:283-286`, `305` (settings whole; `AT:13895` stamps the
automatic language switch); `src/numbers/generate.ts:733` (server id
where the device holds `srv<id>`), `:823` (`!(type in mine)`);
`sync.ts:125-142` (forms from the later side; `tests/sync.test.mjs:272`
asserts it); `sync.ts:254-257`, `resetScheduling` `AT:14217`,
`withProgress` `shared.tsx:6784`; `splitFromHeld` `shared.tsx:6823`;
`src/languages.ts:1340`; `AT:14232`, `15937`, `16009`.

**16.** `server/api/sync.js:281` tests the token's shape only.
`moveSyncDoc` `sync.js:249`, `273`; `CJ:7810-7814`
(`.catch(() => {})`, then `ok: true`). `whoami` 401 ignored at
`AT:11927`. Link codes: `CJ:911`, `926`, `937`.

**17.** Server 413; nine `persist` sites, none deletes a card.

**19–23, 25.** Forced sign-out `AT:11931`; `LeaveSpace` `AT:21776`;
`CloseAccount` `AT:21837`, `18198`. `runSync` returns when one is
running (`AT:12163`), so `parkForLogOut`'s extra trip (`AT:12738`) waits
for nothing; the earlier trip adopts at `AT:12240-12248` and rewrites
the token at `AT:12281`. Storage listener `AT:12857-12878`. Parked copy
deleted only at `AT:12778`; park failure `AT:12745-12749`.
`src/spaces.tsx:292` stores the account before `adoptParked`.

**24, 26.** `loadData` `AT:8538-8554` catches and returns empty.

**27.** No `beforeunload`. `src/pronouns-editor.tsx:238`;
`spaces.tsx:10638`, `2090-2093`, `10547`; `src/card-editor.tsx:11097`,
`spaces.tsx:8915`.

**28.** `spaces.tsx:8938-9041` sends the whole card with no `touched`
and no revision; `CJ:4579-4596`. `save-set` `CJ:5027`.

**29.** `isTransient` (`src/outbox.ts:107`) matches `http-5xx`;
`call()` (`src/courses-api.ts:265`) reports a JSON 500 as its `error`
word. `src/send-waiting.ts:113-121`; learner reports `AT:12535`.
`tests/outbox.test.mjs:254` has no JSON-500 case. Entry carries `org`,
not handle (`spaces.tsx:8570`); `logOutHere` `AT:16151`. `absorbSaved`
ignores `{kept:true}` (`spaces.tsx:8604`). `OUTBOX_DAYS`
`outbox.ts:49`, `76`, `175`, `198`.

**30.** `spaces.tsx:8561-8574`; the drain's guard is per tab
(`send-waiting.ts:98`).

**31.** `CJ:4579-4596` merges per top-level key; a published card's
changes sit under `pending` (`spaces.tsx:9037`, `into: "changes"`).

**32–34.** `spaces.tsx:4864`, `7744-7788`; `10215`, `10113-10124`;
`CJ:5587-5645` (`stale-system` at `5609`, check then unconditional
write).

**36–37.** `spaceWordSets` `CJ:3176-3205` looks only at current course
teachers and deck owners; `my-material` `CJ:5916-5928`, `5977`;
`src/number-modules.ts:18`.

**38.** `admin-purge-former` `CJ:7374` refuses when the account exists,
so `listOwner` at `7399` is always null and the list is always deleted.

**39–41.** `delete-deck` `CJ:5160-5174`; `MAX_FLAGS` `CJ:2689-2694`,
feedback `2782-2789`; clips `CJ:6423-6432`, `6480-6491`; reissue
`CJ:7810`; sign-up `CJ:2381-2383`.

**42.** `railway.toml` holds the start command only;
`server/store.js:55` counts any `DATA_DIR` as durable;
`server/index.js:364` is the only use.

**43–45.** `verifyBackup` `spaces.tsx:1650-1695`; `digests` written at
`:1426`, never read. `CJ:6827`, `6963` (`.catch(() => null)`).

**46–49.** `CJ:2088`; manifest `CJ:6852-6889`, `RESTORABLE` `:1907`;
`imageHashes` `CJ:6805` against `org.logo` `:7577`; `ensureLinks`
`CJ:911`, `926`. `JSON.parse(await f.text())` `spaces.tsx:3868`,
`4458`; `CJ:6825-6838`; `CALL_TIMEOUT_MS` `src/courses-api.ts:179`.
`spaces.tsx:1516-1523`.

**50.** `readManyJson` `CJ:1110` opens every key at once, per request,
uncached.

**51.** `sync.js:281`, clip limit `:312`; bodies buffered before the
token check (`server/index.js:233`); no `maxConnections`, Node's default
300-second request timeout.

**52.** `server/index.js:204` serves the shell with a 200 for any
missing path, `/assets/` included.

**53.** The deadline is cleared when headers arrive (`sync.ts:317-324`,
`courses-api.ts:233-246`); the "already syncing" flag is then never
released.

**54.** `Recovery` in `src/main.tsx:42` is the only boundary; no
`window.onerror` or `unhandledrejection` handler.

**56.** `CJ:623` (`if (!raw) return null`), `:675`; `sync.js:396-410`
(the guard fires on zero items and is switched off by a flag the device
sends); `sync.js:453`, `src/sync.ts:904-913`; `store.js:114`.

**Tests that do not exist and would have caught these:** everything in
the last audit's list, and: a sign-out with a sync in flight, with a
second tab, and with the store full, each followed by another person's
sign-in; a queued card meeting a JSON 500, a sign-out, a second edit,
and a lost answer; a save from an editor opened before a colleague's
save; a teacher who wrote the numbers leaving; a deck deleted by a
teacher of one of its two courses; a former member cleared from one of
two spaces; a backup with records removed put through Verify; a backup
with one unreadable document; a restore into an empty site compared
record for record; two hundred devices fetching material at once; a
missing file under `/assets/`.
