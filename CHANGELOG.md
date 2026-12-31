# Changelog

What changed in each release, in plain language. The number shown at the
foot of the menu behind your initial is the one to look up here.

Releases count: 0.1, 0.2, 0.3 … 0.9, 0.10, 0.11. The second digit is a
counter, not a decimal, and 1.0 is reserved for whenever the app is
considered launched. The release lives in `package.json`'s `version` field
and moves once per batch of work you would notice, not once per commit.

## 0.931 — 31 December 2026

**Ready for many more people, and for strangers.** The first part of getting
the app ready to open to everyone.

For everyone:

- **Updating the site no longer takes it away for longer as it grows.** With
  100 teachers and 1,000 students it would have been off for a minute at
  every update; the check that took that long now runs after the site is
  back.
- **Many people opening the app at the same moment are all answered.** Sixty
  at once used to get errors. Tried with 2,000 teachers and 20,000 students
  stored, and 300 students arriving together.

For whoever runs the site:

- **A nightly copy of any size can be put back.** Past about 400 MB it was
  made every night and could not be restored.
- **Nothing is stored for someone without an account.** Before, anybody on
  the internet could fill the disk.
- **Codes and keys can't be guessed by trying them all.** After 40 different
  wrong ones from the same place, the app asks for ten minutes' wait. Typing
  the same wrong code again, or a class joining together, doesn't count
  against anyone.
- New invitation and course codes have three words instead of two, and new
  sign-in keys end in eight characters. The ones people already have go on
  working.

## 0.930 — 31 December 2026

**Any card can be duplicated.**

For teachers:

- **Duplicate** is in the three dots of every word, sentence, conversation
  and text, in your lists, in a module and on the open card.
- It opens a copy with everything filled in, in the same modules. Nothing is
  made until you save it, and it starts as a draft unless you publish it.
- The recordings, a text's song and the card's ID are left out, since they
  belong to the original. In a conversation or text, a line picked from a
  sentence card keeps that sentence's recordings.
- Cards of a word set (pronouns, numbers, People) can't be duplicated. Cards
  in My space keep "Copy to the space" instead.

For students: nothing changes.

## 0.929 — 31 December 2026

**The Vietnamese People word set starts empty, in seven groups.**

For teachers:

- **The boxes are empty until you write in them**, as in every other word
  set. Each still says who it is for, such as "To a man a little older". A
  group can go in a module once some of its words are written.
- **"I" and "you" are apart from "he", "she", "we" and "they".** A unit can
  teach *em* and *anh* without *anh ấy*, and leave it for later. The groups
  are now: Your own age, A little older or younger, We and they, Your
  parents' age, Your grandparents' age, He and she, Family and close
  friends.
- **"We and they" comes third**, since it needs no other word first. "He and
  she" comes after the ages, since it is built from their words (*ông ấy*
  from *ông*).
- Words already saved keep their recordings, their ticks and their modules.
  A module that had one of the old groups now shows its words under two or
  three of the new ones. Words you had not saved yet are now empty boxes.
- "Add a pair" is on the groups that hold pairs.

For students: what they know is kept. Words not started yet may come in a
different order.

## 0.928 — 31 December 2026

**The Vietnamese People word set works like Numbers: one page for each group.**

For teachers:

- **People opens on its five groups**, from "Your own age" to "Family and
  close friends". Each opens on a page of its own.
- **The words are in boxes on that page**, ready to change or record, with
  no "Change" button first. The tick beside each one is still there.
- **Each group goes in a module by itself**, from its own page or from the
  module's "Add word sets". Adding a group you have not saved yet saves its
  words too.
- A module, and your list of cards, show each group as a separate item, so
  one can be removed and the others kept.
- "Add a pair" adds it to the group you are on.
- Each group is saved on its own page, so there is no longer one Save for
  the whole set.
- A People set already in a module stays there, with all its groups.

For students: nothing changes in what they have. Given only some of the groups,
they start with the earliest one they have.

## 0.927 — 31 December 2026

**A question says which gender it wants, instead of what it does not want.**

- Asked to write "My dear", where the masculine and the feminine are on two
  cards, the line under it now says "masculine" or "feminine". It used to
  say "More than one answer for this — not حبيبتي".
- It works even where the teacher did not fill in the gender, when the two
  words differ only by the feminine ending (حبيبي and حبيبتي, تعبان and
  تعبانة).
- "Not …" stays for two different words with one meaning, such as صح and
  يمين for "right", where a gender would not tell them apart.
- Writing the other gender, where it has a card of its own, is still not counted
  as a mistake: the question is asked again.

## 0.926 — 31 December 2026

**In a Vietnamese conversation, the two people swap "I" and "you".**

- For students: when one person says *em* to *anh*, the other now answers as
  *anh* to *em*. Before, both people used the same word for "I", as though
  they were the same person. Two people of the same age still say the same
  words to each other (*tôi* and *bạn*).
- For teachers: write "I" and "you" as blanks in every line of a
  conversation, as in a sentence. "Who is who" shows them as one choice,
  with how many pairs of people the conversation works for, and there is
  nothing to set for them line by line.
- A pair is used in a conversation only when the People list also has its
  answer. In the list as it comes, talking to *bác*, *ông* or *bà* has none,
  so those are used where one person does the talking, not where both do.
  Add the answer as a pair of your own to use them.
- With three people talking, the third uses the same words as the second.
- A name is still not matched to who says it: the app does not know whether
  a name is a man's or a woman's. Turn down the sentences that don't fit
  when you approve them, and conversations leave them out too.

## 0.925 — 31 December 2026

**Vietnamese "I" and "you" follow who is talking to whom.**

For teachers:

- **A new word set, People**, under Material, Word sets. It comes filled in
  with the usual pairs, such as em and anh for a man a little older, in five
  steps from people your own age to family. Untick what you don't teach,
  change any word, record it, or add a pair of your own. Save it, then put it
  in a module.
- **Write a sentence once and leave "I" and "you" open.** The blanks "I",
  "you", "he", "she", "they" and two kinds of "we" are filled from the
  People set, and "I" and "you" always change together. You read and approve
  the sentences before students meet them, as with any blank.
- A phrase is no longer offered three boxes for younger, same age and elder.
  A card that already has them keeps working.

For students:

- **One question when you start Vietnamese**: which words for "I" to learn,
  the ones a man uses or the ones a woman uses. It is in Settings too.
- **A line says who is meant**: "Said to a man a little older". When you
  write, you speak as yourself. When you read or listen, it can be anyone.
- **New exercise, "Who says what?"**: you are told who is talking to whom and
  pick the word for "I" and the word for "you".
- New pairs open one step at a time, once the step before is learnt.

Arabic and Hebrew are unchanged, and so are Vietnamese sentences written with
fixed words.

## 0.924 — 30 December 2026

**Cards move up by simpler rules, and no longer get stuck.**

- **Two right answers finish a level**, in any exercises. It was four, with
  every exercise right at least once, so a card could wait for ever on one
  exercise that never came up, usually a matching one.
- **A card with several forms climbs as one.** Each form is right once on
  each level: a plural, a feminine, each person of a verb's tense, each line
  of a conversation. "Choose what you say next" is asked again.
- **Two wrong answers in a row move a card back one level**, a Learnt card
  too. One wrong answer changes nothing. "Paused" is gone.
- **A small spelling slip counts as neither right nor wrong**, in every
  writing exercise. The question still comes back in the session.
- **A Cleared card is Learnt after being right on two later days**, on any
  of its hardest questions. Before, every one of those questions needed both
  days. The first review now always comes a day after the last level.
- **Each card shows its count**: "Level 2 · 1 of 2 right", and what it takes
  to move up.
- An answer written with a hint that shows it counts as wrong, and the screen
  now says so rather than calling it a near miss.
- "Almost there" on Progress is now called "Cleared", as everywhere else.
- "This was too easy" moves the whole card up a level, all its forms with it.
- Nothing you have earned is lost. Cards that were stuck move on by
  themselves, so some will be a level higher than you remember. A card whose
  forms were on different levels carries on from the lowest one.

## 0.923 — 30 December 2026

**"Did you sound like this?" is larger.**

- In "Say it out loud", the question you answer after hearing the recording
  is now clearly larger than the instruction at the top, since it is what
  the exercise asks. It was the size of a note.
- It now reads "Did you sound like this?" instead of "Did yours sound like
  this?".

## 0.922 — 30 December 2026

**A teacher's card lists can be filtered by images.**

- The Filter panel has a new choice, **Images**, under Recordings: **With**
  or **Without**. It is in every card list that has a Filter button: the
  Cards tab, a module's cards, and the list for adding cards to a module.
- A card counts as having images when any of its forms has one.

## 0.921 — 30 December 2026

**Tapping around a card no longer plays its recording.**

- On a card's page, a tap almost anywhere, even on the back arrow, could play
  one of its recordings instead of doing what was tapped. It showed on cards
  with recordings, most of all those with several forms, and so right after
  saving an edit. Now only the play buttons play. It had been so since 0.917.

## 0.920 — 30 December 2026

**"Said to a woman" and notes like it are larger.**

- The green note under a question that says which answer is wanted ("Said to
  a woman", "feminine", a teacher's clue) is now nearly as large as the
  instruction above it, in every exercise. With the phone's keyboard open on
  a small phone it gets slightly smaller, so the answer box stays in view.
- The same notes are larger on the tiles you match, and under "Which form it
  is" in Learn more.

## 0.919 — 30 December 2026

**Matching recordings to numbers gets its five recordings more often.**

- "Match each recording to its Arabic numeral" often came with three
  recordings and five numerals, so the last pairs were easy to guess. It now
  fills up to five recordings and seven numerals with other recorded numbers
  you have already met, including ones you know well. The same goes for
  matching recordings to Eastern Arabic numerals.
- Those added numbers count like the rest, so a mistake on one is noted.
- It can still be shorter where you have met fewer than five recorded
  numbers. A number you have never met is not added.

## 0.918 — 30 December 2026

**A sentence that says "Said to a woman" no longer says "feminine" as well.**

- "Where do you live?" said both, one above the other. Now only "Said to a
  woman" shows, and the same for a man, for several people and for who is
  speaking. Under a picture, "female" goes in the same way.
- "feminine" still shows on a sentence where nothing else tells you which one
  is wanted.

## 0.917 — 30 December 2026

**Checking a form no longer makes its tile grow.**

- In "Read each form, then check how it is said", **Read it right** and
  **Misread** now sit under the English, so every tile keeps its height and
  the forms below stay where they are. On a narrow phone "Read it right" is
  written on two lines. The same goes for "Read each one, then tap to
  check", the exercise on word endings.
- A form you marked as misread turns red instead of green.
- **How a form is said is now its play button**, where it has a recording.
  Tapping the word above it plays it too. A slow recording has its own
  small button under it, and that tile is a little taller from the start.
- When the table comes back for the forms you misread, "Read right last
  time" is under the English as well.

## 0.916 — 30 December 2026

**The verb tables always say which "you" a row is about.**

- In "Read each form, then check how it is said" and "See how this verb
  changes", two rows could both say "You do". They now say "You (m) do" and
  "You (f) do", and "You (pl) do" for several people. It happened where the
  card's English was written with "You" in it.

## 0.915 — 30 December 2026

**The keyboard stays open when you tap listen.**

- **Tapping Play or Slow while typing an answer no longer closes the phone's
  keyboard.** What you have typed stays, and you carry on from the same place.
  The same goes for a song's player.

## 0.914 — 30 December 2026

**Somebody without an account can record words for you.**

- **A module's Recordings has "Ask somebody to record".** It makes a link for
  its missing words, or for all of them when you want another voice.
- **Whoever opens the link says their name and records**, one word after
  another. No account, and they see nothing but those words.
- **You listen first.** What they sent waits at the top of Recordings: play
  each one, keep it or not, or keep them all. Students hear nothing until
  then. A word you didn't keep is asked for again.
- **The link works for 30 days, or until you close it**, for anybody who has
  it. What was sent before that stays for you to hear.

## 0.913 — 30 December 2026

**Record a whole module's missing words, one after another.**

For teachers:

- **The word fills the screen: tap to record, tap to stop.** It plays back, and
  the next word comes by itself, so two taps a word. Tap again to redo it,
  skip any, go back, or stop whenever you like: what you recorded is kept.
- **Recordings now opens on what is missing**, module by module, with every
  module's words and recordings beside it. A module's three dots go straight
  to its own.
- **A voice shows what it hasn't recorded yet**, so a second person can go
  through the same words.
- **Cards say how much of them is recorded**: "1 of 16 recorded" on a verb with
  one form done. The Recordings filter tells all, part and none apart.

A word recorded this way reaches students straight away, even while the card
has changes you haven't published. Those changes stay unpublished.

## 0.912 — 30 December 2026

**Recordings know their accent, and learners can choose the one they hear.**

For learners:

- **"Which accent do you want to hear?"** is asked with "How you like to
  learn", once, and only where your courses have recordings in two accents or
  more. "No preference" is one of the answers, and Settings changes it.
- **Your accent plays whenever the word has it.** When it doesn't, you hear
  another, and the answer says which: "Hebron accent".
- **"Recorded by" is gone from exercises.** It stays on a card's own page.
- **Recordings start and end with the voice**: the silence before and after is
  no longer played, on old recordings too.

For teachers:

- **Material has a new tab, Recordings.** Under Accents, write the list of
  accents once for each language. Under Voices is everybody who recorded: tap
  one to hear their recordings, give them their accent, or change their name
  everywhere at once. Two spellings of one person become one the same way.
- **"Who is speaking?" is one line that remembers the last person.** Change
  opens the list of people, so a name is typed once.
- **A new recording plays back when you stop**, and is kept unless you record
  it again.
- **Each recording has three dots**: Record again (same name, same speed),
  change who is speaking or its accent, and Delete.

Recordings without a name stay as they are.

## 0.911 — 30 December 2026

**"Masculine", "Said to a woman" and the like now show where you need them, and nowhere else.**

Now said in the question:

- **"Fill the gap" says which form it wants** when two forms fit, such as
  "masculine" for آسف. So do gaps in conversations and texts.
- **Whole sentences say who is speaking or spoken to**: "I'm tired today"
  says "Said by a woman", "Are you a teacher?" says "Said to a man". This
  needs the word that changes to be on one of your cards.
- "Your name" on its own says "Said to a man" instead of "you (masculine)".

No longer said where it told you nothing:

- Nothing stands under the answer. **What form the word was is in "Learn
  more"**, only when the English or the picture doesn't already say it. "Said
  to a woman" after a sentence you read is there too.
- "Dog" says "masculine", not "masculine singular". A picture says "male" or
  "female" and no longer how many.
- When you choose from options, the form is named only if another form of the
  word is among them.
- A gap says nothing when its sentence already settles it: "The girl is ____".
- "She writes" no longer says "you (masculine)", and "Write the missing form"
  no longer repeats the person.

When you write the wrong form, the reply is now short, "You wrote the
masculine", in sentences too. There it used to say "one letter out" and ask
again; it now counts as a mistake straight away.

For teachers: a sentence with "I" in it can be set to "By a man" or "By a
woman", where "Said to" was.

## 0.910 — 30 December 2026

**Eastern Arabic numerals (١٢٣) are larger and easier to read.**

- **A question that shows both kinds of numerals puts them one above the
  other**: the Eastern Arabic numeral large, the Arabic numeral smaller
  under it. They were side by side, with the Eastern Arabic one small. This
  takes one more line.
- **They are larger everywhere else in a session too**: where a question
  shows only them, in the answer, and under "Learn more".
- **١٠٠٠ is written with nothing in it**, as schoolbooks and prices write it.
  From five figures up a small gap parts the thousands: ١٢ ٥٠٠. There was
  a mark that phones drew in different places.
- **Long Arabic numerals always have their commas**: 123,985,936. Some had
  none. You can still type a number with or without them.

## 0.909 — 29 December 2026

**The phone's keyboard no longer changes the answer you type.**

- **No correcting, no capitals added and no word suggestions** while you
  type an answer, so what is marked is what you wrote, and the keyboard does
  not give the spelling away.
- The app can only ask. Most keyboards listen, but some may still suggest
  or correct.
- Boxes for writing cards keep the keyboard's help.

## 0.908 — 29 December 2026

**Every recording can say who is speaking, numbers and times included.**

For teachers:

- **Numbers and times now ask "Who is speaking?"**, like every other
  recording, and the pencil names one you already made.
- **Recording is the same screen everywhere.** In Add cards, "+ Recording"
  now opens it too, so you can add a name, a slow recording or a file there.
  That is one tap more than it was.
- **Names already used nearby are offered to tap**: anywhere in your
  numbers, on the same table, conversation or list of cards.
- **Fixed: slow recordings of numbers and times were lost.** The screen
  offered them but never kept them. Any made before this have to be
  recorded again.

For learners: a named recording of a number or a time says "Recorded by"
and the name, and a slow one can be played.

## 0.907 — 29 December 2026

**One note instead of two when both say the same thing.**

- **"Your name: you (masculine)" no longer sits above "Said to a man".**
  Only "Said to a man" stays, under the question and under the answer. The
  same goes for "Said to a woman", "Said to several people", "Said by a
  woman" and the rest.
- A note that adds something of its own stays, such as "past" for a verb.

## 0.906 — 29 December 2026

**The questions about how you like to learn have much less to read.**

- **Each screen is a question, one short line and the answers.** The question
  names the language itself, as in "Do you like learning Arabic with Latin
  letters?", so the title and the "For Arabic" line above it are gone.
- **A progress bar shows how far along you are**, as in a practice session.
- **You can go back to change an earlier answer**, with a Back button beside
  Continue or your phone's own back. What you chose is still there.
- "Skip for now, or change it later in Settings" is one line at the bottom.
- **The Vietnamese question shows a word**: "rising tone" for sách (book), in
  Settings too.

## 0.905 — 29 December 2026

**The question about learning through English is easier to understand.**

- It now gives two sample questions, "What does مرحبا mean?" and "How do you
  say thanks?", in place of "Going between Arabic and English" with arrows.
  Settings says the same.

## 0.904 — 29 December 2026

**The questions about how you like to learn say which languages they are for.**

- **A small line above each question names them**, such as "For Arabic" or
  "For Arabic and Vietnamese". Only the languages you are learning are named.
- **Settings has the same line**, under "When you practise".

## 0.903 — 29 December 2026

**The questions about how you like to learn have a proper screen.**

- **It has a title**, "How you like to learn", in a bar at the top like the
  app's other screens, and says "1 of 2" so you know how much is coming.
- **Continue sits at the bottom of the screen**, as in an exercise, with
  "Skip for now" as plain text above it.
- **The answers look like the choices in an exercise**, each with a small
  icon.
- **It says that Latin letters are only a helper**: you will still mostly
  learn in Arabic or Hebrew script. The first answer now reads "I like Latin
  letters as a help". Settings says the same.

Nothing about practice changes, and nobody is asked again.

## 0.902 — 29 December 2026

**Recordings all play at about the same level.**

- **A recording made too loud is turned down, and a quiet one is turned up**,
  everywhere a card's recording plays, for learners and for teachers.
- **There is a ceiling.** A shout or a knock in the middle of a recording can
  no longer come out much louder than the rest.
- **The recordings themselves are not changed**, so this covers every one
  already made.
- A faint recording made in a noisy room comes out as loud as the others,
  with its background noise louder too. Only recording it again fixes that.
- Songs attached to texts still play as they were made.

To check on a real phone: that a few loud and quiet recordings sound alike,
on an iPhone above all. Checked here in computer browsers only.

## 0.901 — 29 December 2026

**The pictures in "Listen, then choose the picture" are much larger.**

- **The four pictures now fill the room between the Play button and the
  buttons at the foot.** On most phones each one is about half as wide
  again as before; on a tablet or a computer, up to twice as wide or more.
- **They adapt to the screen**, and never go under the buttons. On a short
  screen the empty gaps above them close first, to leave them more room.
- **With the phone on its side, all four stand in one row.** Before, two of
  them were partly hidden behind the buttons.
- Once you have answered they shrink as before, so the verdict and the
  right answer fit on the screen.

To check on a real phone: that the four pictures and the buttons are all in
view without scrolling. Checked here on emulated screens only.

## 0.900 — 29 December 2026

**The play button no longer flashes when you tap it.**

- **Tapping play under an answer goes straight to pause.** For a split
  second the button used to say "Loading" and grow to twice its width, even
  with the recording already on your phone.
- **"Loading" now shows only when a recording is really slow to arrive.** On
  the small play buttons the icon pulses instead, so they keep their size.

## 0.899 — 29 December 2026

**You choose how you like to learn.**

- **Two short questions, each on its own screen, with examples in the
  language you are studying.** "Do you like learning with Latin letters?"
  for Arabic and Hebrew, "Do you like pronunciation notes?" for Vietnamese,
  and "Do you like learning through English?" for everybody.
- **New learners see them right after saving their sign-in key.** Everybody
  already learning sees them once, the next time they open the app. Joining
  a course in a language that needs a question you have not had brings that
  one. People who only teach are not asked.
- **"Skip for now" keeps everything as it was.** The same questions are in
  Settings, under "When you practise", and one answer covers all your
  languages.
- **"Only when I'm stuck"** keeps Latin letters behind the hint: no exercise
  is asked in them, and they no longer follow an answer. **"I prefer to learn
  without them"** takes them out of practice altogether. A card's own page
  still shows them.
- **"I prefer as little English as possible"** asks exercises without English
  wherever a card has them, such as pictures and recordings. English stays
  where a card has nothing else, and meanings are still shown after you
  answer.
- **Where your answer and your course's settings differ, whichever asks for
  less holds.** No answer lowers what you have learnt or cleared.

To check on a real phone: the two screens on a small phone. Checked here on
an emulated phone only.

## 0.898 — 29 December 2026

**"Write it for another person" now shows what to do instead of explaining it.**

- **It is two rows of the verb's table**: one filled in, one with the box to
  type in, each beside its person in English and in the language. It is the
  same table as "Put each form beside its person", which comes one level
  earlier, so it needs no explanation.
- **The instruction is one line, "Write the missing form"**, with the verb
  ("to understand") over the rows. The small green "Now for: you (m)" is
  gone.
- **The exercise on endings** ("my book", "your book") looks the same, with
  "my" and "your (m)" beside the rows. Its instruction used to say "Now
  for:" twice.
- The box you type in is narrower than before, and its letters a little
  smaller. On a narrow phone the pronoun moves under the person, to leave
  the box more room.
- Where a person's pronoun is not on a card yet, its corner stays empty.
- What is asked, and how it is marked, are as before.

To check on a real phone: typing a long form in the narrower box. Checked
here on emulated phones only.

## 0.897 — 29 December 2026

**The answer box is no longer hidden behind the phone's keyboard.**

- **A question you type an answer to now fits itself to the room above the
  keyboard**, on Android and iPhone. The empty gaps close first, and the
  text and buttons get smaller only when that is not enough, so everything
  stays as large as your phone allows.
- **"Can't listen right now" keeps its line** above the buttons while there
  is room. On a very small phone it becomes a crossed-out speaker beside
  "I don't know".
- **On an iPhone the question no longer shrinks when there is room to
  spare**, and "Can't listen right now" stays on screen while you type.
- A very long sentence on a very small phone can still be too tall. The box
  is then scrolled into view, and you scroll up to read the start.

To check on a real phone: that the box and the buttons sit right when the
keyboard opens and closes, above all on an iPhone. Checked here on emulated
phones only.

## 0.896 — 29 December 2026

**Right answers are no longer struck through when you come back to the app.**

- **"Put each form beside its person" stays as you left it.** If you checked
  your answer, left the app and came back, the forms could be shown in the
  wrong places and crossed out in red, even when all of them were right.
  Only the screen was wrong: the answer was saved as you gave it.
- **The matching grids and "Write it for another person"** are held still in
  the same way, so nothing on them moves while you are away.

## 0.895 — 29 December 2026

**Larger text where a verb is laid out by person.**

- **"Put each form beside its person" is larger**: the words in the language
  by about 30%, the English by 20%, with taller places and forms to tap. All
  eight persons and the forms still fit on one screen on an ordinary phone.
  On a small phone, or with Hebrew's longer list, the last rows scroll into
  view by themselves. The size stays the same once the answer is checked.
- **"See how this verb changes" is larger too**: the English, the words and
  the transliteration, by about a quarter. With eight persons the last one
  is now below the edge of the screen, so scroll to see it.

## 0.894 — 28 December 2026

**Two changes from a learner's report about ليمون, "Lemons".**

- **"In general" is now said in the question** when a word like ليمون is
  heard or read and its English is to be written. It applies to cards set to
  Grapes, and only to their In general word. The word for just one is not
  named, because that would give its answer away.
- **How many is said before the gender.** Where a noun's words differ in
  both, the line under the answer reads "plural" or "singular", not
  "masculine" or "feminine". Questions change the same way. Where only the
  gender tells two words apart, it still says the gender.

## 0.893 — 28 December 2026

**"Can't listen right now" now covers the whole session, and every play
button in it.**

- **It lasts to the end of the session you tap it in**, and for at least
  fifteen minutes. Before, it ran out after fifteen minutes even in the
  middle of a session: play buttons came back under answers and recordings
  played by themselves again.
- **Conversations and texts lose their play buttons too**, beside each line
  and above a text with a song, while you read them and after you answer.
- **Questions about a line of a song are put aside** like the other
  listening questions, and have the "Can't listen right now" button.
- To listen again sooner, leave the session; recordings are back once the
  fifteen minutes are up.

## 0.892 — 28 December 2026

**"Six days" is now ست تيام, not ست أيام.**

- A few nouns, like days and months, have a special plural after three to
  ten. Teachers could write it on the card, but it was lost on its way to
  learners, who were taught the ordinary plural instead. Counting questions
  now use it.
- **For teachers:** nothing to do. Cards that already have the special
  plural start working as they are.
- As before, a noun is only counted this way once the learner knows its
  ordinary plural.
- Each learner's app fetches its courses again once, the first time it opens
  after this update. Progress is not affected.

## 0.891 — 28 December 2026

**Seven fixes from learners' reports.**

- **"Do you like cheese?" says who it is said to.** A quiet line under the
  question reads "Said to several people", "Said to a woman" or "Said to a
  man". The app reads it from the sentence's verb, when that verb is on one
  of your cards, or from its pronoun. Where neither settles it, nothing is
  shown. **For teachers:** a sentence with "you" in its English has a new
  "Said to" choice, for when the app can't tell or gets it wrong.
- **A card like grapes always says which word it wants**: "in general" or
  "just one" under the English, whatever the English says. "One" now reads
  "just one" in questions.
- **Writing one of that card's words for another gets a clear reply**:
  "Nearly. That is the word in general. This asks for just one." It comes at once, in place of "one
  letter out, try it again".
- **"Who could it be?" no longer shows what the verb means in the
  question.** The meaning comes with the answer, whole: "They like".
- **Each form of a verb can have more than one accepted meaning.** For
  teachers: a + beside each person's English, so "You like" can also accept
  "You love". Inside a sentence with a blank, the first one is used.
- **A pronoun you add to a question is accepted**, as it already was in a
  statement: إنتو بتحبوا الخبز for "Do you all like bread?". The wrong
  pronoun is still wrong.
- **Missing words shown in red keep their spaces**: لو سمحت, not لوسمحت.

## 0.890 — 28 December 2026

**Copied problem reports now ask for every fix to be put to you.**

For admins: the instructions at the top of the copied reports ask for a
proposal page where you decide on each fix, one by one. That includes small
fixes and those with only one sensible way to do them. Before, those could
be listed as already settled.

Nothing changes for learners or teachers.

## 0.889 — 28 December 2026

**After "Can't listen right now", answers no longer show their recordings.**

- **The play button under an answer is gone** for the fifteen minutes that
  "Can't listen right now" lasts, and nothing plays by itself. The same goes
  for the recordings in a verb's table, beside the lines of a conversation
  put in order, and a text's song once its missing words are filled in.
- **"Read the forms" leaves out a form that only has a recording** to check
  it by. It is shown, and not asked, until you can listen again.
- Everything comes back once the fifteen minutes are up.

## 0.888 — 28 December 2026

**A word like grapes and the word for one grape now go on a single card.**

For teachers:

- **A noun's card asks what it works like: A book, Grapes or Water.** It is
  at the top of Forms, in place of the Uncountable tick. A line under it
  says what the choice means.
- **Grapes gives you four boxes**: In general (عنب), One (عنبة), Two and
  Several. Leave any of them empty. In general and One each have their own
  gender, and Two and Several follow One.
- **The In general word is the card's main word**, in lists and at the top
  of the card.
- **To change a card you already have**, open it, choose Grapes, and type
  the missing word. If the general word is sitting in the One box, press
  "Move to In general" under it.
- **Water is the old Uncountable.** Cards already ticked need nothing done.
- Grapes is offered in Arabic, for things and animals. Hebrew has A book
  and Water.

For learners:

- **Questions say which one they want**: "in general", "one", "two" or
  "several", under pictures too.
- **You keep what you have learnt.** Progress stays with its word when a
  teacher rearranges a card. A word added to a card starts new.
- Counting questions use One, Two and Several, never the general word.

Good to know: two separate cards for عنب and عنبة are not joined by
themselves. A card with nothing under In general is an ordinary noun, and
opens on A book next time. Going back to A book or Water removes, when you
save, the words that have no box there; the card says so first.

## 0.887 — 27 December 2026

**Say who is speaking on a recording you already made.**

For teachers:

- **Each recording has a pencil.** Press it, type who is speaking or tap a
  name already used on that word, then Done. Empty the box to take the name
  off. Save the card as usual.
- **It works on verb tables and pronouns too**, which never asked who was
  speaking before. Numbers and times still have no names.
- **Fixed: names went missing.** Opening a card and saving it again dropped
  the names on its main word. They now stay.

For learners: a named recording says "Recorded by" and the name, now on
conversation lines too.

Names already lost to that fault cannot be brought back; add them again
with the pencil.

## 0.886 — 27 December 2026

**A saved session has a Progress screen, with charts of how far its cards
have come.**

For learners:

- **Open it from the session's panel**: the three dots beside it in Focused
  training, or a hold on its tile on Home, then Progress.
- **A sentence says how far you have come**, such as "8 weeks ago you knew
  none of these. Now you know 19."
- **Columns show where the cards stood**, as Learning, Almost there and
  Learnt, by days, weeks or months. Tap one for its numbers. Flags mark the
  first card learnt, a quarter, half and all of them.
- **A line under them shows the overall percentage**, the same one as on
  the session's ring. It says where cards were added, since that can make
  it dip.
- **The word you missed most before learning it** is named at the foot, once
  there is one you missed at least three times.

A card counts wherever you practised it, not only in that session.

**The history starts with this release.** The app did not keep where cards
stood before, so a session begins with one column and fills in from there.
Resetting your scheduling starts it again.

## 0.885 — 27 December 2026

**In a session with a time limit, missed questions come back before the
time runs out.**

For learners:

- **The last part of the time is for what you missed.** When the time left
  is only about enough for your missed questions, at your own speed, they
  come next instead of new ones. Before, they waited behind every other
  question, so anyone slower than about ten seconds a question never saw
  them again.
- **Any still left when the time is up can be tried straight away.** The
  end of the session has a button, "Try the 2 you missed", which asks just
  those with no clock. Keep going and Done are under it, and the button is
  only there when something is left.

Sessions with a number of questions have not changed: they already bring
back everything you miss.

The trade-off: about two fewer new questions in a five-minute session.

## 0.884 — 27 December 2026

**A shorter instruction for writing a number in Eastern Arabic numerals.**

When a question shows a number in words and asks for its figures, it now
says "Write the number in Eastern Arabic numerals (١٢٣)". It said "Read the
number, then write it in Eastern Arabic numerals (١٢٣)".

## 0.882 — 27 December 2026

**Learners can choose their practice days and get one quiet reminder.**

For learners:

- **Settings, "Practice days"**: pick the days, a time, and what practice
  follows ("morning coffee"). On those days, one silent notification says
  "After morning coffee: time for a little practice."
- **Off unless you set it.** None comes on a day you've already practised,
  and nothing is said about a day missed. There are no streaks.
- It shows on one device, the one it was last saved on, and follows you to
  another time zone. Signing out stops it.
- **On an iPhone or iPad it works only once the app is on the home screen**,
  and the screen says how to do that.

## 0.881 — 27 December 2026

**Finished texts can be read again, and a one-minute round for speed.**

For learners:

- **"Read again" on Home** lists the texts and conversations you've
  finished. No questions: the whole of it, its recordings from start to
  end, and a tap for how it sounds and what it means. The row is there only
  once something is finished. Songs stay under "Your songs".
- **"Quick round" in Focused training**: hear a word you've learnt, tap what
  it means, as many as you can in a minute. The score is against your own
  best. It moves no reviews. It needs eight learnt words with recordings.

## 0.880 — 27 December 2026

**Some words are said out loud.**

For learners:

- **A session now has a word or two to say.** You see the meaning, say the
  word, then hear the recording and judge: "Did yours sound like this?" Not
  yet, or Yes. "Not yet" brings it back once before the end.
- It is practice only. No review date moves and no word gets closer to
  Learnt, whatever you answer. No microphone is used.
- **"Can't speak now"** skips it, and there is nothing to say for the next
  two hours. To stop it for good: Settings, When you practise, "Say words
  out loud", Off.
- Only words whose meaning you already know, and that have a recording.

They come on top of the session's length: about one for every ten
questions, three at most.

## 0.879 — 27 December 2026

**Looking at the harakat is free while a word is being learnt, and a verb's
table shows what changes.**

For learners:

- **Putting the harakat back costs nothing until the word is Cleared.** It
  used to turn a right answer into a near miss from the start, which made
  guessing safer than looking. A line now says "Harakat shown · free while
  you're learning this word". Once the word is Cleared, a look counts as a
  near miss, as before. The same goes for sentences.
- **"See how this verb changes" colours the letters that change** from one
  person to the next, so the pattern stands out. It works in every
  language and teachers have nothing to write. An irregular verb whose
  forms share too little is shown plain.

The trade-off: a learner can now climb a word's levels with the harakat on.
Reading without them is still needed after that.

To check by hand: that the coloured letters stay joined to the rest of the
word on an iPhone.

## 0.878 — 27 December 2026

**Words are heard far more often.**

For learners:

- **The recording plays by itself once an answer is checked**, with a
  button under the answer to hear it again. It used to be inside Learn
  more. Practising somewhere quiet? Settings, When you practise, "Hear the
  word after you answer", Off. "Can't listen right now" stops it too.
- **Every third review of a Learnt word is by ear**: hear it, write what it
  means. It takes the place of a writing question, so a session is no
  longer than before. Learnt is still earned by writing. Words without a
  recording stay as they were.
- **When several people recorded a word, they take turns**, and the slow
  recording is by the same person.

For teachers: every recording on a card is now heard by students. If an old
one was meant to be replaced, delete it.

In a simulated 90 days, half of the Cleared words had gone 55 days or more
without a listening question. That is now 24.

To check by hand: that the recording plays by itself after Check on an
iPhone, in the installed app.

## 0.877 — 27 December 2026

**Holding a saved session on Home opens its whole menu.**

- Hold a session pinned to Home and you get the same menu as its three dots
  in Focused training: **Start, Edit, Unpin from Home and Delete**. It had
  only Unpin. Delete still asks first, and Edit comes back to Home.
- **Lifting your finger no longer presses the menu.** The menu could open
  under the finger, and letting go then pressed whichever button was there.
  The same goes for everything else in the app that is held.

To check by hand, on a phone: hold a pinned session low on the screen until
the menu opens, let go, and see that the menu stays open.

## 0.874 — 27 December 2026

**Modules can be sorted by quality score.**

For teachers, in Material's Modules: the Sort panel has a fourth choice,
**Quality score**, highest or lowest first. It goes by the score shown on
each module. Modules with no score yet are always at the end, so "Lowest
first" starts with the modules that need the most work.

## 0.873 — 27 December 2026

**Three problems learners reported: a pronoun left out, a female dog, and
two lines that contradicted each other.**

For learners:

- **A sentence is right with or without its pronoun**, where the language
  allows it. "We should drink coffee" takes لازم نشرب قهوة as well as احنا
  لازم نشرب قهوة, and the other wording is shown under your answer. It
  works the other way too: a pronoun you add is right if it is the right
  one. Only when writing from the English, not from a recording.
- In Arabic this needs a verb that says who it is, so هو stays in "He is a
  teacher". In Hebrew it is only for *I*, *we* and *you* in the past and
  the future, with a verb that is on one of your cards. Vietnamese always
  keeps its pronouns.
- **A picture says "female" or "male" whenever the card has both**, even
  if the teacher left the other form's gender or number empty.
- **"More than one answer for this" is gone where "feminine" is already
  shown.** If you write another card's word for the same meaning, you are
  still asked again and nothing is marked.

For the admin: the text copied with learners' reports now asks for a
proposal page rather than a short list.

The trade-off: learners practise writing pronouns a little less, and now
and then get one extra try where two words fit.

To check by hand: the dog card, for a gender on كلبة itself. Without one
the app cannot say "female".

## 0.872 — 27 December 2026

**A verb's present, past and command can be practised in sentences, from
the first questions on.**

For teachers:

- On a verb's card, each tense has "Add an example". Write one sentence for
  any one person, such as هي بتكتب رسالة, "She writes a letter". The app
  writes it out for every other person and shows you a few of them. Up to
  three for each tense, all optional.
- The pronoun is always in the sentence. Leave it out and the app puts it
  in, from your Pronouns screen, so the pronouns have to be written there.
  A command has none, since nobody says "you write!": its English says who
  it is said to, as in "You (f): write a letter!".
- A sentence may have one blank beside the verb, for a thing or a place,
  filled from a group or kind of word you choose.
- The "must" tense keeps its examples as they were. They are still needed
  there.

For learners:

- Such a tense is also asked in its sentences: what one means, which form is
  missing, and writing it. Before, a verb met a sentence only once its whole
  tense was learnt.
- Once you know another tense of the verb, one of the wrong answers for the
  missing form is the same person in that tense.
- A blank only ever shows words you already know. Until you know one, that
  sentence isn't asked.
- A tense you had finished stays finished. A tense without sentences is
  practised as before.

The trade-off: a tense you are part of the way through gets its new, easier
questions first when a teacher adds sentences to it.

To check by hand: on a phone, add a sentence to a verb you are still
teaching, publish it, and practise the verb as a student.

## 0.871 — 27 December 2026

**"See how this verb changes" is shown once, and comes back only when the
tense isn't sticking.**

For learners:

- After you tap "I get it", the table for that tense no longer keeps
  returning while you learn it. Before, most of the tables shown were ones
  you had already passed, often in the same session as "Put each form
  beside its person".
- If you make two mistakes in a row on that tense, the table comes back in
  your next session, before anything else is asked about the tense.
- As before, nothing about a tense is asked until you have tapped "I get
  it" on its table once, and a session shows one table at most.

The trade-off: you can still meet the table for a new verb in the same
session as "Put each form beside its person" for a verb you know.

To check by hand: tap "I get it" on a verb's table, then practise a few
more sessions. The table should not return unless you get that tense wrong
twice in a row.

## 0.870 — 27 December 2026

**Tapping forms in "Put each form beside its person" makes the soft tap
sound of the matching exercises.** It sounds when you place a form, take one
back, or choose another place, and says nothing about whether it is right.
It follows your sound setting, and is silent on Off.

To check by hand: on a phone, place and take back a few forms with sound on.

## 0.869 — 27 December 2026

**Sentences with two blanks do more: every blank changes each time, and
Improve asks for them first.**

For learners:

- In a sentence with two or more blanks, all the blanks change from one
  time to the next. Before, only the first did, so "The bread is good" was
  followed by three more good things before anything was expensive. Every
  sentence is still met before one comes back. Progress stays as it is, and
  sentences with one blank, conversations and texts are unchanged.

For teachers:

- Improve asks the LLM for sentences with two blanks first, about 6
  sentences a card, then one blank, then a few ordinary sentences. It says
  that gender and number match by themselves, so each word is listed once.
- Improve can suggest the gender of a noun that has none. Like every change
  to a card you have, it waits for you to accept it.
- Under a sentence with two or more blanks, the Content tab says how many
  sentences it makes and that they share one progress. "How blanks work"
  opens the rest; it is on the Blanks tab too.

The trade-off: a learner partway through a card with two blanks may meet
one sentence a second time sooner than before, because the order is new.

To check by hand: a real LLM's answer to the new text.

## 0.868 — 27 December 2026

**The app's icon is the earlier one again, and the beta app's says BETA.**
The bigger, bolder drawing of 0.867 is gone; the thin loops with their
small dot are back, exactly as they were. On the beta app only, a yellow
band across the foot of the icon says BETA, so the two apps can be told
apart on a home screen. The main app never shows it.

An installed icon changes as described under 0.867: by itself on Android
with Chrome, perhaps after you accept it; on an iPad or iPhone, only by
removing the app and adding it again.

To check by hand: the band on a real Android phone and an iPad.

## 0.867 — 27 December 2026

**The installed app has a bigger, bolder icon.** On an Android phone the
four loops filled less than half of the icon, in thin lines, and looked
small and faint beside other apps. They now fill it, in thicker lines, on
the same dark green. The small dot in the middle is gone, as it already is
from the browser tab. The logo inside the app is unchanged.

- **On Android, with the app installed from Chrome**, the new icon arrives
  by itself, though it can take a while. Chrome may ask you to accept it,
  under "Review app update" in its menu.
- **On an iPad or iPhone**, an installed icon never changes by itself. To
  see the new one, let the app sync, remove it and add it again, then sign
  in.

To check by hand: the new icon on a real Android phone and an iPad.

## 0.866 — 27 December 2026

**"Put each form beside its person" fits the screen, and shows the pronouns
in the language too.**

- **The forms to place stay at the foot of the screen**, and the rows are
  lower. Eight persons and their forms fit on most phones without
  scrolling. With more persons, or on a small phone, the list moves by
  itself to the next empty place.
- **Each person is shown in both languages**: the English on the left, the
  pronoun on the right (هي), always with its harakat. The pronouns are the
  ones on the space's Pronouns screen; a person with none there shows the
  English alone.
- **After a mistake, the right form is in its place**, with what you put
  there crossed out beside it, so the correct tense can be read whole.
- **The place a form goes to next stands out**, with a strong green outline
  and a tint, in light and dark. On a phone, a form you haven't tapped no
  longer looks chosen after you tap the one before it.
- The line "Tap a word to see its harakat" is gone from this exercise,
  where a tap places a form. The question-mark button still shows them.
- **"Not all of them…" no longer runs off the edge of a phone**, here and
  on the matching grids and texts with missing words. It takes two lines.
- The trade-off: the rows are a little closer together to tap.

To check by hand, on a phone: a verb with eight persons, that the forms sit
just above the buttons and nothing jumps as you place them.

## 0.865 — 26 December 2026

**Improve keeps a small module small, and on its topic.**

For teachers:

- Improve now asks what the module is about. It starts with the module's
  title; write a line of your own where the title says little. The LLM is
  told that keeping to it matters more than the score.
- You choose how many new words it may bring in: none, up to 3, or up to 10.
  It starts at none each time. With none, a sentence that uses a word your
  students haven't learnt gets a suggested rewording instead.
- You choose how many cards it may add: 5, 10, 20 or no limit, starting at
  10. Use Improve again for the next ones.
- If the LLM sends more than that, the extra cards are listed apart at the
  end. "Accept the other…" leaves them alone, and so does the possible score.
- Improve can also suggest cards to take out of a module that has grown too
  broad. You accept each one yourself, and nothing is deleted: the card
  stays in your material.

Trade-off: a module with many words now takes a few rounds to reach a high
score.

To check by hand: with a real LLM, use Improve on a small module and see
that it stays on its topic; then on one that is too broad, and see what it
suggests taking out.

## 0.864 — 26 December 2026

**Pin as many saved sessions to Home as you like, and unpin them there.**

- The limit of two pinned sessions is gone. Each takes a row on Home, under
  Practice, newest first.
- **Hold a pinned session on Home** to open a panel with **Unpin from
  Home**. The session itself stays in Focused training. A short press still
  starts it.
- The trade-off: many pinned sessions make Home longer, and what is under
  them moves down.

To check by hand, on a phone: pin three or more, hold one on Home until the
panel opens, let go, and see that the session does not start. Then unpin it.

## 0.863 — 26 December 2026

**Improve's "Add and publish" publishes your own unpublished cards too.**

For teachers:

- A card you already had that is a draft or waiting for review is now
  published along with the new ones when you accept it and press "Add and
  publish". Before, it went into the unit but students still didn't see it.
  "Add for review" leaves its status as it is.

To check by hand: accept a draft of yours in Improve, press "Add and
publish", and see that the card is published.

## 0.862 — 26 December 2026

**Improve shows how high the score could still go.**

For teachers:

- On "Check the cards", a smaller line under the score says what it would be
  if you accepted every card still to check. It changes as you accept and
  reject, and goes once every card is checked.

To check by hand: on a phone, reject a card and see the smaller score drop.

## 0.861 — 25 December 2026

**Confirming a word works on lines picked from a sentence, and the space
switcher can be tapped in the installed app on an iPad.**

For teachers:

- Fixed: on a module's Quality tab, **Yes** beside a word found in a
  conversation or text did nothing when the line had been picked from a
  sentence card. The buttons greyed for a moment and the row stayed. It now
  confirms the word on that sentence, so it counts there and in every
  conversation that uses it. The same goes for "It does" on In context, and
  for adding a word that such a line was found to use.

For everyone:

- Fixed: with the app installed on an iPad, the top of each screen sat
  under the iPad's status bar, which took the taps meant for the space
  switcher and for Back. Screens now start below it.

To check by hand: on an iPad, open the installed app and tap the space
switcher, at the top of a page and after scrolling down it.

## 0.860 — 25 December 2026

**Improve: check the LLM's cards one by one, and accept, edit or reject each.**

For teachers:

- On "Check the cards", tap a card to open it in its place in the list: its
  text, pronunciation and meaning, a conversation's lines, or the old and
  new wording of a card of yours. Accept, Edit or Reject it there.
- Tap any word a card practises to see that word's card in a sheet from the
  bottom.
- Nothing is accepted for you any more. A card you haven't decided on is not
  added, and "Accept the other…" takes the rest at once, except changes to
  your own cards, which you accept one by one.
- Edit opens a short form with everything the LLM wrote. Saving it accepts
  the card. Recordings, pictures and the rest are added later, from the card.
- Rejecting a word that other proposed cards use lists them and asks:
  reject them too, keep them, or cancel.
- At the end, "Add for review" works as before, and "Add and publish" gives
  the new cards to the module's students straight away.
- If you leave partway, Improve offers to carry on where you stopped, on
  the same device.
- New sentences now arrive named by their meaning instead of "Untitled".

To check by hand: on a phone, bring in a real answer, edit one card, reject
a word, leave and come back, and publish.

## 0.858 — 25 December 2026

**Improve can be switched off for a space, and says "LLM", not "AI".**

For App admins:

- In Super admin, a space's page has an Improve switch under Features, beside
  Personal sets. It is on until you switch it off, for that space alone.
  While it is off, pressing and holding the Quality tab does nothing; the
  Quality tab itself, its score and its suggestions stay.

For teachers:

- Improve now says "LLM" wherever it said "AI".

To check by hand: switch Improve off for a space, reopen the app as one of
its teachers, and hold a unit's Quality tab.

## 0.857 — 25 December 2026

**Improve: have an LLM write the cards that would raise a unit's score.**

For teachers:

- Press and hold the "Quality" tab of a unit or deck to open Improve. On a
  computer, hold the mouse button down on it. A normal tap still opens the
  Quality tab, and nothing on the tab says the rest is there.
- Improve makes a text to give any LLM, to copy or to download as a file: the
  unit's cards, what would raise its score, your other cards in the same
  language, and instructions to use what you already have before writing
  anything new. There is room for a note of your own, remembered on this
  device. Nothing about your students is in it.
- Paste the LLM's answer back and every card it proposes is listed with a
  tick, along with the score now and the score they would give. Nothing is
  saved until you press the button at the foot.
- New cards come in as Ready for review, so students don't see them until
  you publish them. A card of yours that is already published and is added
  to the unit reaches its students straight away, and the screen says so.
- A sentence with a blank lists every sentence it makes, each with its own
  tick. Changes to cards you already have are listed apart and never ticked
  for you.
- The Quality tab now also shows on a unit with words only. It says "No
  score yet" and what to add to get one.

What it doesn't do: the LLM can't make recordings or pictures, which are the
last points of a score, nor new verbs, which need their whole table.

To check by hand: on a phone, hold the Quality tab and see Improve open
without the phone's own menu; then give the text to a real LLM and paste its
answer back.

## 0.856 — 21 December 2026

**"Add a feminine form" on Attached pronouns, and wrong vowels caught.**

For teachers:

- Attached pronouns in Arabic now has the same "Add a feminine form" ticks
  as Pronouns, under "your (pl)" and "their". It is one switch for the whole
  space: ticking it on either screen adds the feminine rows to both, and to
  verbs and words. Unticking hides them and loses nothing.
- Hebrew has no tick, as before: its feminine rows are always there.
- Fixed: switching a feminine form back on showed its row empty until the
  screen was reopened, even where it had been written. It now shows what
  was written.

For learners:

- Fixed: an attached pronoun typed on its own with the wrong vowel, ـِك for
  ـَك, was marked right. It is now marked as the right letters with the
  wrong vowel. Typing no vowel is still accepted.

To check by hand: on a phone, open Attached pronouns for Arabic, tick "Add
a feminine form" under "their", and see the new row there and on Pronouns.

## 0.855 — 21 December 2026

**A warning when pronouns have no sentences to be practised in.**

For teachers:

- A module that holds the Pronouns set but no sentence with a pronoun
  blank now says so above its cards: "No sentence in this module has a
  pronoun blank yet. Write one". Write one opens a new card in that module.
  Sentences with a pronoun blank are how learners meet pronouns in
  context: each time one is asked, the app puts in one of their pronouns
  and makes the verb agree.

**Trade-off.** A sentence with a pronoun blank in another module the
learner also has is not counted, so the warning can show for a module
whose learners do meet pronouns in sentences elsewhere.

To check by hand, on beta:

- Put the Pronouns set in a module with no such sentence: the warning
  shows, and Write one opens a new card. Add a sentence with a pronoun
  blank to the module: the warning goes.

## 0.854 — 21 December 2026

**"Attached pronouns", and Save at the top.**

For teachers:

- The Endings word set is now called **Attached pronouns**, everywhere:
  its tile and screen, its count ("3 of 8 attached pronouns written"),
  "Write its attached pronouns" on a word, the module warning, and the
  Cards list. A set already written simply shows under the new name.
- On Pronouns, the tick under "you (pl)" and "they" now reads **"Add a
  feminine form"**, with no line of explanation under it, and sits a clear
  gap below the Record button instead of touching it.
- Pronouns and Attached pronouns have **Save at the top right**, as the
  other word sets do: greyed out until something changes. The wide button
  at the foot is gone. The title wraps onto a second line so the language
  stays visible beside it.

For learners:

- The first look says "See how the attached pronoun changes the word".

**Trade-off.** Save no longer says how many rows it will save. The title
takes two lines on a phone.

To check by hand, on beta:

- Pronouns on a phone: the tick reads "Add a feminine form", a gap under
  Record, and Save at the top right, greyed until you type.
- Word sets lists Attached pronouns; its screen saves from the top right.

## 0.853 — 21 December 2026

**"Who is it?", heard.**

For learners:

- A pronoun with a recording is now also asked "Who is it?" by ear: the
  recording plays, and you pick who it is from four, the other three the
  pronouns most like it, as in the written version. It sits on the first
  level, beside the written one.

For teachers:

- A pronoun's list of exercises shows "Listen → who is it", waiting for a
  recording until the pronoun has one. No other card offers it.

**Trade-off.** One more question on every recorded pronoun, so a pronoun
takes a little longer to count as learnt, and the plural pronouns wait a
little longer behind the singular ones.

To check by hand, on beta:

- A learner with recorded pronouns gets "Listen: who is it?" with a play
  button and four choices; a noun with a recording never does.

## 0.852 — 21 December 2026

**Endings for Hebrew, "Who is it?" for pronouns, and pronouns singular
first.**

For teachers:

- Hebrew now has the **Endings** word set too. Its screen has two lists:
  the endings on a singular noun (ספרי, "my book") and the endings on a
  plural noun (ספריי, "my books"). Both always include "your (f pl)" and
  "their (f)", with no tick, as Hebrew verbs do. Pick five or more words
  to practise them on, one ending in ה (דודה → דודתי); a word's plural
  endings are written in its plural form's table.

For learners:

- Hebrew endings are met the way Arabic's are: first a look at the
  pattern on a chosen word, then "Whose is it?" and "Change the owner",
  singular first. The endings on plural nouns open once the endings on
  singular nouns are all learnt.
- A pronoun is now asked **"Who is it?"**: read أنتِ or את and pick who it
  is, from the pronouns most like it (إنتِ beside إنتَ and إنتو). Never
  beside one spelt the same.
- Pronouns come singular first: we, you (pl) and they wait until every
  singular pronoun is learnt, and so do sentences that use them. A plural
  pronoun already started on stays.

**Trade-off.** "Who is it?" is read, not heard, for now: the app has no
"listen and pick the meaning" question yet (added in 0.853). Plural pronouns wait for every
singular pronoun in a learner's material, so a module with all of them
takes longer before "we" and "they" appear. The plural-noun endings open
only once the whole singular-noun list is learnt, which is a long wait in a
big set.

To check by hand, on beta:

- Hebrew → Word sets → Endings: two lists, ten rows each, no tick.
- A Hebrew word picked for Endings: its plural's table has boxes for the
  endings.
- A learner with the Pronouns set: "Who is it?" on a pronoun, and no
  "we" or "they" until the singular ones are learnt.

## 0.851 — 21 December 2026

**One "I", a women-only plural, and the endings as a word set.**

For teachers:

- The Pronouns screen for Arabic and Hebrew has one "I" (and in Hebrew one
  "we"), since the word is the same for a man and a woman. An "I (f)"
  pronoun written before now is folded into "I": its recordings become
  extra recordings of "I", and the old card goes the next time you open
  Pronouns and save. A verb still has its two "I" forms.
- Sentences no longer show "(m)", "(f)" or "(pl)" inside the English. A
  quiet line under the sentence says it instead: "Said by a woman",
  "Said to several people", "About women".
- On the Arabic Pronouns screen, a tick under "you (pl)" and under "they",
  "Also a form for women only", adds إنتن and هن for the whole space:
  every verb, word and adjective gets an empty box for it. A word whose
  box is left empty is simply not used about women only. Unticking hides
  the boxes; nothing written is lost.
- A new word set for Arabic, **Endings**: write ـي, ـك, ـها and the rest
  once, then pick words to practise them on ("Practised on these words",
  five suggested, one ending in ة). A word without its endings written
  shows "Write its endings". When a module takes the set, the chosen words
  come with it. A module with fewer than two words ready says so, with
  "Write more".

For learners:

- An "I" sentence is asked as a man and as a woman in turn, where the
  answer changes (أنا تعبان / أنا تعبانة), with a line saying which.
- With the Endings set: first "See the pattern" and "Read the forms" on a
  chosen word, then the endings themselves, then "Whose is it?" and
  "Change the owner", from word to word. The singular endings come first;
  the plural ones open once the singular ones are learnt. Endings on other
  nouns wait until the set has introduced them.

**Trade-off.** Sentences no longer show "(f)" inside the English; the line
under them carries it. A learner in two spaces that differ on the
women-only plural gets the columns switched on in either, for both. An
"I (f)" card only fully leaves a teacher's storage once they open Pronouns
and save, though students stop receiving it at once. Hebrew has no endings
set yet. "Learnt" on an ending's own card in Progress still means the card
alone; the two-words rule is what opens the plural endings.

To check by hand, on beta:

- Arabic Pronouns: one "I", the two ticks, and a row appearing and going
  with the tick.
- A sentence with "I" in it shows "Said by a woman" on some turns.
- Word sets → Endings: write an ending, add a word, see "1 of 5".
- As a learner with the set in a module: the first endings question is
  "See the pattern".
- Hebrew: one "I" and one "we", nothing else changed.

## 0.850 — 11 December 2026

**A song is one thing in its module.**

For teachers:

- Pasting a song no longer makes a card of every word in it. Once the
  song's recording is added, its words start left out; tap + beside the
  few worth practising on their own. A text without a song is unchanged:
  its new words are all in, as before.
- In a module's cards, a song is one row, saying how many lines and words
  are in it ("6 lines · 18 words"). Tap it to see them; "All cards" goes
  back. While a search or a filter is on, every card is listed as before.
- A word already in the module that is sung in the song is now listed
  inside the song's row.
- Word cards already made from a song are not removed by the app. To take
  them out, select them on the module's Cards tab and choose "Remove from
  this module"; they stay in the space.

## 0.849 — 10 December 2026

**Listening to a song, line by line.**

For learners:

- A song's lines now come with listening questions. Each plays the line
  (with a second before it, so it isn't cut off), and offers Again and
  Slower. They climb from easiest to hardest: choose what the line means,
  then choose which line you heard, then put its words in order, then
  write it.
- A line's listening questions start once its meaning has been learnt, so
  the song is understood before it is heard closely. Learners already
  past a song's lines get them on those lines too.
- Lines that aren't timed in the song get no listening questions.

For teachers:

- Each of the four kinds has its own switch under the course's
  exercises (Custom), all on to begin with.
- In a course set to No translation, the "what does it mean" kind is left
  out and the climb starts at "which line did you hear".
- The song editor says when some lines aren't timed, since those lines get
  no listening questions.
- Pasting a text into a deck used only by No translation courses no longer
  waits for meanings: they are optional there, and the text publishes
  without them.

## 0.848 — 10 December 2026

**Share a module with one student, by a private link.**

For teachers:

- A deck's or unit's three dots have "Share with a student". It lists the
  students on your courses that have it, each with a Share button that
  sends your phone's share sheet a short message and that student's own
  link. Students you have shared with are ticked until you leave.
- Someone who runs a space, or is in more than one space, has no link and
  says why under their name.
- A unit not yet published in your courses says to publish it first.
- Space admins and the super admin can use it too. Nothing new about
  progress is shown: what the student practices is kept on their account
  as always.

For learners:

- A link from your teacher signs you in and opens that module's page. On
  a phone signed in as someone else, it asks before switching.
- A deck's page now has "Practice this module", from the link and from
  Progress alike.
- A unit your teacher sent can be practiced even if you have not reached
  it yet. It stays locked on your path.

To check by hand, on beta:

- Share to a real student from a real phone through a real messaging app,
  and see the message arrive as one paragraph with the link on its own
  line.
- Open the link on a phone that has never signed in.
- Open it on a phone signed in as someone else, and see it ask before
  switching.

## 0.847 — 10 December 2026

**Timing a song on a screen of its own, and fewer words from a song.**

For teachers:

- "Time the lines" now opens a screen of its own. The player stays at the
  top, Undo and Done stay at the foot, and the line to tap next is kept in
  the middle of the screen as the song plays. The Publish bar is no longer
  underneath, so a tap meant for a line can't publish a text half timed.
  The cross at the top leaves without keeping the timing.
- Each time you tapped is shown under its line, to a tenth of a second.
  Tap one to move it half a second earlier or later (the song plays from
  just before it, to hear the change) or to remove it. Undo steps back
  through all of it.
- "Watch as a student" plays the song with the lines lighting up as a
  student will see them, before you press Done.
- When you paste a song's text, a word with a letter glued to its front —
  بشرب, وبروح, عالجبل — is offered as its plain word where the text also
  has that word on its own, so the two become one card. "Keep it as
  written" is beside it, as for the article. Where the text doesn't have
  the plain word, nothing is guessed.
- A chorus written once and marked ×3 now keeps that count when the text
  is saved.

For learners:

- A chorus shows "×3" beside its line, so the words still match what is
  sung.

Trade-offs:

- A glued word is only merged when the same text has the plain word. A
  song where it appears only glued still gets a card for the glued form;
  the teacher can fix its spelling by hand.

To check by hand, on beta:

- Time a song on a real phone from start to finish: the next line should
  stay in reach of a thumb, and nothing should cover the lines.
- Paste a text with a glued word and the same word on its own, and check
  the offer.

## 0.846 — 10 December 2026

**Songs you can go back to, taught in the order they are sung.**

For learners:

- Home has a "Your songs" row once a song has been heard. A tap opens the
  song to listen to, with each line's meaning under it.
- A song's lines and their words come in the order they are sung: the
  words of the next line wait until the line before has been started.
  Before, all the song's words came at once, in no order.
- The first time a song's missing words are asked, the song plays above
  the text: "Listen and put the missing words back", with a third of the
  words to place from tiles. Later rounds are from memory, as before.

Trade-offs:

- A line with a hard word can hold the next line back for a day or two.

To check by hand, on beta:

- As a new student, after the first session, look for "Your songs" on
  Home and open the song.

## 0.845 — 10 December 2026

**A song is heard first, and listened to.**

For learners:

- A text with a song now comes first: the first time a word or a line
  from it is met, the song is played before it, on a screen that says
  "Listen to the song". Before, it waited until a whole line could be
  read, which with a session a day was more than a week.
- It comes back each time new words from the song are met, until its
  lines are being learnt.
- On that screen the player carries the song's own name (the text's
  name, as the teacher wrote it), play is larger, and the button says
  "Carry on". Words are not dotted there, since none is known yet.
- Where a song is timed, each line's meaning sits under the line, and
  the player has Back, Again and Next, one line at a time, in place of
  ten seconds back and forward. A tap on a line plays it, paused or
  not, wherever a tap had nothing else to open; on the last reading a
  paused tap still opens the line's help.
- A student looking at a text's card under Cards no longer sees which
  words are hidden in the missing-words exercise, nor when each line is
  sung.
- The song is called by the text's name everywhere a student sees it,
  so a text saved in parts says which part it is.

Not in this release:

- A chorus shown once is not yet marked "×3" for the learner: the count
  is not kept on a saved text. It comes with the teacher's side (0.847).

To check by hand, on beta:

- As a new student of a course with a timed song, start a session: the
  song comes first. Play it, try Back, Again and Next, and tap a line
  while it is paused.
- Read the song's screen with the song playing on a real phone: the lit
  line and its meaning should stay in view as it moves down.

## 0.844 — 8 December 2026

**The words can follow the music.**

For teachers:

- After adding a song you can press "Time the lines", play it and tap
  each line as it begins. A chorus can be tapped each time it comes round,
  and "Undo last tap" takes back a tap that came too early or too late. It
  is optional; a song you do not time plays as before.
- Fixing a line's words keeps its timing. Replacing or removing the song
  clears it.

For learners:

- Where a song is timed, the text is shown a line to a row, the line
  being sung is lit, and tapping a line while the song plays jumps to it.
- A tap while the song is paused does what it always did: shows how the
  line sounds and what it means.

To check by hand, on beta:

- Time a whole real song with one thumb on a phone, publish, and watch it
  as a student.
- Tap a line while the song is paused: it should open the line's help as
  before, not move the song.

## 0.843 — 8 December 2026

**A text can carry its song.**

For teachers:

- When you paste a text on Add cards, or open a text's card, you can add
  the song's own file: an MP3 or M4A of up to 8 MB. You can listen to it,
  replace it or remove it. Adding one needs a connection.
- Like everything else on a card, students get it only when you publish.
- A long text saved as several texts plays the same song on each.
- Backups, restores and exported cards include songs.

For learners:

- A text with a song has a player above it when you read the whole text:
  play, pause, drag to any point, and jump back or forward 10 seconds.
- The player is not there while you are being tested; on the
  missing-words exercise it appears once you have checked your answer.
- The song is fetched the first time you press play and then stays on
  your phone, so it plays offline. "Download all" in settings fetches songs
  too.

To check by hand, on beta:

- On a real phone, add a real song of 5 MB or more to a text and publish
  it. It should take under a minute on Wi-Fi and say plainly if it fails.
- As a student on an iPhone and on an Android phone: press play (the first
  time may need a second tap once the song has arrived), drag the bar, use
  −10 and +10, then switch the phone to flight mode and play it again.
- Try a file that is too big and one that is not music; each should be
  refused in a sentence.

## 0.842 — 8 December 2026

**A verb's English says who.**

For learners:

- Asked to write a verb form in English and shown the answer, it now
  reads with its person: "They like", where it read "Like" with "they" in
  green under it. The green line stays only for what the English does not
  already say, such as "masculine" under "You like", or a tense.
- Where one Arabic spelling is two people (بتحب is "she likes" and "you
  like"), both are shown, one under the other, since either is marked
  right.
- Asked the other way round, writing the Arabic for a verb form, the
  English question already read "They like" (since 0.829). The green line
  under it no longer repeats the person it names.
- Nothing changes in what is marked right: "they like" and "like" were
  both accepted already.

To check by hand, on beta:

- Miss a "Write in English" question on a verb form, and one on a form
  spelt like another person's, and read the answer underneath. Not
  reached here on an emulated phone: a fresh account is not dealt that
  question on a verb, so this one needs a real session.

## 0.841 — 8 December 2026

**The whole text, with words missing.**

For teachers:

- On the check screen of a pasted text, and on a text's card in the
  editor, the words of each line can be tapped to hide them. Tap none and
  nothing changes: the exercise is not asked of that text.
- Changing a line's words clears the words hidden in it, since they may
  no longer be there.
- Two new switches on a course's Exercises tab: the whole text with the
  missing words chosen from tiles, and the same typed.

For learners:

- Once a text's sentences are known, the whole text comes back with some
  of those words missing. They are put back from tiles: a third of them
  the first time, two thirds the next, then all of them. Later, all of
  them are typed, one after another.
- After the answer, the whole text is shown with every word in its place;
  a word put back wrong is marked, with what was given struck through
  beside it.

To check by hand, on beta:

- On a phone, type the missing words of an Arabic text: the box stays in
  view above the keyboard. Checked here on an emulated phone only.
- Hide words in a text, then edit one of its lines on the text's card: the
  words hidden in that line are cleared, the others stay.

## 0.840 — 8 December 2026

**Paste a song or a text and get its cards.**

For teachers:

- Add cards has a second tab, A text. Give the text a name, paste it (a
  song, a story, a dialogue written as prose) and press Check.
- The app cuts it into lines, one sentence or one line of the song each,
  and lists the words in it that you do not have a card for yet, the most
  repeated first, each without its article and showing the form found in
  the text.
- On the check screen you write what each line and each new word means,
  and can join two lines, split one, remove one, strike out a word you do
  not want a card for, or keep a word as it is written. A word that looks
  like a card you already have is pointed out.
- Publish makes, in the module you opened Add cards from: a card for each
  new word, a sentence card for each line, and the text itself, whose
  lines are those sentence cards. Nothing is visible to students until
  you press Publish, and what you have written is kept on this device if
  you go back or close the page.
- A text longer than 12 lines is saved as several texts ("… (1 of 2)", "… (2 of 2)"),
  split evenly. A line repeated in a song (a chorus) is kept once, with
  how many times it comes.

For learners:

- A new text is first shown whole, with what it means, before its first
  sentence is asked.

To check by hand, on beta:

- Paste a text from a real phone, with its own keyboard and paste menu:
  the emulated phone used here did not cover that.
- Paste a long song (15 lines or more): it becomes two texts, and the
  chorus is there once.
- As a student, open a new text: the whole text comes first, with its
  meaning, then its sentences.

## 0.839 — 8 December 2026

**A word is the same word with or without its article.**

For teachers:

- Typing a new word with the article in front (الكتاب, הספר) offers to
  save it without, on Add cards and on a new card. Cards hold the plain
  word; the app still knows it with the article in a sentence. "Keep" saves
  it as typed, for a name such as Jerusalem that keeps its article. Nothing
  is changed unless you press one of the two.
- A word you already have is pointed out ("This looks like a card you
  already have") even when one of the two has the article, on a new card,
  on Add cards, and when importing a file. It never stops you saving.
- Your existing cards are not changed.

For learners:

- On a word card, typing the word with the article when the card has it
  without (or the other way round) is marked right, with one line saying
  how the card has it. Sentences, phrases and scenes are marked as before.

To check by hand, on beta:

- On Add cards, type الكتاب as a word: the offer to save it as كتاب
  appears under the box, and both buttons do what they say.
- As a learner, answer a word card كتاب by typing الكتاب: it is right, and
  the line under the verdict shows كتاب.
- Type الكتاب in a sentence's answer where the sentence has كتاب: still
  marked as before.
## 0.838 — 8 December 2026

**Reports and feedback can carry screenshots, and every report now says
much more about where it came from.**

For learners:

- Flag a problem and Share feedback have an "Add a screenshot" button. It
  opens your phone's photos: take the screenshot first with your phone's
  own buttons, then add it. Up to three on one report, each with a cross
  to take it off again.
- A report sent with no connection keeps its screenshots and sends them
  with it when the connection returns.
- Fixed: a problem reported with no connection used to reach whoever reads
  reports two or three times over once the connection came back. It now
  arrives once.

For whoever reads reports (space admins and the App admin):

- A report's screenshots show as small pictures on it; tap one to see it
  full size. Dismissing a report deletes its screenshots too.
- Copying reports now copies their screenshots at the same time, as one
  picture with each screenshot numbered, and the text says which numbers
  belong to which report. The picture holds up to 12; any more are left
  in the app, and the text says so. Where a browser won't copy a picture
  along with the text, the text alone is copied and the app says so.
- Each copied report now also says, in plain lines: the phone, the time
  and time zone on it, the last screens the person went through, any
  errors the app hit behind the scenes in the quarter of an hour before,
  when their work last reached the server and what was waiting to send,
  the settings in force, and for a card report how that card had gone for
  them (its level, how many times asked, the last few answers). These are
  in the copied text only; the report tiles look as they did.

To check by hand: on a phone, adding a screenshot from the photos, and
pasting a copied report into the chat — whether both the text and the
picture arrive from one paste.

## 0.837 — 8 December 2026

**The end of a session now says what you just achieved, not only where
your cards have got to.**

For learners:

- The line under your score now starts with the good news, for example
  "6 moved forward, 1 learnt.", then a short version of what it used to
  say ("2 to try again soon."). It is never more than two lines. The
  separate "What moved" heading is gone. When no card moved, the line
  under the score is the same as before.
- A card that moved up a level says what you just did and what comes
  next: "key — got the meaning ✓ · next: spotting it". Before, it said
  only the level it had reached ("up to telling it apart from other
  words"), which reads like a to-do rather than a win.
- A learnt card says "learnt. It will only come back now and then.", and
  a card that has passed every level says "every level passed. A few
  reviews and it is learnt." instead of the bare word "cleared".
- Every card in the list has its little level bar beside it, as on its
  own Progress, with the steps it gained in this session lit in gold.

Trade-off: "spotted it every time" is the wording chosen, though one
wrong answer on a level is forgiven, so it can be generous by one.

To check by hand: on a phone, that the line under the score stays within
two lines and that the bars line up with the card names.
## 0.836 — 8 December 2026

**A number is only practised with a noun the learner has actually
learnt.**

For learners:

- Some numbers are practised as a small phrase with a noun, such as
  "three fish". The app is meant to pick only nouns you have already
  learnt, in the shape that number needs, but a noun you had never been
  given at all counted as learnt. So you could be asked to count fish
  without ever having met the word. Now only nouns you have and have
  learnt are used, both for these phrases and for the "count these
  things" questions. If you have not learnt any noun yet, those questions
  wait until you have. Telling the time is not affected. (Reported by a
  learner: "I never learnt fish".)

## 0.835 — 8 December 2026

**"Which word is missing?" keeps the English where it was once answered.**

For learners:

- Once answered, the sentence's English stays under the sentence at the
  top, where it was while you chose. Before, it disappeared from there and
  turned up again under "Correct!", so the line jumped from top to bottom.
  Nothing is written under the verdict now but what it says about your
  answer, so a right answer gets the big "Correct!" the other questions
  get.
- The same for "Fill the gap", where you type the word, and for a word
  missing from a sentence of a text or conversation. Where the English was
  not up while answering (behind the hint, or choosing a word from a
  text), it appears under the sentence once answered.
- In a course that keeps the English behind a tap, "Show the meaning" is
  now under the sentence rather than under the verdict.

Left as it is, as decided: the person or form under the sentence
("feminine", "you · feminine"), shown when the card's other form is among
the choices.

To check by hand, on beta: answer a "Which word is missing?" question in a
phrase and in a text. The English should stay under the sentence, and
nothing should appear under "Correct!" but Learn more.

## 0.834 — 8 December 2026

**A letter left out of an answer is now shown as that letter, faintly, in
its place.**

For learners:

- When an answer is nearly right but a letter is missing, the screen used
  to draw a solid rose block where the letter belonged. It looked like a
  stuck cursor, hid the join in the word, and did not say which letter was
  missing. Now the missing letter itself appears there, in faint rose and
  underlined, so the word reads as it should have been written and you can
  see at once what you left out. Several letters missing together show
  together. The vowel marks are left off, since only the letter was missed.
  (Reported by a learner on تاكل written as تكل.)

## 0.833 — 8 December 2026

**Cards move up a level sooner, are asked what they are learning rather
than what they already know, and a finished module says so.**

For learners:

- A card now moves up a level after four right answers on that level, on
  any of its exercises, as long as each way of asking has been answered
  right at least once. A level with only one way of asking needs two. One
  wrong answer is forgiven; two in a row start the count again. Before,
  every single exercise had to be right twice in a row, which kept a card
  on the same level for many sessions.
- Once a card moves up, it is no longer asked the levels it has passed.
  Both of its questions in a session go to the level it is working on. So a
  word whose meaning you know is no longer shown on its own to ask what it
  means; you meet it among the choices and in the matching grids instead.
- When everything in what you are about to practise is cleared or learnt
  and nothing is due, the app says "All caught up", tells you when the
  next review is, and offers the next unit (or all your cards) where that
  would count, or to practise anyway. Practising early doesn't move any
  card on.
- Progress you already have is kept: a level you had finished stays
  finished.
- A card you mark "Practise this first" is always the first question of
  your next session. With cards working the same level it could be moved
  further in to keep two questions of the same kind apart.
- A card's Progress note now gives the new rule for moving up a level.

To check by hand: on a phone, the "All caught up" message and its
buttons, and that a card on level 2 or above no longer gets level 1
questions.

## 0.832 — 7 December 2026

**The end-of-session list names each card by one answer, not all of them.**

For learners:

- Under "What moved" at the end of a practice session, a card that accepts
  several answers ("We should drink coffee", "We must drink coffee", …) is
  now named by the first of them only. Before, every accepted answer was
  run together into one long line.

## 0.831 — 6 December 2026

**Putting the app away mid-practice no longer skips the answer you were
reading, and that answer reaches your account straight away.**

For learners:

- Answer a question, put the app away (or switch to another app), come
  back: the answer and its verdict are still on screen, as you left them,
  and Continue takes you on. Before, you came back to the next question,
  so the right answer you were reading was gone and it looked as if the
  answer had not been kept. It always was kept on the phone, and still is,
  the moment the app goes away.
- On that screen, Flag a problem offers "The card's data is incorrect" and
  "Something else" only: the answer is already saved, so "My answer
  should have been accepted" and "This was too easy" can no longer change
  it. (They could not before either: the answer was saved as it stood.)
- The answer is also sent to your account as the app goes away, so your
  other devices and your teacher see it at once. The app has always sent
  your progress at that moment, but a split second before recording the
  answer on screen, so that one answer waited for the next send: a few
  minutes into practising, the end of the session, or the next launch.

## 0.830 — 6 December 2026

**Several right answers with a phrase among them are shown one under the
other.**

For students:

- When a question accepts several answers and any of them is more than one
  word, they are no longer run together on one line with dots between
  them. The first is shown as before, and the others under it, one to a
  line, a little smaller and lighter. All of them are right; the first is
  simply the one written first.
- The same in Arabic: several Arabic phrases accepted for one English
  sentence are set one under the other.
- It applies wherever such a list is shown on the practice screen: the
  answer after checking, and the question itself where it shows several.
  Every answer is shown, however many there are.
- Lists of single words stay as they were: "Book · Volume".

## 0.829 — 6 December 2026

**A verb's form says who it is about, wherever its meaning is shown on its
own.**

For students:

- "Choose the meaning" used to offer بتقدري as "Can", beside "Have to",
  "Likes" and "Like", which left out who each one meant. Each form of a
  verb now carries its person: "You (f) can", "You (m) have to",
  "He likes", "I like".
- Where English has one word for several people, a short bracket tells
  them apart: "You (f)", "You (m)", "You (pl)", and "They (f)" in
  languages that have it. "I", "we", "he" and "she" stay as they are.
- The same in every exercise that puts a verb form's meaning on the
  screen: "Choose the word", the matching grid and their answer screens.
  The extra "you (feminine)" line under the answer is gone, since the
  answer now says it.

For teachers:

- Nothing to retype. The person comes from the column the form sits in,
  and a meaning already written as "you can" gets its bracket added
  rather than a second "you". The card itself is not changed.

Still to check by hand: "Write in English" is marked as before, so typing
"can" or "you can" is accepted or not exactly as it was.

## 0.828 — 6 December 2026

**Every untaught word in a module is now listed, with what to do about it.**

For teachers, on a module's Quality tab:

- The suggestion about words a module can't rely on now lists **words**,
  not sentences. Each word shows once, with the sentences that use it under
  it. Before, a sentence whose word you already had a card for elsewhere
  showed nothing under it at all, because adding that card would lower the
  score for a moment.
- Each word has three steps: **Make a card** (or **Add your card**, where
  you have one), **Write a sentence using this word** and **Write another
  sentence using this word**, with a line saying why: learners practise a
  word on its own first, then meet it in three sentences. A card made or
  added here is linked to the sentences it was found in. The word stays,
  its steps ticked off, until both new sentences are written.
- The score can dip a little after the first step, and rises again as the
  sentences are written.
- What counts as taught is said for each kind of module: a unit says
  "words not taught yet" (it counts itself and the units before it, as it
  already did); a deck in a course says "words the course doesn't teach";
  a deck in no course now counts only its own cards and says "words the
  deck doesn't teach". Such a deck's score may drop, since it now finds
  words it used to miss.

## 0.827 — 6 December 2026

**Reading a verb's forms: a gentler sound when some were misread, and the
verdict always comes into view.**

For students:

- In "Read each form, then check how it is said", a table where some forms,
  or all of them, were marked Misread now plays a soft, level two-note sound
  instead of the falling "wrong" one. Marking yourself honestly is not a
  wrong answer; the forms misread simply come back. Every form read right
  still plays the happy sound.
- After Check, in every exercise, the screen glides down just far enough
  to show the verdict and what is under it, so on a long table or a long
  answer it is no longer hidden below the bottom of the screen, behind
  Continue. If everything is already on screen, nothing moves; if what is
  under the verdict is longer than the screen, the verdict stops at the
  top.
- Under the verdict of an exercise that asks a whole verb table (See, Read
  or Fill in the forms), the name of one form, such as "you (masculine)",
  no longer appears. It named only the form the exercise is filed under.

To check on a real phone: that the glide lands well once the keyboard has
gone away, on an iPhone and on an Android.

## 0.826 — 6 December 2026

**A verb turned into English is right with its subject written.**

- A verb whose English in its table was typed without the person — "likes"
  rather than "she likes" — now also accepts the answer with the person in
  front and the verb agreeing: بتحب is right as "she likes" and as "you
  like", since it is both. Before, only "likes" counted, and a learner
  reported being marked wrong for each of the two. The wrong person —
  "he likes", "I like" — is still wrong, and so is "you likes".
- "He" for "she", and any other person swapped for another in an English
  answer, is no longer let through as a one-letter slip. It is a different
  person, and is marked wrong.

## 0.825 — 6 December 2026

**"Which word is missing?" shows one meaning of the phrase, not all of
them.**

For learners:

- Above the gap, the phrase's English is now just the first meaning the
  teacher wrote. Before, every English the teacher accepts for the phrase
  was listed, dots between them ("Could I have a glass of water, please? ·
  Can I have … · May I have …"), which read as three sentences over a gap
  that has one. The same goes for "Fill the gap", where you type the word.
- Once answered, the phrase's English given with the answer is unchanged.

## 0.824 — 6 December 2026

**"I get it" sits where Continue does, and shows it was tapped.**

For students:

- "I get it" and "I don't get it" are now pinned to the foot of the
  screen, in the same bar, size and place as Continue, with "I get it"
  on the right as the way on. The same for "Yes, all of it" and "Not all
  of it" after reading a conversation.
- Tapped, the chosen button fills green and takes a tick, and the other
  one fades, for a moment before the next question comes up.
- After reading a conversation, "I don't know" is gone from beside them:
  "Not all of it" says the same thing.

## 0.823 — 6 December 2026

**Words a module doesn't teach weigh much more in the quality score, and a
word from another module can be looked up in a sentence.**

For teachers, the module quality score:

- "No word the course doesn't teach" is now worth 25 points of 100 (it was
  10), and it costs from the first sentence: one sentence with such a word
  loses 10 points, however many sentences the module has, and the other 15
  go in proportion as more sentences hold one, all 25 only when every
  sentence does. Before, one such sentence among ten cost 1 point. Mending
  any one of them always raises the score. A reader needs to know
  about 95 to 98 words in 100 to follow a text; in a short sentence one
  unknown word is already far below that. The other parts shrink to make
  room, and keep their shares of each other.
- Under that suggestion, a card you already have now says "Add it, then
  write 2 more sentences with it", and its button is **Add and write**: the
  card goes into the module, linked to the sentence, and a new sentence
  with it opens to be written. Adding the word raises the score at once;
  the rest it still wants is asked under "Use … words in more sentences".
- Most scores move. A module with no such words goes up a little; one with
  even a single sentence holding one goes down, by up to 25 points.

For students:

- A sentence now waits only for the words of its own module. A word in it
  that another module teaches, and that you haven't learnt, no longer holds
  it back. It is underlined with dots, and tapping it shows what its card
  says: the word, how it is said, its English, its description and its
  picture, whichever it has.
- Looking it up before answering counts as taking a hint: a right answer
  is a near miss and the question comes back sooner, and the answer
  screen says so. Looking it up after answering costs nothing.
- A word no card anywhere teaches is not underlined; the teacher's score
  counts it instead. Names are not underlined either.
- A different form of a learnt word is treated as before.
- The trade-off: a sentence can now come before a word another module
  teaches is learnt, where since 0.820 it waited for it. Your own cards,
  which are in no module, still hold a sentence back as before.

To check by hand, on beta: as a teacher, open a module's Quality tab with a
sentence holding a word the module doesn't teach. The score should have
dropped, and "Add and write" should add the card and open a new sentence.
As a student in a course with two modules, practise a sentence of one that
uses a word only the other teaches: the word should be underlined, a tap
should show its card, and a right answer after the tap should say it
counts as a near miss.

## 0.822 — 5 December 2026

**"I get it" is one tap.**

For students:

- Under a verb's table, tapping "I get it" or "I don't get it" moves
  straight on to the next question. There is no Check button to press
  after it, no "Correct!", and no Continue.
- "I don't get it" still says, for a moment over the next question, that
  the table will come back later in the session — and it does.
- The same for a conversation read through: "Yes, all of it" and "Not all
  of it" are one tap each.
- The trade-off: a mis-tap can't be taken back. Tapping "I get it" by
  mistake only means the questions about that tense start a little
  sooner.

## 0.821 — 5 December 2026

**"See how this verb changes" writes the verb in small letters.**

- The English beside each row read "I Like", "He Likes", with a capital
  on the verb. It now reads "I like", "He likes", as English is written.
  Abbreviations keep their capitals.

## 0.820 — 5 December 2026

**Sentences wait until you know their words, and the quality score
follows the research more closely.**

For students:

- A sentence, a phrase or a conversation is met only once every word in
  it that has a card has been learnt. Before, a sentence could come
  before its words, so a well-scored module still showed words nobody
  had taught yet. Texts already waited, but only for 8 words in 10; they
  now wait for all of them too.
- The example sentences shown while learning a word only use words
  already learnt, apart from the word itself.
- A card you mark "Practise this first" still comes in your next
  session, whatever is in it.
- The trade-off: a module's sentences start a few days later than
  before, once their words are in.

For teachers, the module quality score:

- A word now needs 3 sentences for full marks (it was 2).
- "No word the course doesn't teach" is its own part, worth 10 points.
  Words in sentences are worth 45 (was 55), well-made sentences 5 (was 10).
- Units earn 5 points when their sentences bring back words from earlier
  units: half of the sentences doing so is full marks. Decks are not
  asked.
- Pictures are asked only of nouns, and a noun's pictures screen has a
  new "No picture fits this word" tick. A picture on any other word
  still counts.
- A verb's own example sentences are now checked for untaught words,
  and a word whose only card is never practised no longer counts as
  taught.
- Most existing scores will drop a little, mostly from needing a third
  sentence.

To check by hand, on beta: as a student, start a new module with a few
words and a sentence using them; the sentence should come only after
its words are learnt. As a teacher, open a unit's Quality tab: the
suggestions can now include "Bring back words from earlier units", and
a noun's pictures screen shows "No picture fits this word" until it has
a picture.

## 0.819 — 5 December 2026

**A module's warnings each say what they are, and a tap shows the cards.**

- At the top of a module, "3 don't reach students yet: 1 draft, 2 waiting
  for review" is now one line per reason, said of the cards: "1 draft
  card", "2 cards waiting for review", "1 card needs its number words
  written".
- Tapping a line opens the cards it counts: the drafts, or the cards
  waiting for review, in the module's card list (from the Courses or
  Quality tab too). The number words line opens the number words to
  write, as tapping that tile does.
- The card filter's Status gains "Draft" and "Ready for review", which is
  what those taps set, so the filter can be cleared or changed as usual.
- The course screen's sentence is unchanged.

To check by hand, on beta: open a module with a draft and a card ready for
review. Each should have its own line under the module's name; tapping
each should leave only those cards in the list.
## 0.818 — 5 December 2026

**The Quality tab names the form it found, not only the card's word.**

- Under "Use … words in more sentences", the sentences you already have
  used to be headed "You already have 2 that use it", even when they hold
  another form on the card and not its word. The heading now names the
  form: **"You already have 2 that use إنتَ:"**. Where the sentences hold
  different forms, each row says which.
- "Confirm … words found in a sentence" asked **"Practises بحب?"** about
  sentences that hold إنتَ, a second form on the بحب card. It now names the
  form it found: **"Practises إنتَ?"**. For a plural it reads "Practises
  كتب?".

Both of your screenshots came from one card: بحب has إنتَ written as one
of its forms. Correct or remove that form and both suggestions go away.

To check by hand, on beta: open "Words + a verb", its Quality tab, and
both suggestions: each should name إنتَ, not بحب.

## 0.817 — 5 December 2026

**A card that wouldn't raise the score is no longer shown.**

- Under "… words the course doesn't teach", a card of yours whose "Add to
  module" would not raise the score used to stay listed, with "Adding it
  now would not raise the score" instead of the button. It is now left
  out, and so is its word in the line at the top of the suggestion, so
  the list shows only what helps. With no word left to name, that line
  says to reword the sentence, or to write more sentences with the
  module's words first.

To check by hand, on beta: open a module's Quality tab and "… words the
course doesn't teach". Every card listed should have "Add to module", and
the words named at the top should each have a row below.

## 0.816 — 5 December 2026

**Following a Quality suggestion raises the score, never lowers it.**

- **"Add to module"**, under a sentence that uses a word the course
  doesn't teach, now also links that sentence to the card you add, since
  you have just said that is the word in it. Before, the card arrived as a
  word of the module that no sentence practised yet, and the score fell
  (25 → 26 or 27 → 24 on the test courses). Now it rises (25 → 31,
  27 → 29). Other sentences that use the word still come up under
  "Confirm", for you to say Yes or No.
- **Every Add on the Quality tab is checked first**: it is offered only
  if it would raise the score. A card whose Add would not is still named,
  and opens, with "Adding it now would not raise the score" instead of the
  button. That happens when a module's words already have more sentences
  than a newcomer would, so one more word with one sentence pulls the
  average down. The buttons show no numbers.
- **No more empty rows.** A card with no word written at all is shown by
  its meaning, with "No word written" under it, or as "A card with no word
  written". Your screenshots of empty rows did not come through; if you
  still see one, please send it again.

To check by hand, on beta: in a module whose Quality tab says "… use
words the course doesn't teach", open it and tap "Add to module" under a
sentence. The score should go up, and the message say "linked to this
sentence".

## 0.815 — 4 December 2026

**A verb with its "he" form left blank is named on the Quality tab.**

- "Confirm … words found in a sentence" read **"Practises ?"** with no
  word, and the verb's rows in other suggestions had no word above "In no
  sentence yet" or "No recording yet". That happened for a verb saved
  with its first form (the past "he") empty. It now goes by the first
  form that is written, "Practises تحكي?", as the rest of the app already
  names such a card.

To check by hand, on beta: open the module from the screenshot ("Words +
a verb"), its Quality tab, and "Confirm 6 words": each row should name
the verb.

## 0.814 — 4 December 2026

**Confirm the words the app spotted, right on the Quality tab.**

- **"Confirm N words found in a sentence"** now opens to one row per
  sentence and word: the sentence, "Practises كتاب?" under it, and **Yes**
  or **No**. It used to send you to the In context tab.
- **Yes** links the word to the sentence exactly as the In context tab
  does (on the line itself, for a conversation). The row goes and the
  score rises.
- **No** hides the row until you leave the module. It is not remembered:
  come back and the app will ask again.
- Tapping the sentence opens its card.

To check by hand, on beta: in a module where a sentence uses one of its
words without being linked to it, open Quality, open "Confirm … words",
press Yes on one and see the row go and the score rise; press No on
another and see it go; leave the module and come back to see it asked
again.

## 0.813 — 4 December 2026

**The Quality tab offers what you already have, and starts the card you
need.**

- **A word the course doesn't teach, which you have a card for.** Under
  the sentence, the word now shows your card with its meaning, "You
  already have this card", and **Add to module**. It does not say which
  module the card is in now. Adding it puts it in this module and changes
  nothing else on it: changes waiting on a published card stay waiting.
- **A word with no card anywhere** shows "No card yet" and **Make a
  card**, which opens a new card in this module with the word already
  written in.
- **A word that needs sentences** has **Write a sentence** beside it. It
  opens a new sentence card in this module, already linked to that word
  (the link shows ticked, and you can untick it). Nothing is typed for
  you.
- **Sentences you already wrote elsewhere.** Under such a word, "You
  already have 2 that use it:" lists up to three of your own sentence
  cards outside this module that hold one of its forms, those with a form
  it still lacks first, each with **Add**. "Show N more" lists the rest.
  Add puts the sentence in this module and links it to that word, so it
  counts at once.
- After any of these the tab updates by itself.
- **Cost:** on a very large collection the Quality tab takes a moment
  longer to open (about a tenth to a fifth of a second for 2,000 cards on
  the test machine).

To check by hand, on beta: in a module whose sentence uses a word you
have a card for in another module, open Quality, open the suggestion
about words the course doesn't teach, and press Add to module; the row
should go. Press Make a card under a word with none and see the word
written in. Press Write a sentence beside a word and see a new sentence
card with that word ticked under "Words with their own card". Where a
sentence of yours elsewhere holds the word, press its Add and see the
word's line change.

## 0.812 — 4 December 2026

**A module's Quality tab now says exactly what each card is missing.**

- **Cards as rows, not bubbles.** Open a suggestion and its cards are
  listed one under another, each a full-width row you tap to open the
  card. Back brings you to the same place on the Quality tab.
- **Each row says what that card lacks.** A word that needs sentences
  says "In 1 sentence, needs 2" or "In no sentence yet, needs 2", and
  names any of its forms never used in a sentence ("form كتب never
  used"). A long sentence says "15 words · aim for 12 or fewer". A
  repeated word shows both of its cards together, each with its meaning,
  so you can see which two to merge. Others say "No recording yet", "No
  picture yet" and so on.
- **The three suggestions worth most, then the rest.** Under them, "5
  more ways to improve" opens all the others, most points first; "Show
  fewer" folds them away again. It starts folded every time.
- **Words the course doesn't teach are said once.** The grey box of
  sentences under the suggestions is gone. Instead the suggestion about
  those sentences is always shown, even when other suggestions are worth
  more, and opened it lists every sentence with the words that have no
  card. Its title now reads "… use words the course doesn't teach".
- **Unchanged:** the score itself, for every module, and what the top
  three suggestions are.

To check by hand, on beta: open a module with a few words and sentences,
then its Quality tab. Open "Use … words in more sentences" and see each
word on its own row saying how many sentences it is in and needs; tap one
and come back. Tap "… more ways to improve" and see the rest. In a module
with a sentence using a word no card teaches, see that suggestion even if
it is fourth, and the word named under the sentence. Try it on a phone
with an Arabic module: a long sentence should be cut at its end, not its
beginning.

## 0.811 — 3 December 2026

**A wrong answer is marked only where you wrote it; the right answer
underneath is shown clean.**

- **Writing in the language's own script, answered wrong.** The letters
  that went wrong are still marked in your answer, but the right answer
  underneath no longer carries any marks, so it reads as the word should
  be written.
- **A letter left out** used to be marked only on the right answer, since
  there was nothing of yours to point at. It now shows as a small marked
  gap in your own answer, where the letter belongs.
- **Unchanged:** a right answer still shows nothing underneath, and an
  answer counted as right but not exact (one letter out in English, or
  Arabic without its vowel marks) still shows the correct spelling.

To check by hand, on beta: on a "Write in Arabic" question, write the
answer with one letter changed and one left out, and see both marked in
your answer, the gap where the missing letter goes, and the answer
underneath unmarked.

## 0.810 — 2 December 2026

**The question about another card now shows which card it means, and a
new card that copies one you have says so.**

- **Fixing a word that has another meaning on another card.** The
  question used to say only "This word is also on “Shams”". It now reads
  "Also update the card that carries the same word with a different
  meaning?" and shows the other card itself: its picture, its word, its
  English (or, with none, its transliteration or "Recording only"), its
  modules and whether it is published. Under it, what would change on it:
  the old and new spelling, and the recordings or transliteration where
  those changed.
- **A tick on each card**, all ticked to start. Untick any to leave it as
  it is, then Save. Nothing ticked saves this card only.
- **It is asked only about another meaning.** A card with the same word
  and the same meaning is a copy, not another meaning, and is no longer
  asked about when you save.
- **New: "This looks like a card you already have".** While you write a
  new card, once the word and its English match a card you have (vowel
  marks and capitals aside, and any one of its accepted meanings is
  enough), a note under the word shows that card. "Open it" shows the card
  to read; Back returns to the new card as you left it. The cross puts the
  note away for that card. It never stops you saving a second copy.

To check by hand, on beta: give two cards the same Arabic with different
English, edit one's spelling and save, and see the question show the other
card with its tick. Then start a new card with the same Arabic and English
as one you have, and see the note under the word; open it, come back, and
dismiss it.

## 0.809 — 2 December 2026

**A card has one name again: the other is its "Card ID".**

- On a word's In sentences tab, "A name for this exact card" is now
  called **Card ID**, so it no longer looks like the "Card name" on the
  Basic tab asked a second time. Its line of help says what it is for:
  "Type {{red}} in a sentence to use this card and no other", with the
  card's own ID in it once it has one.
- The same wording is used when a card is read, and in its list of facts.
- Nothing about how it works changes: it is still optional, and every
  sentence that already uses an ID keeps working.

To check by hand, on beta: open a word, go to In sentences, and see
"Card ID" with Add; add one, and see the help line show it in braces.

## 0.808 — 2 December 2026

**Word sets are added to a module from their own "Add word sets".**

- A module's green + now offers **Add word sets** beside New card and Add
  existing cards. It opens a short panel of the language's word sets (the
  ranges of numbers, telling the time, pronouns); tap one to add it, tap
  it again to take it out. Each is saved as you tap it, the same way a
  module's courses are chosen, and the panel stays open for the next one.
- **Add existing cards now starts straight at your cards.** The word sets
  used to be listed above them, so the cards began a screen or more down,
  and further with every new set.
- An empty module offers Add word sets too, among its dotted rows.
- What it gives up: word sets no longer wait for a Done, so there is no
  cancelling several of them at once. One added by mistake is tapped
  again.

To check by hand, on beta: open a module, tap the green +, choose Add
word sets, add a range of numbers and see it appear among the module's
cards behind the panel; then open Add existing cards and see it begin
with Your cards.

## 0.807 — 2 December 2026

**Clearer links on an Arabic or Hebrew word written without its vowel marks.**

- The line under such a word used to say "No harakat yet. Add them · Not
  needed". "Not needed" read as if the reminder was unwanted, when it
  means the word has no marks.
- It now says "No harakat yet. Add harakat · This word doesn't have
  harakat", and on a Hebrew card "No niqqud yet. Add niqqud · This word
  doesn't have niqqud". The same wording is used while the card is being
  edited. What each link does is unchanged.

To check by hand, on beta: open an Arabic card whose word has no harakat,
and a Hebrew one with no niqqud, and read the line under the word.

## 0.806 — 2 December 2026

**In "Read the forms", only the forms you misread are asked again.**

- When you mark any form Misread, the app says "The ones you misread will
  come back", and the table comes back later in the session. Until now
  it asked you to read every form again, including the ones you had read
  right. Now it asks only the ones you misread.
- The rest of the table is still there to read the pattern from. Their
  pronunciation is already showing, each says "Read right last time", and
  there's nothing to tap on them.
- On later days nothing changes: when a misread form is due again, the
  whole table is asked, as before.

To check by hand, on beta: in "Read the forms", mark two forms Misread,
carry on, and when the table comes back see that only those two are
hidden and the others say "Read right last time".

## 0.805 — 2 December 2026

**Three things a learner reported on the answer screen.**

- "Read the forms", and the other drills that show a whole tense, no
  longer have Learn more under them. The box was about one form of the
  tense, while the question was about all of them, and the table already
  says what there is to say. It was already left out under the tense seen
  on its own, for the same reason.
- "Who could this be?" no longer names one person under the praise. On a
  word like ساكن, where I, he and you (m) are all right, it said "you (m)"
  alone, which read as if that were the only right answer. The chips
  already mark every right one.
- Asked to write an English phrase that another of your cards also means,
  the note under the question no longer names the other card's answer
  when it shares a word with this one. Asked "My birthday" for عيد ميلادي,
  it said "not يوم ميلادي", which shows half the answer. It now says only
  "More than one answer for this". Where the two answers share nothing
  (صح and يمين for "right"), the other one is still named. The note now
  says "answer" rather than "word" everywhere.
- Typing the other card's answer still isn't marked: the question is
  asked again, as before.

Left as it is, as decided: "Which word is missing?" in a phrase keeps
showing what the phrase means from the start (since 0.586).

To check by hand, on beta: answer "Read the forms" on a verb and see no
Learn more; answer "Who could this be?" on ساكن and see no person under
the praise; practise "My birthday" and see the note without يوم ميلادي.

## 0.804 — 2 December 2026

**Saved sessions pinned to Home are rows, the same as on Focused
training.**

- They were two small grey tiles under Practice, with names cut short and
  nothing to show they could be pressed. Each is now a full-width row:
  the ring of how much is learnt (or how many are due), the whole name,
  and a play mark at the end.
- On Home the line under the name says only the kind of session and its
  length, such as "Regular · 20 questions". Focused training still shows
  how many cards it holds.
- A Catch up with nothing due is no longer greyed out. Its ring shows a
  green tick, on Home it says "all caught up", and it is as bright as the
  rest, on both screens. Pressing it still says nothing is due.
- Unchanged: no heading over them, and pressing one on Home starts it;
  changing one is still done on Focused training.
- The trade-off: two pinned sessions take a little more height on Home
  than the tiles did.

To check by hand, on beta: on a phone, pin a session with a long name and
a Catch up to Home, and see that both rows fit and the name is not cut.

## 0.803 — 2 December 2026

**A word's forms with a pronoun ending are named "my", "his"… and set
apart from the plain forms.**

- On a noun card being read, the form أخوي (my brother) was labelled "me",
  as if it meant "me". It is now labelled "my", and the others "your (m)",
  "your (f)", "his", "her", "our", "your (pl)" and "their".
- These rows now sit indented on a green line with an arrow, under the
  form they are built on, so they no longer look like one more plain form
  between the singular and the plural.
- Prepositions keep "me", "you", "him", since there the ending does mean
  the person (معي, with me). The editor keeps its names as they are.

To check by hand, on beta: on a phone, open a noun card that has "my …"
filled in, and see the row read "↳ my" on a green line under its form.

## 0.802 — 2 December 2026

**A word typed right without its vowel marks shows them in the box you
typed in.**

- Until now the app accepted the answer, wrote the word out again with its
  marks under the verdict, and added "The harakat are above — worth a
  look." Now the box you typed in changes to the word with its marks once
  checked, the same way choosing a word shows the marks on the right
  option. There is no second copy and no line about it.
- The same for every language with marks: tone marks, niqqud and the rest.
- Where a card accepts more than one spelling, the box shows the one your
  letters match.

To check by hand, on beta: on a real phone, type an Arabic word without
its harakat, check it, and see that the box shows it with them and nothing
is repeated underneath.

## 0.801 — 2 December 2026

**One of the drawings on the fact card on Home is gone.**

- Some learners said the drawing of two round loops side by side, each
  with a dot in the middle, looked like breasts. It has been taken out,
  so the card now turns through nineteen drawings instead of twenty.
- Nothing else about the card changes: the facts carry on as before.

## 0.800 — 2 December 2026

**Saved sessions on Focused training are one row each, with a small
progress ring.**

- **Each saved session is a full-width row**, outlined like the buttons
  above it: a ring showing how much of it is learnt, then its name, then
  what it is ("Regular · 20 questions · 34 cards"), then the dots for
  Start, Edit, Pin to Home and Delete.
- **Long names are no longer cut off**; they wrap onto a second line.
- **A Catch up shows how many cards are due** in place of the ring.
- The heading stays as it was, and the pinned sessions on Home keep their
  tiles.

The trade-off: with many sessions kept, the list is a little taller than
the tiles two abreast were.

To check by hand, on beta: on a real phone, Focused training with a few
saved sessions, one of them with a long name, and the dots panel still
opening from each row.

## 0.799 — 2 December 2026

**After "No connection", the app now says when the connection is back.**

- **"You're back online!"** appears in the usual green message at the
  foot of the screen, and goes after four seconds, once whatever was
  waiting for the connection has gone through.
- **Whether it came back by itself or Retry was pressed**, and even if the
  "No connection" bar was closed with its cross in the meantime.
- Never after "Sync failed", which is not about the connection. And
  closing the screen that could not load is not taken for the connection
  coming back: the message waits until something actually gets through.

To check by hand, on beta: on a real phone, turn on aeroplane mode, do
something that needs the connection so "No connection" shows, then turn
it off: the bar should go and "You're back online!" take its place.

## 0.798 — 1 December 2026

**The welcome screen no longer has a line under the name.**

- "Your language journey starts here. After a quick setup, you can learn
  anywhere, with or without internet." is gone. The screen shows the name,
  then Set up and I already have a sign-in key.

To check by hand, on beta: on a real phone, that the buttons sit neatly
under the name without the line.

## 0.797 — 1 December 2026

**Reading a scene, a line opens in two taps: first how it sounds, then
what it means.**

- **The first tap on a line shows its pronunciation** (and in Arabic
  puts its harakat back), the second adds its English, and a third
  closes it. A line with no pronunciation written goes straight to its
  English. The line under the heading now reads "Tap a line once for how
  it sounds, again for what it means".
- **The same everywhere a scene opens with a tap**: the first read of a
  conversation, a text's sentence met before its first question, and
  "Read the whole conversation", which loses its pronunciation button.
- **A line's recording is a small play button beside its bubble,**
  towards the middle of the page, instead of a wide button inside it.
  Playing it never opens the line. This holds wherever a conversation is
  shown.

The trade-off: someone who wants a line's English straight away taps
twice.

To check by hand, on beta: on a real phone, tap a line of a new
conversation three times; play a line that has a recording.
## 0.796 — 1 December 2026

**The button in a course's or module's panel reads "Try as a student".**

- It said "Practise", which could read as the teacher's own practice. It
  still starts the same few questions, as a student gets them, with
  nothing recorded. Home's card keeps "Practise as a student".

To check by hand, on beta: on a real phone, that the button still sits
beside the language and counts on a course and on a module, rather than
dropping to a row of its own.

## 0.795 — 1 December 2026

**A course's tabs start the same way, under a tidier top.**

- **No tab of a course repeats its name as a heading any more**, as
  Material's lists and a module's tabs never have. Each tab starts just
  under the strip, and the empty gap above Modules is gone.
- **Modules and Exercises open with one short line**: "The groups of cards
  students in this course learn." and "What students in this course are
  asked." People has no line; Invite your class is the first thing on it.
- **The note that older phones ask every exercise until they update is
  gone** from Exercises.
- **Above the tabs, the course's language and its counts sit in one dotted
  panel with a green Practise button at its right**, where a line of facts
  and a grey button that looked like a filter took two rows. "Course ·" is
  dropped from the line, since the screen says so. A module's screen gets
  the same panel, with what it is, its language and who made it.
- The same panel and the Modules line show on a course in Admin.

The trade-off: the button now reads "Practise" rather than "Practise as a
student"; it is still announced in full to screen readers.

To check by hand, on beta: on a real phone, open a course and go through
its three tabs, then open a module; and look at both in dark mode.

## 0.794 — 1 December 2026

**Reading a scene, the English waits for a tap on the line.**

- **The first read-through of a conversation** shows the lines alone,
  with "Tap a line to see what it means" under the heading. Tapping a
  line shows that line's English; tapping it again hides it. This holds
  in every course, including those with translation.
- **In Arabic, the same tap puts the line's harakat back**, so tapping
  a word opens its whole line: one tap, one rule. The "Tap a word to
  see its harakat" tip is no longer shown on these screens.
- **A text's sentence, met before its first question,** is shown alone
  too; one tap on it shows its English and how it sounds together.
- **"Read the whole conversation" works the same way.** Its "Show the
  meaning" button is gone; a tap on a line shows that line's English,
  and the pronunciation keeps its button. Opening a line, harakat
  included, does not make "Yes, all of it" a near miss.
- Courses set to "No translation" still show no English, and no line
  about tapping where there is nothing to show.

The trade-off: a learner who only wanted one word's harakat gets the
line's English with it, and a first read-through now takes a tap per line
for someone who wants all the English.

To check by hand, on beta: on a real phone, start a session on a new
conversation, tap lines in the read-through, then tap a word; and meet a
new text's first sentence.

## 0.793 — 1 December 2026

**First steps fit better under their welcome, and come back to Home.**

- **"Get your class going · 2 of 4" is small capitals again**, the app's
  label style, so it sits under "Welcome, Maya" instead of competing
  with it. Hide stays at its right.
- **"Invite your class" opens over Home.** Before, it opened the course
  and then the invite screen on top, so the phone's back went to the
  course. Now back, or the screen's own Back, returns straight to Home.
- **"My courses" is now "Your courses"**, on Home in both Teaching and
  Learning, so Home speaks to you throughout, as the steps do.
- **The practice's strip says "Exit"** where it said "Stop".

To check by hand, on beta: on a real phone, tap Invite your class in the
steps and use the phone's back gesture; it should land on Home. Start
Practise as a student and leave with Exit.

## 0.792 — 1 December 2026

**While First steps are on Home, To do is not.** One list of what to do
at a time: To do comes back once the steps are hidden or done. Home's
count in the bar counts nothing while the steps show.

**And "Get your class going · 2 of 4" is now a heading**, the same size
as To do and My courses, with Hide at its right.

The trade-off: anything To do would have said, such as a missing
recording or cards waiting for review, isn't shown or counted until the
steps are hidden or done.

To check by hand, on beta: on a real phone, a new teacher's Home shows
the steps and no To do; after Hide, To do is back with its count.

## 0.791 — 1 December 2026

**First steps on Home now read the same from start to finish, and say
plainly what each step does.**

- **The steps are** "Join a course", "Create your first cards",
  "Practise as a student" (with "A trial run, as if you were one of your
  students." under it) and "Invite your class". The words no longer
  change: step 1 used to name the course, and step 2 could turn into
  "Look at what's in your course".
- **The action word is underlined, like a link,** on every step still to
  do, and tapping anywhere on that row does it. The arrows at the right
  are gone.
- **A done step is struck through,** in grey, and is no longer tapped.
  Step 1 is done from the start. Step 3 stays greyed out until cards
  have been created.
- **"Try it as a student" is now "Practise as a student"** everywhere: the
  button on every deck and course, and the strip across the top of the
  practice, which reads "Practising as a student · nothing is recorded".

The trade-off: a done step can't be tapped to go back to it, for example
to create more cards; the deck and course screens are the way there.

To check by hand, on beta: the list on a real phone, that the underlined
words read as links and a tap anywhere on an open row works; a done
step struck through and doing nothing.

## 0.790 — 30 November 2026

**First steps on Home now wait for a real class before stepping aside.**
Until now any student on any of the teacher's courses kept the list from
showing, including the teacher themselves on their own student list, or
a single test account an admin made. Now the list stays away only once a
course has three or more students, not counting any of the course's
teachers.

The trade-off: a teacher whose class is one or two people sees the list
on a new phone until they hide it.

To check by hand, on beta: a teacher whose course's student list holds
its teachers and one test student sees the list; at three students it
no longer shows on a new device.

## 0.789 — 30 November 2026

**A new teacher now finds their first steps on Home.** Above To do, under
"Welcome, Maya", a short list says how to get a class going, with how
many are done ("Get your class going · 1 of 4"):

1. **You're in Arabic 101** — already ticked. Tapping it opens the course.
2. **Add your first cards** — opens Add cards for the course. Ticked once
   a card in the course reaches students. Where a colleague had already
   filled the course, it reads "Look at what's in your course" instead.
3. **Try it as a student** — starts a trial of the course. It waits until
   there are cards to try, and is ticked once a question has been
   answered.
4. **Invite your class** — opens the invite screen. Ticked once the link
   or the code has been shared or copied.

- When all four are done, the list becomes one line, "Your class is set
  up.", for the rest of the day, and then goes.
- **"Hide"** takes it away at once. "Show first steps" in the You menu,
  in Teaching, brings it back with its ticks.
- While the list shows, To do does not also say the course has no
  modules or no cards.
- It is shown only to a teacher with a course, and not on its own to one
  whose courses already have students — so an established teacher
  signing in on a new phone does not get it.

The trade-off: the ticks are remembered on the device, not the account,
so a teacher who switches phones half way starts the list again there
(unless their course has students by then).

To check by hand, on beta: as an admin, add a new teacher to an empty
course and open their link on a real phone; go through the four steps;
hide the list and show it again from the You menu.

## 0.788 — 30 November 2026

**Teachers can now invite their class with a link.** A green "Invite your
class" button heads a course's People tab in Teaching.

- **It opens a screen with the course's invite link,** a Share link
  button (the phone's own share sheet, so it can go straight into a
  message) and a Copy link button. The student code is under them, with
  its own copy button, for anyone who would rather type it.
- **Names appear as students join,** under the link, while the screen is
  open: "2 have joined", then each name. Names only, nothing about their
  practice.
- **Opening the link joins the course.** Someone new types their name and
  is in. Someone already signed in to the same space joins at once and is
  told "Joined Arabic 101." A teacher who opens their own class's link is
  not enrolled as a student; they are told "That's your own class's
  invite link."

The trade-off: the link is the student code in another form, so anyone
it is forwarded to can join, exactly as with the code. Replacing the code
is still Admin's.

To check by hand, on beta: the Share button on a real iPhone and a real
Android phone (the share sheet opens and the link arrives in a message);
a student tapping the link from a messaging app.

## 0.787 — 30 November 2026

**Teachers can now try a deck or a whole course as their students get
it.** "Try it as a student" is on every deck's screen and every course's
screen in Teaching.

- **It is a real practice session**, of up to eight questions, over the
  cards that reach students: published ones, and a unit's only once it is
  open. Drafts are left out. Where nothing is published yet the button is
  dimmed and says "Publish a card first."
- **A slim strip across the top** says "Trying as a student · nothing is
  recorded" for the whole session, with Stop at its right. Everything
  under it is exactly the screen a student sees, the end screen included,
  except that its buttons are replaced by "Back to teaching".
- **Nothing is kept.** No progress is written and nothing is sent. Stop,
  the back swipe, the ✕ and Back to teaching all return to the deck or
  course you started from.
- **It asks what the course asks.** The exercises the course has switched
  off on its Exercises tab are left out here too.

**Also fixed:** trying one exercise on a card ("Try it") now uses the
teacher's personal sets as a student would meet them. Until now it was
handed none, so a question about a set could not be tried as it looks.

The trade-off: the end screen's line under the score is a student's ("8
to try again. They will come back soon."), even though nothing will
come back for the teacher.

To check by hand, on beta: a whole trial on a real phone, with the
keyboard up on a typed question, to see the strip does not cover the
question or the answer box; Stop and the back swipe on an iPhone and an
Android phone.

## 0.786 — 30 November 2026

**Teachers can now write several cards at once on one screen, check them,
and publish them together.** It is called Add cards.

- **Where it is.** On a deck's screen, "Add several cards" sits beside New
  card and Add existing cards, and in the green +. On a course with nothing
  in it yet, a green "Add cards" button heads the Modules tab, and the
  cards go into a new deck, named "Lesson 1" unless you change it. On Home,
  To do's "has no modules yet" and "has no cards yet" now open it too.
- **Each card is a box** with its word or phrase, and five things you can
  add under it: a meaning, a description in the language, a picture, a
  recording and a transliteration (a pronunciation note in Vietnamese). A
  recording is made right there in the card's box: tap "+ Recording", say
  it, tap Stop. "Again" records it once more.
- **The keyboard's Next key** goes to the next card, adding one after the
  last, so a list can be typed without leaving the keyboard. A list pasted
  from a spreadsheet becomes one card per line, with its meaning where a
  second column has one.
- **Check, then publish.** "Check N cards" shows each card with what it
  has. A card with nothing to ask about yet says "nothing yet" and is kept
  as a draft; the rest are published at once. "Save all as drafts instead"
  publishes nothing.
- **Nothing typed is lost.** Leaving the screen keeps the list on this
  device until you come back to it, and without a connection the cards
  wait on the screen rather than being half sent.

**And the card editor now saves a word with only a description.** Before,
a card needed a meaning, a picture or a recording. A description in the
language is enough now on a card with one form, since students can be
asked from it.

The trade-off: cards made here are plain word cards. A verb's table, a
noun's plural or a sentence still need the card editor.

To check by hand, on beta: recording in a card's box on a real iPhone and
a real Android phone; typing a list with the Arabic keyboard and its Next
key; pasting a two-column list from a spreadsheet app.

## 0.785 — 30 November 2026

**A course in Admin now looks like the same course in Teaching.** Its name
is in the bar at the top, with "Course · language · students · modules"
under it, and the same three tabs: Modules, People and Exercises. Before,
it was one long form with no tabs.

- **Modules** lists the course's units in order, then its decks, with
  whether each unit is open to students. It is to look at: teachers add,
  order and open modules in Teaching.
- **People** starts with both join codes, the student code and the teacher
  code, then everyone in the course with their Teacher and Student
  switches, and Add someone. Tapping a person opens their private sign-in
  link and a New sign-in key button, which asks first and then shows the
  new key once, as on Admin's People tab.
- **Exercises** is Teaching's choice of what the course's students are
  asked, so an administrator can now set it too.
- **Rename, Change language and Delete course** are in the three dots at
  the top, where Teaching keeps Rename. Delete is still offered to the App
  admin only, and a course with no language yet opens with the language
  choice showing.

Still to check by hand: on a phone, opening a course in Admin, the three
tabs, a person's link and a new key, and the three dots.

## 0.784 — 30 November 2026

**Every Copy button now says it worked.** A short message appears at the
foot of the screen, such as "Sign-in key copied". This covers the sign-in key
and link on your account, on the screen shown when an account is made,
and wherever a course or space code is handed out. It also covers copying
reports and feedback. Before, most of these gave no sign at all, and the
button looked like it hadn't been pressed.

If the browser won't let the app copy, for example on a page that isn't
https, the message says so and asks you to select the text and copy it by
hand. Before, nothing happened.

Still to check by hand: on a real phone, copying the sign-in key from the
account menu and a course code from Teaching, and seeing the message.

## 0.783 — 30 November 2026

**Teachers now have a private sign-in link too, as students do.** Opening
it signs them in with nothing to type. Only space admins and the App admin
still sign in with their key alone.

- **Teachers** see their link on their account page under "Show my link",
  and on "Keep this somewhere safe" when they join with a teacher's code.
- **Admins** see a teacher's link in their tile on People, on a course's
  people and in Super admin's list of everyone, by the same rule as a
  student's. Adding a teacher, or giving one a new key, shows it under the
  key.
- **A student made a teacher keeps the link they have.** Teachers who had
  none get one the first time an admin opens a list they are on, or the
  next time they open the app.
- **Someone made a space admin loses their link at once**, and signs in
  with their key from then on. Someone who teaches and runs a space has
  no link.

The trade-off: a forwarded teacher link lets whoever has it act as that
teacher, editing their courses and seeing their students' progress. Giving
the teacher a new key ends the old link.

To check by hand, on beta: as a space admin, open a teacher in People;
their link shows. Open it in a private window: you are in as them. As that
teacher, open your account page: "Show my link" is there. Give the teacher
a new key: the old link no longer works. Make a teacher a space admin in
Super admin: their link stops working and their key still does.

## 0.782 — 30 November 2026

**The line under "Words with their own card" says it as you put it.**
Your answer to the last question on self-explanatory headings (45a): the
heading 0.778 brought in stays, and the line under it now reads "Ticked
words are learnt on their own first, then practised inside this phrase"
(or sentence, or line of a conversation).

## 0.781 — 30 November 2026

**Tidier warnings and clearer group headings.**

- **A warning with a Show link inside it no longer has a gap between its
  lines.** "3 cards don't reach students yet: 1 waiting for review, 2 need
  their number words written. Show" now reads as one paragraph. The link
  was sized for a thumb, which pushed its line down; it is still as easy
  to tap, without stretching the line. The same holds for any link written
  into a line of text.
- **Headings written as a phrase are larger**, so they read as headings
  rather than small print: "Units, studied in order" and "Decks, studied
  in any order" on a course, and every heading of the same kind on the
  course, card and number screens.
## 0.780 — 29 November 2026

**The card page's headings say what they are about, too.** The second
half of your rounds on self-explanatory headings (0.772 did card
details). On the card page, reading and editing alike:

- "Use in sentences" is **How sentences can use this card**, and on a
  sentence "Blanks in this sentence" is **Blanks other cards fill**.
  "Blank" stays the word on your screens; students keep "gap".
- **Capital letters moved in there**, as one tick: "Keeps its capital
  letters in sentences". It is about the word once it is in a sentence,
  so while editing it is on the In sentences tab, no longer on More.
- Under it, "From the kind of card" and "Your groups" are **Groups based
  on the kind of card** and **Groups you added**.
- "Examples of this card with filled blanks" is **Sentences students will
  see**.
- On a sentence's blank: **Tenses the ‹verb› blank is asked in** and
  **What the ‹verb› blank agrees with**, with the blank's name in the chip.
- "What is practised" is **How each form is practised**.
- "Its attached pronouns" is **With attached pronouns**.
- "Description" is **Description in** the language taught, for example
  "Description in Palestinian Arabic".
- "Clue" is **Clue when another card looks or means the same**.
- On a conversation, "Who says it" is **Speaker** and "How it reads" is
  **How it reads with blanks filled**.
- On an older card, "Reference — never drilled" is **Kept for reference,
  never asked**.
- A few headings in boxes while editing (The sentence, Plural, Form 2)
  were still in capitals; they are in ordinary letters now, like the rest.

On card details:

- The note is **Your note for students** to you, and **Your teacher's
  note** to a student.
- The numerals heading names them: **Written in Eastern Arabic numerals**.

Kept as they are, by your choice: This card, Card name, Forms, Meanings,
A name for this exact card, Blanks in this card, Who is who, Content and
"Whose wish is it?". Not changed: "Words with their own card", which
0.778 brought in after you answered that question; see the decision page.

Worth a look on a phone: the In sentences tab of a word while editing,
with the capital letters tick at its foot.

## 0.779 — 29 November 2026

**Signing out leaves nothing of you on the device.** The third batch of
fixes from the stability audit of 0.759 (`docs/AUDIT-stability-0.759.md`,
findings 19 to 23, 25 and part of 29), with the owner's answers 10 and
14c. Most of this matters on a tablet a class shares.

For students:

- **Your practice belongs to your account, not to the device.** Signing
  out sends it up and then clears the device. Before, it was set aside on
  the device for when you came back, and on a shared tablet those copies
  piled up until it was full; after that, signing out left your practice
  where the next student picked it up under their own name.
- **If something hasn't been sent yet** (no connection), Sign out asks
  first: "Sign out and lose these changes?" Connect and sign out again to
  keep them.
- **Every way out works the same way:** Sign out, being signed out
  because a space closed or an account was suspended, and leaving a
  space. Before, only Sign out cleared the device. Closing your account
  clears it without sending, since that practice is being deleted.
- **A sync still running when you sign out can no longer bring your
  practice back** onto the device afterwards.
- **A second tab left open follows the sign-out** instead of writing the
  old practice back.
- **The next student to sign in on the same page sees their courses.**
  Before, they could be told "Join a course to get started!".
- **Practice set aside by an earlier version is still given back** when
  its owner signs in, now at any launch rather than only at the last step
  of signing in.

For teachers:

- **Cards waiting to be sent are sent only under your name.** A card saved
  without a connection used to go up under whoever signed in next, owned
  by them. Now it waits for you, and is sent when you sign in again.

Trade-off: signing out with no connection after practising, and choosing
to go ahead, loses those answers; the device no longer keeps them. That
was the choice (14c). Cards waiting to be sent are the exception: they are
kept for their teacher.

To check by hand on a real phone or tablet: practise, sign out, sign in as
someone else; the second person's Progress starts at nought.

## 0.778 — 29 November 2026

**Editing a card: what kind of card it is reads as something you can
set.** At the top of a card's Content tab, the type sat as a large
heading — "Word or phrase" — with a Change button and empty space under
it. It is now shown the way the app already shows the kind of word, a
conversation's kind and a card's ID: each question under its own small
label, the answer in a box beside a padlock where it is fixed and a pencil
where it can still be changed. The word's own grammar (its gender, say)
is a box of its own too, with a pencil that opens it in place and a tick
that closes it. It starts open on a new card and closed on a saved one.

**The note under a word without harakat is one short line.** It said, in
three lines, why students need to see the harakat. It now says "No
harakat yet." with **Not needed** beside it on the card's own word, the
same as a card being read already showed. Tapping it clears the note for
that word once the card is saved.

**The list of words a phrase is made of says they are cards.** Under a
phrase, the list was headed "Words in this sentence", even on a phrase.
It is now "Words with their own card", with the line under it: "These
already have cards of their own. Ticked ones are learnt first, then
practised in this phrase" (or sentence, or line of a conversation).

To check by hand on a real phone: open a saved word for editing and look
at the top of Content; then a word written without harakat.

## 0.777 — 29 November 2026

**When you swipe to a tab, all of it comes in with your finger.** Some
parts used to appear only once the swipe was over.

- **A card being read:** swiping from Exercises back to Card brought in
  only the box at the top. Its forms, meanings, "Use in sentences",
  "Modules this card belongs to" and the "Made by" line appeared
  afterwards. Now the whole Card tab slides in together. The card looks
  exactly as it did; nothing on it has moved.
- **Material › Word sets:** the first time you swiped to it, it slid in
  saying "Fetching the shared word sets…", and the list arrived after. The
  list is now fetched while you are on Cards, beside it, so it is there
  as you swipe.

Measured on every tab of a card (read, editing, and an advanced card),
Material and a module: nothing on the incoming tab is missing while you
swipe.

To check by hand on a real phone: open a card with several forms, swipe
to Exercises and back to Card, and see that everything is there while
your finger is still moving.

## 0.776 — 29 November 2026

**"Not needed" for harakat saves on every card.** On some cards, tapping
Not needed beside "No harakat yet" said "Couldn't save that just now. Try
again in a moment." and the line stayed, however often it was tried. It
happened on any card that Edit would not save as it stood, most often an
older card with no card name.

- **Not needed now saves only that,** and nothing else about the card can
  stop it. The card keeps its status, and a published card still gets no
  changes waiting to be published.
- Without a connection it is kept and sent later, like any other save.

To check by hand on a real phone: open the card from the screenshot
(مع السلامة), tap Not needed: the line goes and no error shows.

## 0.775 — 29 November 2026

**The lines between parts of a page are evenly spaced.** On a card, the
line over "Meanings", "Use in sentences" and "Modules this card belongs
to" sat right on top of what came before it, with room only underneath.
Each line now has the same room above it as below it. Every screen was
measured on a phone-sized window to find the others like it, and these
are fixed too:

- **A module's and a course's tabs** had a second line just under them
  and a wide gap before the list. Now one line, and the list close under
  it, as on the other tabbed pages.
- **Editing a card, and Settings**: a part ending in a box to type in had
  half as much room again over the next line as under it. Now even.
- **A card's Exercises tab, reading and editing**: the gap under the list
  of forms was wider than the one over it. Now even.
- **Editing a card, More**: "Description" with nothing added under it had
  a double gap below it. Now even.

To check by hand on a real phone: open a card and look at the lines
between its parts; then open a module, and Settings.

## 0.774 — 29 November 2026

**A copy of everything leaves the server every night.** The last part of
the first batch of fixes from the stability audit of 0.759
(`docs/AUDIT-stability-0.759.md`, finding 42; the owner's answers 2a and
15a). Until now, the only copy of the site was a file an App admin had
made by hand and kept: if the server's disk were lost, everything since
that file would go with it.

- **Every night at 03:10 UTC** the server packs every file it stores
  (accounts, courses, cards, recordings, pictures, reports, feedback and
  everyone's practice) and sends it to Hetzner's object storage, in
  Germany, on hydro power.
- **Locked before it leaves.** The copy is sealed with a passphrase only
  you hold, so the storage company holds bytes it cannot read.
- **Thirty nights are kept**; the oldest goes as each new one arrives.
- **Super admin → Backup says how it is going:** when the last copy was
  made and how large it was, or, in amber, that the last attempt failed and
  why, or that it is not set up yet.
- **Putting a copy back** unpacks it into an empty data folder, ready for
  a fresh volume. It refuses a wrong passphrase or a damaged copy before
  writing anything.

**It does nothing until it is set up**, which takes a Hetzner bucket, a
key for it, a passphrase, and five settings in Railway.
`docs/NIGHTLY-COPY.md` has the steps.

Trade-off: the storage costs €4.99 a month at Hetzner, which includes far
more room than the site needs. The passphrase has to be kept somewhere
other than the server: without it no copy can be opened.

To check by hand once it is set up: Railway's log shows "nightly copy:"
about ten minutes after the restart, and Super admin → Backup shows the
date of the copy.

## 0.773 — 29 November 2026

**Swiping from Exercises back to Card no longer makes the card jump.** As
the swipe finished, everything on a card's Card tab moved up a little,
about the height of a line's gap. The tab now slides in exactly where it
stays.

Every other tab swipe was measured too (Material, a module, a card being
read, and both the simple and the advanced card editor) and nothing moves
as it lands.

To check by hand on a real phone: open a card, swipe to Exercises and back
to Card, and watch the word at the top as you let go.

## 0.772 — 29 November 2026

**Headings on a card say what they are about.** Your idea: instead of
adding help text, let the heading itself explain, as in "Modules this
card belongs to". The headings you chose, one by one, are reworded on
the card page and on card details (what a student sees on their own
card, and you on a card someone reported), reading and editing alike:

- "Modules" is now **Modules this card belongs to**.
- **Headings on a card are in ordinary letters**, no longer in small
  capitals: a phrase in capitals is slower to read. They keep their
  colour and weight, and are a touch larger.
- "Kind of word" is now **What kind of word this is**.
- "Groups" is now **Blanks this card can fill**.
- "Practised" is now **Whether students are asked this card**.
- "Listed as" is now **Name it is listed under**.
- "Worth" is now **Value**.
- "Subjunctive examples", and "How subjunctive is practised" on the card
  page, are now **Sentences the subjunctive is practised in**.
- "Who is in it" is now **People in this conversation**.
- "The student's part", and "The student plays" on the card page, are
  now **Who the student plays**.
- "Picked from …" on a line of a conversation is now **Sentence this
  line comes from: …**.
- "Who each blank is" is now **Who each blank stands for**.

Still to decide, on the decision page: the note (students see that
heading too), the numerals heading, "Whose wish is it?", "Clue", and
the card page's other headings.
Worth a look on a phone: the longer headings on a narrow screen.

## 0.771 — 29 November 2026

**An answer the app has marked is kept, however the session ends.** The
second batch of fixes from the stability audit of 0.759
(`docs/AUDIT-stability-0.759.md`, findings 1 to 6), most of which the
10 November audit had already found.

For students:

- **Leaving a session keeps the answer on screen.** Answer, see
  "Correct!" (or the right answer), then leave: that answer used to be
  thrown away, while the dialog said "Answers so far are already saved".
  Now it is recorded, and the dialog says "…already saved, this one too".
- **So does putting the app away or closing it**, and a reload. Come back
  to the app and the next question is up, as if you had pressed Continue.
- **A timed session that runs out counts the answer on screen.** The
  summary used to say "0 / 0" after an answer marked right.
- **A teacher changing another card no longer wipes your question.** When
  material changed while you were practising, the answer you had just
  been shown vanished and the same question was asked again, unrecorded;
  a half-typed answer was erased. Now the question stays as it was, unless
  it is the card that changed.
- **"My answer should have been accepted" on a matching grid marks every
  pair right.** The screen said "Correct!" while the mismatched words were
  recorded as wrong, and were then not asked again.
- **"This was too easy" says so when there is nothing to move.** On a
  review from a level already done, it said "Moved up a level", moved
  nothing and threw the answer away, so the same review came back. Now it
  says "That level is already done, so nothing moved. Your answer counts
  as usual", and it does.
- **Continue pressed twice counts once** and moves on one question.

Trade-off: after putting the app away with an answer on screen, the
"should have been accepted" and "too easy" buttons for that answer are
gone when you come back, because the answer has already been recorded.

To check by hand on a real phone: answer a question, put the app away
for a minute, come back: the next question is up and the answer shows on
Progress.

## 0.770 — 29 November 2026

**A word that needs no vowel marks can say so.** A card whose word had
no harakat (or, in Hebrew, no niqqud) said "No harakat yet. Add them" for
ever, even for a word like ماما that needs none.

- **The line now reads "No harakat yet. Add them · Not needed".** Tapping
  Not needed saves the card straight away and the line goes, with nothing
  in its place. On a published card it leaves no changes waiting to be
  published.
- **The warning in Edit goes too** for that word.
- **Writing harakat in undoes it**, so if they are ever taken out again
  the line comes back. There is no separate Undo.
- Only for a word or phrase card's own word; the other forms under it are
  unchanged.

## 0.769 — 29 November 2026

**A back swipe no longer slides the page before the app answers it.** On
Android, 0.766's back swipe showed Chrome's own going-back animation first,
with an old picture of the page in it, and only then did the app react.

- **"Leave this session?" comes the moment the swipe ends**, with nothing
  having moved behind it. The same goes for any screen that asks before
  closing.
- **Going back to a tab no longer shows an old picture of it** that then
  changes: the swipe shows nothing until you let go, then the app changes
  screen itself.
- Everything else is as in 0.766: one step back per swipe, Home after
  another tab, and on Home the swipe closes the app.

On Chrome (on Android since version 120) the app now takes the back swipe
directly instead of through the browser's history. Other browsers keep
0.766's way.

To check by hand on a real Android phone: start a practice session and
swipe back (the question should appear with no slide), and swipe back from
Cards (Home should appear with no old picture of it first).

## 0.768 — 29 November 2026

**Reading a card, tidied after trying it.** From your notes on the card
"Once".

- **A word with one form never repeats itself in a Forms table.** Its
  other accepted answers are in the box, on the same line as the first
  and lighter: "**Once** · One time", and likewise a second spelling
  beside the word. The table stays only when the word has several forms,
  or when two answers differ in their grammar (one masculine, one
  feminine), which the box's one grey line could not say.
- **The vowel-marks line is short:** "No harakat yet. Add them" on an
  Arabic card, "No niqqud yet. Add them" on a Hebrew one.
- **"Use in sentences" is one line:** "Fills blanks for" and the groups,
  those that come with the kind of card and your own, with no headings
  over two chips.
- **The card's ⋮ menu is on the top line**, right of the status, with no
  outline, since it acts on the whole card. It has left the word's box.
  "Card" and "Ready for review" still fit beside it on a 360px phone.

## 0.767 — 29 November 2026

**A backup tells the truth about itself.** The first batch of fixes from
the stability audit of 0.759 (`docs/AUDIT-stability-0.759.md`, findings
43, 44, 45 and 47). Nothing changes for students or teachers; this is for
whoever makes and keeps the backups.

- **Verify a backup now checks everything the file should hold.** It
  used to count six kinds of record, so a file with every sign-in key,
  picture and space taken out of it, or with a recording's sound
  replaced, was called complete. Now a file lists every record it is meant
  to hold, and Verify names whatever is missing ("Missing from the file:
  12 sign-in keys, 3 pictures") and whatever has changed since it was made
  ("Changed since it was made: a part holding 1 recording"). Restore shows
  the same before anything is written.
- **Something the server cannot read is named, not left out.** A
  person's practice or a picture that would not read was skipped, and the
  file still said it was complete. Now the screen and the file both say
  "Could not be read on the server, so not in this file: 1 person's
  practice (sam)".
- **One damaged record no longer stops the backup.** A half-written card
  made the whole backup fail, at the moment one was most wanted. Now the
  rest is backed up and the damaged record is named.
- **A space's logo is in the backup.** No card names it, so it was left
  out, and a restored space came back without it.
- **An emptied record is treated as damaged, never as missing.** A file
  left empty by a failing disk was read as "never written": a module
  vanished from students' material, which their devices take as
  withdrawn. Now the request fails and is tried again, as it does for any
  other record that cannot be read.

Trade-off: files made from now on are a little larger, because they list
every record they hold. Files made before this release are checked as
before; they cannot be checked against their contents in the new way.

To check by hand: make a backup in Super admin and verify it; it should
say it is complete.

## 0.766 — 29 November 2026

**A back swipe on an Android phone now goes back inside the app**, instead
of closing it from wherever you were.

- **Anything open on top closes first, one at a time**: a card, a module,
  Settings, a menu, a sheet, a question. A back swipe does exactly what
  that screen's own Back or ✕ does.
- **From Progress or Cards** (or a teacher's Material), a back swipe goes
  to Home.
- **On Home, with nothing open**, a back swipe closes the app, as on every
  Android app.
- **In a practice session** it asks "Leave this session?", as the ✕ does.
  Swiping back again is Stay. On the summary at the end, it is Done.
- **A teacher's screen with changes not yet saved** does what its ✕ does:
  where the ✕ asks first, so does the swipe; where it does not (the card
  editor today), the changes go, as they do by the ✕.

On an iPhone, an app added to the home screen has no back swipe, so
nothing changes there; in a browser, the browser's Back now works the same
way.

To check by hand on a real Android phone: open a card from Cards, swipe
back twice (card closes, then Home), and swipe back once more (the app
closes). Swiping back quickly several times in a row is worth a try too.

## 0.765 — 29 November 2026

**When you swipe between tabs, you see the next tab's content coming in.**
Before, the space beside the page was empty until the swipe finished, and
the new tab's content only appeared afterwards. Now the next tab sits right
beside the current one, with everything on it, and slides in under your
finger as the current one slides out, like turning a page.

- **Drag part-way to have a look**, then let go to go back: nothing changes.
- **Drag far enough, or flick,** and the tab you were looking at simply
  settles into place. What came in is what stays: it does not flash or
  redraw.
- Dragging the other way shows the tab on the other side.
- This is on every page with tabs: a card (read or being edited), a
  module, a course, Material (Modules, Cards, Word sets), a card's sentence
  review, Narrow a blank, and Super admin's people and reports.
- Nothing else about the pages changes. The page no longer fades as you
  swipe, since you can see what is coming in.

**Trade-off:** the tab you are swiping towards is put together as your
finger starts to move. On a very long list of cards that can cost a brief
hitch at the start of the drag.

To check by hand on a real phone: swipe on a module with many cards, and
watch whether the start of the drag is smooth.

## 0.764 — 29 November 2026

**The page follows your finger when you swipe between tabs.** A swipe
used to do nothing until you let go, then the tab jumped. Now you see the
change coming and steer it.

- **The page moves with your finger and fades as it goes**, and the green
  line under the current tab's name slides towards the tab you are heading
  for, so you can see which one you will land on.
- **Changed your mind? Drag back** and let go: everything returns to where
  it was and the tab stays.
- **Let go about a quarter of the way across, or flick,** and the change
  finishes by itself: the old page carries on out and the new one glides
  in behind it. Let go sooner and it settles back.
- **At the first or last tab the page gives a little and springs back**,
  to show there is nothing further that way.
- While you are dragging sideways the page does not also scroll up and
  down. A list with cards ticked for an action does not swipe, so a
  selection is not lost by accident.
- Phones set to reduce motion change tab at once when you let go, without
  the movement.

What it does not do: the next tab's own content is not shown under your
finger while you drag — it arrives as you let go. Showing both at once
would mean loading every tab of a page up front.

To check by hand on a real phone: that the drag feels smooth on a long
list of cards, and that scrolling up and down is never caught as a swipe.
## 0.763 — 29 November 2026

**The Split button can be read.** On the screen for cards with more than
one meaning (To do › Review), the green Split button's words were dark grey
on green and could barely be read. They are now white on green, like every
other green button, in the light and the dark theme. A check now stops a
list from recolouring the words of a button inside it again. The rest of
the screen follows your answers to the audit:

- **Each card is one box** with its word and its two buttons inside it, so
  it is clear which word a button acts on (2a).
- **The word is larger and in its own letters**, so its vowel marks can be
  read (3a). **The buttons are full height**, side by side (4a).
- **The explanation is two short lines**, one for Split and one for Keep,
  and says "modules" as the rest of the app does (5a).
- **A split can be undone.** The message after it names the word and has
  an Undo for a few seconds, which puts the meanings back on one card and
  takes away the cards the split made (6a). Keep's message names the word
  too.
- **With a screen reader**, each button names its word, and after a
  decision you land on the next card rather than at the top of the page
  (7a).

**Every screen that opens over the page**, across the app (9b):

- **Escape closes it.** It did nothing before, because the app lost track
  of the open screen; that also let the bar at the top come back over a
  screen still open.
- **The keyboard and a screen reader start inside it**, the page behind it
  is out of reach while it is open, and when it closes you are back on
  the button that opened it.

Pinching to zoom stays off (8b), and the outlines of quiet buttons are
unchanged (10a).

**Trade-off.** Each card takes more room, so about two fit on a phone's
screen where three did. On the narrowest phones each button's words take
two lines. Undo is not offered for a split made with no connection, which
is only sent later.

**To check by hand.** On a real phone: splitting a card and pressing Undo;
the Split button in both themes; and, with TalkBack or VoiceOver, opening
this screen, hearing each button name its word, and closing it again.

## 0.762 — 29 November 2026

**The top of a course is lighter.** The notice about cards that don't
reach students yet is one line, "3 cards don't reach students yet", with
**Show** at its end (your answer 1a). It was a sentence over two lines
and a large dotted button, before the first module was in sight.

- Show opens the same list of those cards as the button did.
- The Add a unit and Add a deck buttons and the line under the course's
  name are as they were (2c, 3a).

**Trade-off.** How many of the cards are drafts and how many are waiting
for review is no longer on the course's screen; the list Show opens
says it for each card. When some of what is missing is not a card Show
can list (a set of number words still to be written), the full sentence
stays, with Show as a link at its end.

**To check by hand.** On a real phone: that Show is easy to hit with a
thumb, and that the line fits on one row with a count in the tens.

## 0.761 — 29 November 2026

**Swipe between tabs.** Wherever a page has tabs across its top — a card
(Card and Exercises, or Basic and the rest while editing), a module, a
course, Material, a card's sentence review, Narrow a blank, and Super
admin's people and reports — you can now swipe left or right across the
page to go to the next or previous tab, as well as tapping its name.

- The new tab's content slides in briefly from the side you swiped, so
  it is clear the swipe did it. Phones set to reduce motion get no slide.
- At the first or last tab, a swipe in that direction does nothing; it
  does not wrap round.
- A swipe that starts in a text box, on something that already slides
  sideways (a long row of tabs, a wide table, a row of pictures), on
  something you drag, or right at the edge of the screen is left alone,
  so typing, scrolling and dragging work as before. Scrolling up and down
  is never taken for a swipe.
- The bar at the foot of the screen (Home, Progress, Cards; Home,
  Material) does not change with a swipe: it moves between parts of the
  app rather than parts of a page.
- Any tabs added to the app later get the swipe without extra work.

To check by hand on a real phone: a swipe on a card, a module and a
course, and that scrolling a long list up and down never changes tab.

## 0.760 — 29 November 2026

**Reading a card is one page.** A card you open to read (not to edit) is
now the card on one page, with its exercises behind a second tab: **Card**
and **Exercises**, where there were up to five tabs, most of them nearly
empty.

- **The word sits in its own soft box at the top, centred:** its pictures
  above it, then the word, how it is said, its meaning, and one grey line
  saying what it is and its grammar ("Noun · thing · masculine"). Under
  that, a button for each recording: regular ones numbered when there are
  several, slow ones saying **Slow** with a dashed edge. "Something else"
  on its own is not shown as a line.
- **Tap a picture to see it large.** It fills the screen on a dark
  background, with "2 of 3" when there are several; swipe sideways (or
  use the arrow keys) for the next, and the cross or Escape to close.
  Pictures in a row of the forms table open the same way.
- **A sentence with blanks** shows its name as the title and the sentence
  once, each blank a small chip: no curly brackets and no line said
  three times. A sentence made only of blanks says so: "A sentence made
  of 2 blanks."
- **Under the box, only what is filled in**, each part with a fine line
  above it and a small green label (Forms, Description, Use in
  sentences, Modules…). Parts inside a part are labelled in grey, so a
  label is never mistaken for what it labels.
- **A word with one form has no forms table**: the box already says it
  all, its grammar included. With several forms, the table stays, and
  each row's name, word and English now line up.
- **What is missing is said once**, in one quiet line at the foot of the
  card: "Not filled in: description, clue, your groups." with **Add**,
  which opens the card for editing on the first tab with something
  missing. A word with no vowel marks has one short amber line under the
  box with **Add them**, instead of a "1 thing to improve" heading.
- **"Waiting for review" is one slim line** at the top of a sentence card
  ("40 waiting for review · 0 shown **Review ›**"), amber while something
  is waiting, instead of a box with a big button.
- Editing a card is exactly as before, with its own tabs. Students'
  screens do not change, and nothing about what is saved changes.

**To check on a real phone:** swiping between pictures in the large
view, and how the row of recording buttons wraps on a narrow phone.

## 0.759 — 28 November 2026

**Reading a card is lighter.** On a card you are reading (not editing),
the Content, In sentences / Blanks and More tabs are written as plain
facts.

- **A word's forms are a table**, one row per form that has anything in
  it: its name (Singular, Plural, or the person for a verb), the word
  with how it is said beside it, its English, and a play button for each
  recording (a second one for a slow recording).
- **Several accepted answers are one per line**, the main one first in
  full colour and the others lighter beneath it, each spelling with its
  own transliteration. The same for several English answers.
- **A form's attached pronouns are rows under it**, no longer folded
  away. A verb has one table per tense, with only the persons written in,
  and its examples still under it. A picture shows as a small thumbnail.
- **No help text, no greyed boxes, no padlocks.** A tick that is on is
  its label in plain words ("Uncountable", "Keeps its capital letters");
  one that is off is not shown. A choice shows only what was chosen.
  Lines that state a fact about the card (a sentence's blank count, which
  other cards share its word, whose turn a line is) stay.
- **Empty parts are left out.** One line at the foot of the tab names
  them, for example "Not filled in: dual, attached pronouns.", with
  **Add them**, which opens the card for editing. A tab with nothing
  written still appears, with only that line, so the tabs are the same
  when reading and editing.
- Editing is exactly as before, and so are the Basic and Exercises tabs.
  A sentence's own words and a conversation's lines keep their reading
  layout, without the help text and empty parts.
- A card's note is still not shown on this screen (your answer 13a), and
  the tabs still have no dots (14a).

**Trade-off.** On a phone the table is narrow: long words wrap inside
their column, and the play buttons show only their picture, not
"Regular" or "Slow". A part left out is named but no longer visible as
an empty box.

**To check by hand.** On a real phone: a noun with three spellings and
three English answers; playing a recording and a slow recording from the
table; a word with attached pronouns; a verb; and Add them opening the
card for editing.

## 0.758 — 28 November 2026

**A word set looks like a card.** On a unit's or a deck's Cards tab, a
word set such as the numbers 0 to 9 now sits among the cards in the same
shape as them, in tiles and in the list.

- **Its name is said once, in the same lettering as every card:**
  "Numbers 0–9", where it was "Numbers" in small capitals over "Numbers ·
  0 to 9" in a different typeface.
- **Its first words are shown where a card shows its word**, such as
  "không, một, hai, ba…", and "Word set" is a quiet line at the foot
  rather than a gold label. In the list, the name is on the left and the
  words on the right, as on every other row.
- **A set whose words are not written yet says so on itself:** "No words
  yet" and "Needs its words". The notice above the list ("A range of
  numbers still needs its words written", with Write them) is gone. The
  red line under the unit's name stays. The pronouns do the same: "3
  pronouns still to write" is on their tile, no longer in a notice.
- **Tapping a word set opens its words**, where it did nothing before. In
  the space, that is the set the course uses, which any teacher there can
  edit, as from Material's Word sets. Where no set is written yet, it opens
  Word sets to choose one, as Write them did.
- **Remove is behind the three dots**, beside "Open its words", where a
  wide grey bar with a minus was. The pronouns' tile has the same three
  dots in place of its pencil and minus.
- **Vietnamese and other left-to-right words on a card tile now always run
  left to right.** For a teacher whose own language is Arabic, they ran
  right to left, which put a closing "…" or comma at the wrong end.

**Trade-off.** Removing a word set takes one more tap. The thousands and
the billions keep their longer names ("Numbers · Thousands and
millions"), which have no figures to shorten.

**To check by hand.** On a phone, in a module of the space whose course
uses another teacher's numbers: that the tile shows that teacher's words,
and a tap opens their set.

## 0.757 — 28 November 2026

**"What it is" is one line.**

- At the top of a card's Content tab, the type of card, the kind of word
  and what is true of the whole word (a noun's person, animal or thing,
  and its gender) are now **one line**: for example "Noun · thing ·
  masculine", "Verb", "Sentence", "Conversation". Anything left unset is
  left out of the line.
- **Change**, beside the line, opens every choice as it was, in place;
  **Done** folds them again. Opening and folding is not a change to the
  card, so Save does not light up for it.
- **A new card starts open**, since its kind is chosen before its forms
  make sense. A saved card starts folded, so on a phone the first form
  is on the first screen.
- A card being read shows only the line: no Change and no padlocks.
- The warnings still show when they apply, folded or open: that choosing
  a type drops the word written on Basic, and that a table put aside is
  dropped on saving.

**Trade-off.** Changing the kind of word, or a noun's gender, on a saved
card is one tap further away, behind Change. The line no longer says in
words that the type of card cannot be changed; that is said when Change
is pressed.

**To check by hand.** On a phone: a saved noun opens with its first form
in view; Change and Done on a noun, a verb, a sentence and a
conversation; and a new card still asks what it is first.

## 0.756 — 28 November 2026

**A calmer top to a module's screen and a course's.**

- **A module's name is in the bar at the top**, between Back and the
  three dots, where the word "Deck" or "Unit" used to be. A long name
  wraps onto a second line there and never a third; past two lines it is
  cut short with "…", and Rename shows it whole.
- **Under the bar, one short line says what it is and its language**:
  "Deck · Palestinian Arabic". The number of cards is said once, over the
  list, rather than here as well.
- **"Made by … · last changed by …" is under that line**, smaller and
  fainter, and shows on every tab. It is no longer at the foot of the
  screen.
- **Rename is the first thing behind the three dots.** There is no pencil
  beside the name any more.
- **A course's screen has the same top.** Its name is in the bar, with
  "Course · Palestinian Arabic · 14 students · 7 modules" under it. An
  administrator renames it from three dots in the bar; a teacher who is
  not one sees no dots.
- The wide empty bands above the name and above the tabs are gone, so the
  list starts higher.
- A card's screen is unchanged: its "Made by" line stays at the foot.

**Trade-off.** The name is smaller than the old heading, and renaming
takes one more tap. A very long name is cut short in the bar. On the
Courses and Quality tabs the number of cards is not in view.

**To check by hand.** On a real phone: a module with a long name (two
lines in the bar, then "…"), and renaming a course as an administrator.

## 0.755 — 28 November 2026

**A card's Advanced tab is split in three.**

- **The Advanced tab is gone.** An advanced word or phrase now has five
  tabs: **Basic, Content, In sentences, More, Exercises.**
  - **Content** holds what the card is (its type and kind of word) and
    its forms, and nothing else.
  - **In sentences** holds "Use in sentences": the card's groups and "A
    name for this exact card".
  - **More** holds what most cards never need: the description, the
    other meanings of its word with the clue, and capital letters.
- **A sentence has four tabs: Basic, Content, Blanks, Exercises.** Its
  blanks ("Blanks in this sentence") have the Blanks tab to themselves.
  There is no More tab, since nothing on a sentence belongs there.
- **A conversation or text has three: Basic, Content, Exercises.**
- A basic card is unchanged: Basic and Exercises.
- Nothing on the old tab was dropped, and each part looks as it did. The
  Exercises tab is unchanged.
- Unticking "Build an advanced card" while on one of the new tabs takes
  you back to Basic, as before. The warning under the box now says what
  would be dropped "from the other tabs".
- A card being read has the same tabs as when it is edited.

**Trade-off.** Five tabs do not fit across a phone: on a word the row
slides sideways and Exercises starts just out of sight, with the fade at
the right edge showing there is more. Something on More or In sentences
is now a tap further away than scrolling down was.

**To check by hand.** On a phone: that the five tabs of a word are easy
to reach and Exercises is found by sliding the row; that a clue typed on
More and a group added on In sentences are saved; and a sentence's Blanks
tab.

## 0.754 — 28 November 2026

**The quiet tabs, everywhere.**

- **Every set of tabs inside a page now looks like the card screen's.**
  The quiet tabs tried there in 0.752 replace the old boxed tabs in the
  other places they appeared: Teaching's Material (Modules / Cards / Word
  sets), a course (Modules / People / Exercises), Reports (Card reports /
  Feedback), Super admin's People (All / By space), the sentence review
  (Waiting / Struck / Approved / All) and Narrow a blank (one tab per
  blank), and also the tabs on a module's screen. Each is just its name on
  a thin line, close together at the left, with a short green line under
  the current one.
- **The sentence review's numbers sit after each name**, small and grey,
  rather than under it.
- **A row too long for the screen slides sideways.** Its right edge fades
  while there is more to see, and the current tab is always brought into
  view.
- The bar at the foot of the window is unchanged.

**Trade-off.** These tabs lose their icons. Each tab is as tall to tap as
before but only a little wider than its name, and they sit at the left
rather than sharing the width. On a long row some tabs start out of sight.

**To check by hand.** On a phone: that the names are easy to hit with a
thumb, and that a sentence with many blanks slides well in Narrow a blank.

## 0.753 — 28 November 2026

**Calmer calls for attention, tabs inside a module, and names above the
tabs.**

- **To do on Teaching's Home is one quiet list.** Each thing waiting is a
  slim row in one white box: a small amber picture, a short line saying
  what is missing ("Arabic Two has no modules yet."), and the way to fix it
  as a green link. No coloured boxes and no big green buttons. Tapping the
  row does what its link does. The first three show; any more wait behind
  **Show N more** at the foot of the list. The count on Home in the bar
  still counts them all.
- **Something to put right inside a screen is one line and a dotted
  button**, where it was an amber box: a module in no course ("Not in a
  course yet, so students can't see it." and **Add to a course**), number
  words or pronouns still to write (**Write them**), and a course's cards
  that don't reach students yet (**Show the cards**). The first words are
  in amber. The learner's "Join a course" box, and the calm boxes that say
  something is empty, are as they were.
- **A unit's or deck's screen has tabs: Cards, Courses and Quality.** Its
  name, pencil and line of facts stay above the tabs and show on all of
  them. Cards opens first, with the list straight under the tabs. Courses
  holds which courses carry it, and gets an amber dot when it is in none.
  Quality holds the score and the advice, where it used to be a row that
  opened a screen of its own; a card opened from it comes back to the
  Quality tab. A module with nothing to score yet has no Quality tab. While
  a module is empty, **Restore from a backup file** is in the screen's own
  three dots at the top.
- **A course's name is above its tabs**, so it shows on Modules, People
  and Exercises alike, and its line now says how many modules it has too:
  "Palestinian Arabic · 14 students · 7 modules". **An administrator can
  rename the course there** with a pencil, as a module is renamed; a
  teacher who is not an administrator sees no pencil.

**Trade-off:** a module's courses and its quality are now one tap further
away, behind their tabs, in return for the cards coming first and calmer
screens. Past three things, the rest of To do is one more tap away too.

**To check by hand:** on a real phone, Home with four or more things to
do; a module in no course (the dot, and adding a course clearing it); and
the Quality tab on a module that has a score.

## 0.752 — 28 November 2026

**Quieter tabs on the card screen, as an experiment.**

- When creating, editing or reading a card, the tabs at the top (Basic,
  Advanced, Exercises) are now **just their names on a thin line**, close
  together at the left, with a short green line under the one you are on.
  The boxed track and the icons are gone from this screen.
- They take about half the height they did, so more of the card shows.
  They still stay at the top while the page scrolls.
- Every other screen's tabs are as they were. This is a trial on one
  screen, to decide whether the quieter kind should spread.

**Trade-off:** each tab is as tall to tap as before but only as wide as
its name, and all three sit on the left, so they are a smaller target
than the old full-width ones.

**To check by hand:** on a phone, that the three names are easy to hit
with a thumb, in both the light and the dark look.

## 0.751 — 28 November 2026

**Calmer cards in the teacher's lists.**

- On Teaching › Material › Cards, and in a module's own list of cards,
  each card now leads with its **meaning, in bold**. The words in the
  language being taught sit under it, a little smaller, and a blank in
  them is a plain underlined word where it was a tan pill.
- A card's status (Draft, Ready for review, Changes in draft, Changes
  ready for review) is now **small grey text after a dot**, where it was
  an outlined label in capitals. The dot is brass when the card is ready
  to be looked at and grey while it is a draft. A published card with
  nothing waiting still says nothing.
- **Recording missing** is said the same way, in red.
- Nothing else on the screen moved: the three dots, the tabs and the
  lines under the search box are as they were, and so are the table view
  and the cards a student sees.

**Trade-off:** the words in the language being taught are a little
smaller in these lists than they were, and a status is easier to scroll
past than the outlined label was.

**To check by hand:** on a phone, open Teaching › Material › Cards with
some drafts in it, then a module's own list of cards. Look at both in
the dark theme too.

## 0.750 — 28 November 2026

**Moving units on a screen of their own, a quieter empty Cards section,
the student code in People, and a first tab called Modules.**

- **Move units.** The up and down arrows are gone from each unit on a
  course's screen. To change the order, open a unit's three dots and tap
  **Move unit** (it is first, and only there when the course has more than
  one unit). A screen opens with every unit on one slim line, the one you
  started from highlighted, and arrows at the right of each. Nothing
  changes for students while you move them: **Apply** saves the new order
  in one go, **Cancel** leaves it as it was. If you close the screen with
  the cross after moving something, it asks whether to apply the new
  order, discard it, or carry on.
- A unit that is open to students now has a shorter tile: no arrows and
  no empty strip at its foot. A unit that is not open yet still shows
  **Open to students** there.
- **An empty unit or deck** no longer shows an amber box with a green
  button. Under **Cards** there is one line, "No cards yet. Students need
  some to practise.", and two dotted rows, **New card** and **Add existing
  cards**, the same kind of button as Add a unit and Add a deck. The three
  dots with **Restore from a backup file** sit on the same line as
  "Cards", at its right.
- "Cards you already have" is now called **Add existing cards**
  everywhere, including in the panel the green + opens.
- **The student code moved to the People tab**, at the top, above
  Teachers and Students. The empty Students list now just says "Nobody
  has joined yet.", since the code and its Copy button are right above it.
- **The course's first tab is now called Modules** (it said Course), and
  the "Modules" heading inside it is gone: the course's name is followed
  directly by "Units, studied in order".

**Trade-off:** moving a unit one place now takes a few more taps (three
dots, Move unit, an arrow, Apply), in return for calmer tiles and an order
students only see once it is finished.

**To check by hand:** Move units on a real phone with a long course
(scrolling, and the buttons at the foot staying in reach), and Copy on the
student code in People.

## 0.749 — 28 November 2026

**Add a unit and Add a deck now open the same panel.**

- On a course's screen, **Add a unit** used to open a different panel
  from **Add a deck**: no search, a picture on each row, and a tap that
  added one unit and closed the panel. It now works exactly like Add a
  deck.
- Both panels have a line saying what happens, a search box ("Search
  units", "Search decks"), **Create a new unit** or **Create a new deck**
  first, and then every unit or deck you have, each marked Add or Added.
- The panel stays open, so you can add several in one go. Tapping Added
  takes one back out of the course, as it does in this panel everywhere
  else in the app, such as a unit's own list of courses.
- The rows stay where they are while you tap them.
- With nothing to choose from, both buttons still go straight to the
  name box, as in 0.748.

**Trade-off:** a unit can now be taken off a course's path from this
panel with one tap, as a deck already could. A message says it was taken
out.

**To check by hand:** on a phone, add two units in one go from Add a
unit, then tap Added on one to take it out again, and see the path
update behind the panel.

## 0.748 — 28 November 2026

**A course with no modules yet: a calmer Modules section, and quicker ways to fill it.**

- The tan "Nothing here yet" box and its Create a module button are gone
  from an empty course. It looked like a warning, and its button did what
  Add a unit and Add a deck under it already do.
- Instead, while the course holds nothing, each group says in a line what
  it is for: "Students work through units one after another" and
  "Students practise decks whenever they like". The lines go once the
  course has its first unit or deck. The add buttons stay dotted, as they
  are on a filled course.
- **Add a unit**, when you have no unit to choose from, now opens the
  "New unit" box at once, rather than a panel holding New unit alone.
- **Add a deck**, when you have no deck to choose from, now opens a
  "New deck" box at once. It used to take you through a panel with
  nothing to choose, a "Create a new module" button, and a question
  asking whether you wanted a deck or a unit.
- When you do have decks, the panel's first row now reads **Create a new
  deck** and opens that same box, with no deck-or-unit question.
- A new deck and a new unit are now named in the same box, and both stay
  on the course screen once made, with a message saying they were added.

**Trade-off:** a deck made from a course no longer opens by itself
afterwards; tap it in the list to add its first cards, as with a new unit.

**To check by hand:** on a phone, a new teacher's empty course; Add a unit
and Add a deck each go straight to the name box, and the two lines under
the group labels go once something is added.

## 0.747 — 28 November 2026

**Every message at the foot of the screen is now one size and one look.**

- They had drifted into five sizes: "Saved" and most messages, the same
  ones a little taller when they had an Undo, a small grey "Working…"
  pill, and a larger "No connection" bar with Retry.
- All of them now take the larger size "No connection" always had: full
  width (up to the width of the page on a computer), the same height
  whether or not there is a button in it, and a coloured edge on the left
  that says what kind of message it is: green for done, red for a
  problem, yellow for information, grey for "Working…".
- "Working…" is now that same bar, with grey words, rather than a small
  dashed pill.
- The Edit and Save button on a card or deck moves up a little further
  while a message is showing, so the taller message does not cover it.
- A "Deleted … Undo" bar from an older version of the word list, which
  nothing could bring up any more, has been removed.

**Trade-off:** a plain "Saved" is now bigger and covers a little more of
the screen for its four seconds.

**To check by hand:** on a phone, that a save message, "Working…" during a
slow save, and "No connection" (with the phone in flight mode) are the
same size, and that the Edit or Save button on a card stays clear of them.

## 0.746 — 28 November 2026

**Hebrew verbs: one box for "I", "we" and "they" in the past and future.**

- In the past and future, "I", "we" and "they" are one word for everybody
  in Hebrew, but a verb had two boxes for each, labelled "I (m)" and
  "I (f)", and students were taught and asked the same word twice. Now
  those rows have one box each, called plain "I", "we" and "they".
- **The present is unchanged**: it really differs by gender, so it keeps
  all twelve boxes. The plural "you (f)" keeps its own box everywhere.
- For a verb that does need two, the teacher ticks **"‘I’ has two forms in
  the past and future"** (and the same for "we" and "they") and writes the
  second word.
- **Verbs already written** with the same word in both boxes are joined
  when the teacher next opens them, and on students' devices straight
  away. A student keeps whichever of the two they had got further with.
- Arabic and Vietnamese are unchanged.

**To check by hand:** on a real phone, a Hebrew verb's past tense, as the
teacher (one "I" box, the tick off) and as the student ("See how this verb
changes" shows one "I", "we" and "they" in the past, twelve in the present).

## 0.745 — 28 November 2026

**Nothing changes in the app: the automatic check now opens a Hebrew
session.**

- Until now the check that walks the app's screens did so in Arabic and
  Vietnamese only. It now also starts a Hebrew session and checks that the
  words are drawn right to left, that a new word shows its niqqud, that a
  known word is shown without them and a tap puts them back, that "Write
  in Hebrew" takes a word typed without niqqud as right and then shows it
  with them, and that a joined word such as "school" can be typed with a
  space.

## 0.744 — 28 November 2026

**Hebrew: "Built on the same root" gathers a verb written as "to …"**.

- A verb card written in its "to …" form, such as "to write", is now listed
  with the other words of its family (write, writer, letter, writing),
  where before it was left out on its own.
- **The cost:** a few nouns that happen to begin with the same letter as
  "to" may now be listed with a family they do not belong to. The grouping
  was always a near guess and still is.

**To check by hand:** a Hebrew deck with a "to …" verb and a noun from the
same family, that "Built on the same root" lists them together.
## 0.743 — 28 November 2026

**A unit is "Open to students", not "Published"**, as chosen on the page of
mock-ups (1a), so it is not confused with publishing a card.

- On a course's unit row the button reads **Open to students**, and the
  line under the unit's name says "Open to students" or "Not open yet".
- A unit's screen says the same in each course's row ("Unit 1 of 3 · Not
  open yet"), and opening one says "Family is open to students in
  Beginners A1".
- A card's Publish is unchanged. "Open it early" stays as it was.

**Trade-off:** the word "open" now appears three times around a unit (Open
to students, Open it early, Open course).

**To check by hand:** on a real phone, that the longer button is easy to
read beside the arrows (on the narrowest phones its letters are a little
smaller to keep it on one line).

## 0.742 — 28 November 2026

**Hebrew: ten thousand is said the correct way**, once the teacher gives
the word for it.

- Ten thousand was said with the masculine ten and the singular thousand.
  Written Hebrew says it with the bound ten and the plural, the same way
  three to nine thousand already were.
- Ten now has one more box on the number screen, **"before thousands"**,
  like three to nine. Once a teacher writes it, ten thousand (and 10,001,
  10,500 and so on) is said the correct way.
- **Until that box is written, nothing changes**: ten thousand keeps its
  old wording, and the screen shows the box as missing. Eleven thousand and
  above, and ten million, are unchanged.
- A student who learnt the old wording will see the new one once their
  teacher fills the box.

**To check by hand:** on a Hebrew number screen, that ten shows the new
box, and that a number question on ten thousand uses it once it is written.

## 0.741 — 28 November 2026

**A course's unit and deck rows, tidier**, as asked.

- The line under a unit's name no longer starts with "Unit", nor a deck's
  with "Deck": the headings above them already say so. A personal set still
  says "Personal set", as the one thing among the decks that is not one.
- A row's three dots sit in its top right corner.
- On a unit's row, the up and down arrows come first and Publish after
  them, at the right of the row's foot.
- The Copy button beside the student code is in ordinary letters like the
  other buttons (0.740 missed it).

**To check by hand:** on a real phone, that the arrows and Publish are easy
to hit at the row's foot.

## 0.740 — 28 November 2026

**The audit round: a course, a unit, a card's status, and plainer words**,
as chosen on the page of mock-ups.

**A course's screen**

- The course's name is the heading, with "Palestinian Arabic · 3 students"
  under it.
- **One "Modules" section** holds everything the course teaches, as rows of
  one kind. First "Units, studied in order": the units, numbered, each
  with small up and down arrows and three dots. A draft unit's row has a
  green **Publish** button; on an empty unit it is grey and says "Add a
  card first". Under the units, "+ Add a unit" opens a panel: "New unit"
  first, then units you already have. Then "Decks, studied in any order":
  the decks, each with three dots, and "+ Add a deck".
- A unit's three dots hold "Open it early" (or "Stop opening it early"),
  "Remove from" the course, and "Delete this unit", each with a line
  saying what it does.
- The student code stays where it is.

**Publishing a unit has no checklist.** Publish always works, except on a
unit with no cards. The four rules that used to block it are gone. With
the checklist went the two pieces of advice beside it on a unit's screen:
how many of its cards are still drafts, and which blanks always take the
same form.

**A unit's screen**

- The bar at the top says "Unit". Under the name, "Courses" and one row
  per course it is in ("Beginners A1 · Unit 1 of 3 · Draft"); a row opens
  that course. In no course, an amber box says so, with "Add it to a
  course". Order and publishing are done on the course's screen.
- An empty unit or deck offers two buttons, "New card" and "Cards you
  already have". Restoring from a backup file is in the three dots.

**People:** a person's code is in ordinary small grey text on a plain row.

**Material:** the line of explanation above each list shows only while the
list has fewer than five items.

**A card**

- Being read, its name shows only when it differs from the English, as
  "Listed as: …".
- The status panel's rows each have a line saying what they do, and a
  published card goes straight to Draft or Ready for review (each asks
  first). Not published: Draft, Ready for review, Publish. Published:
  Published, Draft, Ready for review. Published then edited: Changes in
  draft, Changes ready for review, Publish changes, Discard changes, Draft.
- While writing, "Save and publish" is the green main button; the other
  reads "Save as draft".
- The three kinds of card each have a picture and one line: "One thing to
  learn, like “house” or “good morning”."; "A full sentence with a gap,
  like “I am from ___”. Your other cards take turns filling it."; "Several
  lines in order: a conversation between people, or a short text to
  read."
- "What subtype" is "Kind of word" (or "Conversation or text" on a
  scene), says what choosing gives you, and its button reads "Choose".
- "Filling blanks" is "Use in sentences" on a word and "Blanks in this
  sentence" on a sentence. "Tags" are "groups" everywhere a teacher reads
  the word. "The card's ID" is "A name for this exact card", folded away
  as optional.
- On a sentence, each explanation about blanks is one line, and a box that
  does not apply is not shown.
- "Words this teaches" is "Words in this sentence": "Ticked words are
  learnt on their own first, then practised inside this sentence."

**Elsewhere**

- "Import" is called "Restore from a backup file".
- Settings starts with your account, with Sign out at its end; the
  practising settings are grouped under "When you practise"; then
  Appearance.
- "Sign out" everywhere, never "Log out".
- Only a screen's green main button is in capitals. Every other button is
  in ordinary letters, on the learner's side too.

**Left as it is, by your choice:** where the student code sits; a module's
line in the Modules list; the Advanced tab's length; the recording screen;
student flags, student progress and adding many cards at once.

**Trade-offs.** Publishing and reordering a unit mean going to its course;
an edited card's status panel is five rows; teachers used to "tags" meet
"groups"; every screen shifts slightly as buttons leave capitals.

**To check by hand.** On a real phone: that the small arrows and three dots
on a unit's row are easy to hit, and that buttons in ordinary letters still
fit on the narrowest phones.
## 0.739 — 28 November 2026

**A Hebrew word written with a joining line is right when typed with a
space.** Found in an audit of Hebrew teaching and learning.

A card written with the Hebrew joining line or a hyphen, such as בית־ספר,
marked a student who typed the two words with a space between them as a
near miss, and accepted the two words run together with no space. Now the
joining line, a hyphen and a space all count as the same thing, whichever
the teacher wrote and whichever the student types. The two words run
together are a near miss.

- Nothing else about Hebrew marking changes: vowel points, final letters
  and punctuation are marked as before.
- Arabic and Vietnamese are unchanged.
- To check by hand: on a Hebrew card whose word has a joining line, answer
  "Write in Hebrew" with a space instead and see it marked correct.

## 0.738 — 27 November 2026

**Four follow-ups to 0.735**, as chosen on the page of options (1a, 2b,
3a, 4b, 5a, 6b).

- **The Filter panel says what a chip does:** one line under its title,
  "Tap to show only matching cards."
- **Course › Exercises: the four translation choices are tiles with a
  picture**, the look of the New module panel: English in a box for With
  translation, the same with only the box's corners for Little
  translation, a picture for No translation, and the sliders for Custom.
  The chosen one is green with a tick. Choosing still saves at once.
- **"Where needed" is now "If needed", and explained.** Under Little
  translation, a line above the groups headed "In the list below" says:
  "If needed = asked only for a card with no other way in, such as a word
  with no picture or recording." The words "If needed" are drawn there
  exactly as they appear in the rows.
- **A card's "Another way to write it" and "Another accepted answer"** are
  green and bold with a + in front, no longer underlined, like Clear on a
  list's line.

**Trade-offs:** the four tiles are a little taller than the rows were.

**To check by hand:** on a real phone, that the tiles are easy to tell
apart and to tap.

## 0.737 — 27 November 2026

**The cross that closes a sheet is just the cross**, as chosen on the page
of mock-ups.

Every sheet (Sort, Filter, Join a course, Custom tags, the subtype and
deck lists and the rest) closed with a cross inside a grey square with an
outline. The outline and the grey square are gone; the cross stands on its
own at the end of the title's line. The area that answers a tap is as
large as before. With a mouse, the cross turns green under the pointer.

## 0.736 — 27 November 2026

**A calmer module screen and a more rewarding Numbers set**, as chosen on
the page of mock-ups.

**A module's screen**

- **Deck quality is one row** under Courses: the score, its bar and "3
  ways to raise it". Tapping it opens the advice on a screen of its own,
  so the cards follow straight after, on the first screen.
- **On that advice screen each piece of advice is one row**: its picture,
  what to do and its points. Tapping a row opens its explanation and its
  words. The small "+2" beside each word is gone (it still shows when you
  point at the word on a computer).
- **One green + in the card list.** The separate "Add existing cards"
  button is gone. The + opens a panel headed "Add to the deck “At home”"
  (or "the unit", "the personal set") with two rows: **New card** and
  **Cards you already have**, each with a picture and a line saying what
  it does. Import stays in the three dots.
- "Students in these courses see this deck." stays.

**Word sets › Numbers**

- **The top of the screen says what students can do now**, large and with
  no box: "Students can count to 19", then "2 of 6 parts ready. Next: 20
  to 99." and a row of steps that fill in. Before anything is written it
  reads "Write 10 words to begin" with the instruction under it. "Any
  teacher here can edit it." is now small print at the foot.
- **A finished part** keeps its white tile and grey outline and gains a
  solid green tick in front of its name. Under the name are the part's
  first numbers as the app says them, always the same ones ("٠ صفر · ١
  واحد · ٢ اتنين…").
- **A part under way** shows a thin bar of how much is written.
- **When saving finishes a part**, a message says "0 to 9 is ready.
  Students can now be asked these numbers. Next: 10 to 19.", and that
  part's tile glows green for a moment and is marked **Just finished**
  until you leave the screen. No movement for people whose phone is set
  to reduce motion.
- **Parts are named by their range alone**: "0 to 9", "10 to 19", "20 to
  99", "100 to 999", "Thousands and millions", "A billion and over". The
  "Parts" heading is gone. Where a part's name stands on its own — the
  part's own screen, an entry in a module's card list, the list of word
  sets to add to a module — it reads "Numbers · 0 to 9".

**Inside one part**

- **An explanation shared by several numbers is said once**, above them,
  in place of once per number.
- **A number with exactly two forms is one row**: its figure, then its two
  boxes side by side under column headings.
- A number with one form (0) or three (1 and 2) keeps a box of its own
  with its forms stacked full width, each labelled.
- Once a word is typed, its transliteration box and Record button appear
  under it, as before. In a row they sit under each box, in the same
  column, so a filled row is taller than the empty rows in the pictures.
- The screen still opens with Modules.

The learner's side is unchanged, except that a numbers card is named
"Numbers · 0 to 9" where it was "Numbers 0 to 9".

**Trade-offs:** quality advice is one press further, and its words a
second press; a new card inside a module is two presses; the boxes in a
row are about half the width they were.

**To check by hand:** on a real phone, typing Arabic into the half-width
boxes with the phone's own keyboard and with the on-screen keys, and how
the green glow looks.

## 0.735 — 27 November 2026

**Simpler Sort and Filter panels, a course's Exercises tab, and a card's
Basic tab while it is written**, as chosen on the page of mock-ups.

**The Sort panel** (every list that has one)

- **"Sort by" is a list of rows** with a mark on the chosen one. **"Order"
  is one two-part switch** under it, full width, in ordinary letters. Apply
  stays: the list does not move until it is pressed.

**The Filter panel** (every list that has one)

- **Every group is full width**, one under another. Its choices are
  rounded chips in ordinary letters that wrap as they need. Kind is chips
  too.
- **There is no "Any" chip.** Nothing lit in a group means it narrows
  nothing. Tap a chip to filter; tap it again to stop. Only filters that
  are on are green.

**The Filter button**

- **Its picture is a funnel**, wherever there is a Filter button. While
  filters are on it is **green** with the count (it was gold), the same
  green as a lit chip.

**Course › Exercises**

- **The translation choice is four rows**, each with its explanation always
  showing and a mark on the chosen one. No translation now reads "No
  English: only pictures, sound and the language itself."
- **Under With, Little or No translation**, a label "What this asks" sits
  over the four groups ("What it means", "Which word it is", "Write it from
  a cue", "Write it from its meaning"), each a row with its count ("9 of 15
  on"). Tap a group to read its exercises, each with a tick, a dash, or
  "Where needed".
- **Under Custom** everything is open, as before, and each exercise has
  **one sliding switch** instead of the OFF / ON pair. The group headings
  are small capital labels with their counts.

**A card's Basic tab, while writing it**

- **"Build an advanced card"** has one line under it: "For several forms, a
  sentence with blanks, a verb table or a conversation."
- **The bare + beside "Arabic" and "English" is gone.** Once a box has
  something in it, a worded link appears under it: "+ Another way to write
  it" for the word, "+ Another accepted answer" for the English.
- **Description is one row**, "Optional. Adds two kinds of exercise.", with
  **Add**. Add opens the two boxes as before. A card that has a description
  opens with them showing.
- Card name is unchanged: required, and first. A card being read is
  unchanged.

**Trade-offs**

- The Sort panel is a little taller.
- A teacher has to learn that tapping a lit chip turns it off.
- A second accepted answer cannot be added until the first is typed.
- Description is one press further.
- The OFF / ON pair was used only on the course's Exercises tab, so the
  sliding switch changes that tab alone.

**To check by hand**

- On a real phone: that the Filter panel scrolls smoothly with its Show
  button in view, and that the sliding switches are easy to hit.

## 0.734 — 27 November 2026

**Two tidy-ups on the teacher screens.**

- **Numbers:** the line between the introduction and Parts sat right on
  the last line of the introduction. It now has the same room above it as
  the line under the screen's title. Check a number gets the same room
  above The number.
- **A module's screen:** the three dots at the top right are the dots
  alone, with no outline round them, as on a module's tile. They stay that
  way while their panel is open.

## 0.733 — 27 November 2026

**A simpler Home, New module panel and Cards list for teachers.**

**Teaching › Home**

- The "Join a course as a teacher" section is gone. A dashed **Join another
  course** button sits at the end of My courses and opens a panel from the
  foot of the screen with the code box. A teacher with no course yet sees a
  box saying so, with a **Join a course** button that opens the same panel.
- When there is nothing to do, To do is a slim band: the same dashed box
  and cup on one row, about a third of the height it was. With something to
  do it looks as before.
- **Search courses** shows only with more than five courses.

**The New module panel**

- Each kind has a picture and a new description:
  - **Deck:** "Cards on one topic, independent of your other decks."
  - **Unit:** "One lesson on a course's path. Each unit builds on the ones
    before it, so students do them in order."
  - **Personal set:** "For words that are different for each student, like
    My family. Students answer about your pictures once, then practise
    their own words."

**Teaching › Material › Cards, and the cards inside a module**

- Two tiles a row on a phone, all the same height: the word on one line and
  the meaning on one line, cut with … when too long. Thinner outlines, more
  room. The three dots stay on each tile.
- A card with no English shows its transliteration in italics in the
  meaning's place; with none, "Picture" or "Recording" with a small symbol;
  with neither, nothing.
- The badge for a card students cannot fully see yet (Draft, Ready for
  review, Changes in draft, Changes ready for review, Recording missing)
  stays on the tile, at its foot. Published cards show none.
- On a phone the second view is a **list**, not a table: one card a row
  with its meaning, and under it its modules, its kind when it is not a
  plain word, and the same badge. A tablet or computer keeps the full
  table.

The learner's side is unchanged.

**Trade-offs:** the join code box is one press away; six to eight cards
show per phone screen where twelve did; on a phone, sorting is done from
the Sort control, since the list has no column headings.

**To check by hand:** on a real phone, that the join panel stays above the
keyboard, and that pressing and holding a tile or a list row still starts
selecting.

## 0.732 — 27 November 2026

**Simpler teacher screens.** A module, the word sets and a card being read
each ask less of the eye, as chosen on the page of mock-ups.

**A module's screen**

- **Its name is the heading**, with a small pencil beside it. Tap the
  pencil and the name becomes a box with Save and Cancel, right there.
- **Three dots at the top right** hold Export and Delete. Delete still asks
  first.
- **The card list is on the module's own screen**: the green + for a new
  card, Add existing cards, Select (in the list's three dots) and Import.
  The separate "Manage cards" screen and the Edit button are gone.
- **The language and the number of cards are on one line** under the name,
  and "Made by … · last changed by …" is at the foot of the screen.

**Word sets**

- **Numbers**: the screen is called "Numbers · (language)", like its tile,
  and opens with two lines instead of a paragraph. Each part says one plain
  thing — "Ready", "10 words still to write" or "Needs Numbers 0 to 9
  first". The next part worth writing is marked **Start here**, and parts
  that cannot work yet are drawn fainter (they still open). The section at
  the foot is called "Fix a number".
- **Pronouns**: each pronoun shows its word, its transliteration and
  Record. Its English is one line with **Change**, which opens the three
  English boxes. The long introduction is one sentence; **How sentences use
  them** opens a panel from the foot of the screen.
- **The tiles on the Word sets tab** say "Not started" instead of "0 of 11
  ranges written", and "not in a module yet".

**A card, before Edit**

- **The card is shown as a card**: the word large, how it is said and what
  it means. Under it, its modules, and a short "to improve" list where
  there is something to improve (for now: a word written without its
  vowel marks), with a button that turns the screen to editing.
- **The red stars, the "Build an advanced card" tick-box and the "This
  card" heading show only after Edit.** Export is behind three dots on the
  card. A word that is only its spelling, its sound and its meaning no
  longer repeats itself in a Content section under the card; one with a
  recording, a picture or a second answer keeps that section. An empty
  Description is not shown.
- **On the Exercises tab** the exercise tiles are exactly as they were.
  "What is practised" is one row per form saying in words where it comes
  up ("On its own and in sentences", "In sentences only", "Not
  practised"); the tick-boxes come back after Edit.
- **Editing a card looks exactly as it did.**

**Trade-offs**

- Renaming, exporting and deleting a module are each one press further
  away.
- A card being read no longer looks like the card being edited.
- The line "Students choose and write this word" from the mock-up is not
  shown: it belongs to the Description, which shows only when one is
  written. The card's first tab keeps its name, "Basic".

**To check by hand**

- On a real phone: that the pencil and the three dots are easy to hit, and
  the Pronouns screen with the keyboard open.

## 0.731 — 27 November 2026

**Modules has the line Cards has.** Teaching › Material › Modules now shows
the same quiet line under its bar: how many modules there are, and the
order they are in, which you tap to change.

- **Three orders:** Added (oldest or newest first), Changed (newest or
  oldest changes first) and Name (A to Z or Z to A). Like on Cards, a new
  order waits for Apply.
- **It starts as before:** oldest added first, the order the tab has always
  had.

## 0.730 — 27 November 2026

**The app opens on older iPhones and iPads.** On Safari older than 16.4
(an iPhone or iPad on iOS 16.3 or earlier, or a Mac not updated since
early 2023) the app showed a blank page and nothing else. It now starts
there. On the oldest of them, iOS 15 and before, some of the app's look
may still be missing; that has not been seen on a real device.

**Sounds come back after an interruption on an iPhone.** After a phone
call, Siri, or the app being left in the background, the sounds for a
right or wrong answer could stay silent until the app was closed and
opened again. They now come back with the next answer. To be checked on a
real iPhone: it cannot be made to happen on a computer.

Both came out of a check of the whole app in Safari's own engine
(`docs/AUDIT-safari-ios.md`). Practising, the tabs and the teacher's card
screens ran in it without a fault, in a private window too.

## 0.729 — 27 November 2026

**Every module says what kind it is, by its name.** In Teaching › Material
› Modules, each tile now has a small outlined badge right after the
module's name: **Deck**, **Unit** or **Personal set**. The words "Unit"
and "Personal set" are gone from the line under the name, which now says
only what needs looking at, who can see the module, and its score. On a
phone, a long name pushes the badge onto the next line. Other lists of
modules, such as a course's, are unchanged for now.


## 0.728 — 27 November 2026

**A simpler bar above every list.** Teaching › Material › Cards had two
rows of controls over its cards; now it has one, and every list in the app
that uses the same bar changes with it.

- **One row:** a green **+** for a new card, the search box, **Filter** and
  three dots. On a phone the + is the button on its own; on a wider screen
  it still says New card.
- **A quiet line under it** says how many cards there are and the order
  they are in ("14 cards · Newest changes"), with the grid/table switch at
  its end. Tap the order to change it.
- **Sort and Filter open in the panel from the foot of the screen**, like
  every other menu, instead of pushing the list down.
- **Filters take effect as you tick them.** The panel's button counts along
  ("Show 5 cards") and just closes it.
- **Sorting waits for Apply.** Close the Sort panel any other way and the
  order stays as it was. The order's words now fit what is being sorted:
  "Newest first" for dates, "With first" for recordings, "Most first" for
  forms.
- **While the list is filtered**, the line reads "5 of 14" with **Clear**,
  and each filter that is on is a chip in a row you can swipe sideways. Tap
  a chip's cross to take just that filter off.
- **Select is in the three dots.** On a list where it would be the only
  thing there, such as People, it is its own button. On a phone or tablet,
  **pressing and holding a card** also starts selecting, with that card
  ticked.
- **While selecting**, the search box and Filter stay, so you can narrow the
  list and tick what is left; ticks survive a search. A cross ends it, and
  the line says "3 selected" with Select all.
- **One Actions button** at the foot replaces the tray of seven buttons. It
  opens a panel listing every action, each with its own picture, Delete
  last. Delete still asks first.
- Inside a module, **Add existing cards** says "to this deck" (or unit, or
  personal set) where there is room.

Trade-offs: Select and Import are one press further away; New card is an
icon on a phone; a new order needs Apply; each bulk action is one press
further.

To check by hand: on an iPhone and on Android, that holding a card starts
selecting without the phone's own text-selection or link menu appearing;
that the Filter panel scrolls smoothly with its button in view, including
with the keyboard open after searching; that the row of chips swipes
sideways without moving the page; and that the bar at the foot clears the
phone's home indicator.
## 0.727 — 27 November 2026

**An empty course offers one button, not two.** In a course's Modules
section, with no modules in it yet:

- If you already have modules, the box offers only **Add a module**, a
  green button like every other empty box's. Its list now starts with
  **Create a new module**.
- If you have none, it offers only **Create a module**.

**Create a new module** asks what kind, as New module does. The new module
is put in the course and opens, ready for cards. The same row is in the list
behind **Another module** once the course has modules.

## 0.726 — 27 November 2026

**A module's courses change as you tap.** Opening a module in Teaching ›
Material, the **Add this deck to a course** button under Courses is there
straight away. Adding a course or taking one out saves at once, as it does
from a course's screen; you no longer have to tap Edit first, or Save
after. While editing, the same buttons save at once too, and Save keeps
what they did.

**Copy student code on People.** A course's People tab, with no students
yet, has a **Copy student code** button instead of sending you to the
Course tab to find the code.

**Admin's empty Modules tab says where modules come from.** It now reads
"No modules yet. Teachers make them in Teaching › Material, then add them
to a course so students can see them."

## 0.725 — 27 November 2026

**Each tab in Material says what it holds, in one short line.** In
Teaching › Material, the three tabs now open with matching sentences:

- Modules: "A module is a group of cards. Add it to a course to teach it."
- Cards: "A card is something students learn: a word, sentence,
  conversation or text. Add it to a module to teach it." Cards had no line
  before.
- Word sets: "A word set is a ready-made group of cards taught together,
  like numbers. Fill it in once per language, then add it to a module."

That any teacher in the space can edit a word set is no longer said on the
Word sets tab; it is said at the top of the set itself, once it is open.
Leftover wording from My space, which nobody could reach any more, is gone
from the code.

## 0.724 — 27 November 2026

**An empty course offers Create a module.** In Teaching › Home › My
courses, a course with no modules yet now has a **Create a module** button
in its Modules section, as To do does. It asks what kind of module, as New
module does; a deck or personal set is put in the course, a unit starts on
the course's path, and the new module opens. Where you already have modules
elsewhere, **Add a module to this course** sits beside it as before.

## 0.723 — 27 November 2026

**Material no longer opens with an explanation.** The sentence at the top
of Teaching's Material page, about whose modules are listed and when
students see them, is gone; the page starts with its Modules and Cards
tabs.

## 0.722 — 27 November 2026

**New module asks what kind again.** In Teaching › Material, New module
opens a sheet with **Deck**, **Unit** and, where personal sets are switched
on, **Personal set**, as it did before 0.710. The same sheet opens from
**Create a module** in To do on Home; there a unit starts in that course,
and a deck or personal set is put in it. The sheet says the kind can't be
changed once the module is made, which is still true. "New personal set" is
no longer in the three dots beside New module, since the sheet has it. A
unit can still be made from a course's Path too.

## 0.721 — 27 November 2026

**To do no longer lists a course's cards that don't reach students yet.**
The line "257 cards in Ahalan Arabi don't reach students yet: 1 draft, 255
waiting for review, …" is gone from To do on Home. It mixed three jobs with
three different fixes, and a single draft kept on purpose stopped To do from
ever saying you're all caught up. The same line is still on the course's own
screen, with Show the cards, and each module still says it of itself.

**Trade-off:** Home no longer warns that a course's students are missing
cards; you see it when you open the course.

## 0.720 — 27 November 2026

**A module's score is now a few words at the end of the line under its
name, and the three dots lose their box.** In Teaching › Material ›
Modules:

- The score ring left of the name is gone. The score is the last thing on
  the line under the name: "Available to students in the course Arabic 101
  · score: 38". A module with nothing to score yet still shows no score.
- The three dots on the right of a module's tile have no outline, just the
  dots, as a card tile's are since 0.717. They are as easy to tap as
  before.

Trade-off: the score no longer stands in one column down the list, and it
is plain grey text rather than coloured.

## 0.719 — 27 November 2026

**My space is gone, and what was in it is deleted.** Teaching no longer
has a My space tab for anyone: the bar is Home, Material and You. Every
module and card still in a teacher's My space, in every school, is deleted
when this release goes live, and again at each later update, so anything a
phone on an older version still makes there goes too. Nothing in Material
is touched.

**Trade-off:** this cannot be undone. A teacher who kept drafts in My space
loses them, along with their own practice on them.

## 0.718 — 27 November 2026

**The card table fits a desktop page, and its three dots have no border.**
In the card table, a card's modules wrap onto two lines rather than
widening the table, so even with a long sentence in the first column the
whole table, Status included, fits the page on a desktop. The three dots
at the end of each row have no border, as on the tiles.

On a phone the table still scrolls sideways: only Card and Meaning fit.

## 0.717 — 27 November 2026

**Card tiles and the card table, tidied.**

- On a teacher's card tile, the three dots are in the top right corner,
  with no border, rather than on a line of their own at the foot.
- The table's first column is headed **Card** rather than Word, since a
  sentence or a scene is in it as often as a word. What it shows is cut
  after 20 characters, with "…", so a long sentence no longer makes the
  column wide; hover over it to read the whole thing. The same goes for a
  learner's table.

## 0.716 — 27 November 2026

**The card status panel no longer opens with a "Now: …" line.** Under
"Card status" it repeated the status the card already has, which the panel
shows anyway with a tick beside it. The line is gone; the choices are the
same as before.

## 0.715 — 27 November 2026

**A module's tile is tidier: its score on the left, who can see it right
under its name.** In Teaching › Material › Modules (and in My space, while
you still have one):

- The quality score's ring sits left of the module's name instead of out
  on the right beside the three dots, so the scores of a list stand in one
  column you can run your eye down. A module with no score yet keeps the
  ring's room empty, so every name in the list starts in the same place.
- The thin rule across the foot of the tile is gone, and the line saying
  who can see it ("Available to students in the course …", "Not in a course
  yet") sits straight under the name.
- When a module is a unit, has cards to review or is a personal set, that
  is said on the same line, first: "Unit · Available to students in the
  course Arabic 101".

The rule is gone from every tile that had one, too: courses, the modules
list in Admin, and the rest.

## 0.714 — 27 November 2026

**The card lists are simpler.**

- **Two views instead of four**, in every card list: Teaching › Material ›
  Cards, inside a module, and a learner's own cards. The view button now
  switches between a grid and a table. The large grid and the one-line-per-card list are gone;
  a list left on either opens at the nearest of the two (the large grid at
  the grid, the list at the table).
- **A teacher's card tile is just the card.** Its Edit and Delete buttons (Edit and Remove
  inside a module) are behind three dots, as on a module's tile. Tapping
  the card still opens it. The date is off the tile; Sort still orders by
  it.
- **A teacher's table has five columns:** Word, Meaning, Kind, Modules and Status,
  so it fits a desktop and reads on a phone. Status is last, and also says
  when a recording is missing. Transliteration, subtype, recording, review
  and the two dates are no longer columns; Filter and Sort still reach
  them.
- **The line "A card is one thing to learn…" is gone from above the list.**
  With no cards yet, the empty list still says what a card is.

Trade-off: editing or deleting from the list is one more tap.

## 0.713 — 27 November 2026

**Numbers and pronouns belong to the school, one set per language.**
Teaching › Material › Word sets now shows one Numbers and one Pronouns for
each language. Any teacher of the school can open and correct them, and
every course uses them. There is no longer a list of sets by teacher, no
Share step for numbers written in Material, and no "Numbers from / Pronouns
from" choice on a course's page. Where two teachers had each written a set,
the one written first is now the school's.

**Trade-off:** in a course that had chosen the other teacher's pronouns,
students now get the school's pronoun cards, so their progress on the old
pronoun cards does not carry over. The other teacher's set is not deleted.

To check by hand: in a school where two teachers wrote pronouns, open a
course as a student and check each pronoun comes once.

## 0.712 — 27 November 2026

**My space is being retired from Teaching.** Teachers now make everything in
Material. If you have nothing in My space, its tab is gone and the bar is
Home, Material and You. If you still have modules or cards there, the tab
stays so you can move, copy, export or delete them, but nothing new can be
made in it; the tab disappears once it is empty. Nothing is deleted or moved
for you. Material's first line now says what it actually lists: your
modules and those of the courses you teach. Trade-off: there is no longer a
private place to draft. A card that is a Draft is still hidden from
students, and a module in no course is still seen and changed only by the
person who made it and administrators.

## 0.711 — 27 November 2026

**Cards and modules say who made them and who last changed them.** A card's
page and a module's page now carry one line, for example "Made by Tala ·
last changed by Rana, Nov 26". Who may change what has not moved: the person
who made it, an administrator, and any teacher of a course it is in. When
someone else tries, the message now says exactly that. Cards and modules
changed before this release show the date of the last change but not who
made the change.

## 0.710 — 27 November 2026

**New module is one step.** In Teaching › Material, New module now goes
straight to naming a deck. It no longer asks "Deck or Unit?" with a warning
that the choice can't be changed. Units are made where they are used: open a
course, then Path, then New unit. Where personal sets are switched on, "New
personal set" is in the three-dot menu beside New module.

## 0.709 — 27 November 2026

**A module's quality score waits until there is something to score.** A
new module of plain words no longer shows a score. The score appears, on the
module's tile and on its page, once the module has at least one sentence or
one recording. A low score is now shown in a neutral colour, never red. The
line above the score now says why it favours sentences: "Words stick better
when students meet them in sentences." The scoring rules themselves have not
changed. Trade-off: a teacher with a words-only module sees no tips until
they add a first recording or sentence.

## 0.708 — 27 November 2026

**A course's Exercises tab fits on one screen.** It now shows the four
choices (With translation, Little translation, No translation, Custom) and
one line saying what the chosen one does. The long list of individual
switches appears only when Custom is chosen. Nothing about what students
are asked has changed. Trade-off: to switch a single exercise off, a teacher
now chooses Custom first; switches set earlier still apply, and the tab says
how many are off.

## 0.707 — 27 November 2026

**A course lists its people by name.** The People tab now shows each
teacher's and student's name, with their handle beneath it. It used to show
handles only.

**A course's modules come first.** On the Course tab, Modules now sits
directly under the course's name, above the join code and the path.

## 0.706 — 27 November 2026

**A teacher's first screen is Teaching.** Signing in on a new device as
someone who teaches a course now opens Teaching straight away. It used to
open Learning the first time, with "Ask your teacher for a course code".
Learning is still one tap away on the switch at the top.

To check by hand: a teacher's very first sign-in from a real invitation, on
a phone.

## 0.705 — 27 November 2026

**Progress shows three groups.** The seven tiles of "The ladder" are now
three: Learning, Almost there and Learnt, under one bar that shows the share
of each. Tap a group to see its cards. The four levels are still shown on
each card's own page. Trade-off: a student no longer sees at a glance how
many cards sit on each level.

To check by hand: the three groups and the bar on a small phone screen.

## 0.704 — 27 November 2026

**A student's card page is shorter.** Tapping a card now shows the word, how
it sounds, what it means, and one line of progress with a four-step bar. The
sections written for teachers ("What it is", "Reference") are no longer
shown to students. The explanation of levels now matches how the app works:
answer right twice in a row to move up a level. "High priority" is now
called "Practise this first" on this page and is explained in one sentence.
Teachers' screens are unchanged.

## 0.703 — 27 November 2026

**The line at the end of a session is in plain words.** A session with no
mistakes now says "All correct. These words will come back less often now."
in place of "Clean run. Every gap just got longer." The other end-of-session
lines are reworded the same way.

## 0.702 — 27 November 2026

**A card's words no longer look like headings when you are only reading
it.** Opened without Edit, a card showed its name, its word and its English
in the same dark, bold, large type as the headings above them, so "This
card" over "house" read as two headings in a row. The words are now a
little smaller and at an ordinary weight; the headings are as they were.

- Editing a card is unchanged: there the words were already in boxes and
  smaller than the headings.
- A module's own screen was checked and did not have the problem.

To check by hand: on a phone, that the words still read comfortably at the
new size, the Arabic above all.

## 0.701 — 27 November 2026

**A module's tile no longer counts the cards that don't reach students.**
In Teaching › Material › Modules, the red "1 not reaching students" line is
off the tile. Open the module and it is still there, with the reasons: how
many are drafts, waiting for review, or need their number words written.
To do on Home still says it for each course too.

## 0.700 — 27 November 2026

**The current tab is grey again.** The green look from 0.699 is undone: the
tab you are on is back to a raised grey box with a dark grey outline, its
name in the ordinary text colour and its icon in green. The rest of 0.699
stays: names in ordinary lettering at the size of the bar's, and the track's
edge as thick as everything around it.

## 0.699 — 27 November 2026

**Tabs inside a page now look like the rest of the app.** The tabs at the
top of a page or a card — Modules / Cards / Word sets in Material, Basic /
Exercises on a card, and every other set — mark the one you are on in green,
as the bar at the foot of the window and the rest of the app mark what is
chosen, rather than with a grey box and a dark grey outline.

- The current tab has a green outline and a green name on a faint green
  tint. It is still lighter than a Settings switch's solid green, so a tab
  and a setting don't look like the same control.
- Tab names are written in ordinary lettering at the size of the bar's
  names, instead of small spaced capitals. On a narrow phone with four tabs
  they shrink to fit.
- The track around the tabs has the same edge as every card, button and box
  near it.

## 0.698 — 27 November 2026

**Signing up asks for less.** The screen after you choose your name now
shows your sign-in key, one Copy button and one line about keeping it safe.
The sign-in link and your handle are no longer repeated there; both are in
Settings. The tick-box is gone: the button works straight away.

To check by hand: on a phone, that the password manager still offers to
save the key when the button is pressed.

## 0.697 — 27 November 2026

**A word can have a description, in the language itself.** A word or phrase
card has a new Description box: on the Basic tab of a basic card, and on the
Advanced tab of an advanced one (ticking "Build an advanced card" carries it
across). Write a few words saying what the word is, without the word and
without English: المكان اللي بنعيش فيه for بيت. Underneath, an optional
English translation of the description. Sentences and scenes don't have one.

- If the description uses the word itself, a line under it says it gives the
  answer away. It can still be saved.
- On a card with more than one form, such as a verb's table or a noun's
  plural, the description is kept but not used in exercises, and the editor
  says so.
- Changing a description is a change like any other: students keep the
  published card until the change is published.

**Two new exercises use it.** *Description → choose*: the description is
shown and the student picks the word out of four. It stands with the other
"which word is it" exercises, on the second level. *Description → Arabic*
(or Vietnamese): the student writes the word, at the top level beside
English → Arabic. In both, the ? button shows the description's English, if
there is one and the course shows English, and taking it costs nothing. In
a course set to No translation, a description counts as teaching the word,
so a word with one is still asked.

To check on a phone: how a long description wraps above the four choices,
and with the keyboard open on the writing exercise.

## 0.696 — 27 November 2026

**One teacher's word set per course.** When two teachers had each written
the pronouns (or the numbers) and both sets reached one course, its
students were sent two of every pronoun, or two words for every number.
Now each course uses one teacher's set of each kind.

- **Choose on the course.** A course's page has a new **Word sets**
  section with **Numbers from** and **Pronouns from**. Any teacher of the
  course picks whose set its students get, whichever modules hold it.
- **Until someone chooses**, a course uses the set that was written first
  among those reaching it. Where more than one teacher's set reaches it,
  the section says so and names whose students are getting.
- **Material lists every teacher's shared sets.** Teaching › Material ›
  Word sets shows your own sets first, then **Shared by other
  teachers**, one tile each, such as "Pronouns · Rana". Any teacher can
  open a shared set and edit it; a pronoun added to someone else's set
  stays part of their set.
- **Share from My space.** Teaching › My space › Word sets has
  **Share with** *your space* under each set. Pronouns go in as a copy,
  and sharing again brings that copy up to date. Numbers are not copied:
  they stay one set, so an edit made in the space changes your own numbers
  too. Pronouns written in Material are the space's already. Numbers used
  by a module of the space count as shared.
- **"Numbers from" has left the module's screen.** Whose numbers a module
  uses is now the course's choice.

**Trade-offs:** switching a course to another teacher's pronouns gives its
students new pronoun cards, so their progress on the old ones does not
carry over. A module used by two courses takes the choice of the first of
them that a student is in.

To check by hand: on a phone, with two teachers whose pronouns are both on
one course, open the course as a student and check each pronoun comes
once; then choose the other teacher on the course page and check the
student gets theirs after a refresh.

## 0.695 — 27 November 2026

**To do helps you get a course started.** In Teaching › Home:

- **A course with no modules** shows "*Arabic 101* has no modules yet.
  Create one so your students have something to practise." **Create a
  module** opens the new-module screen, and the module you save is put in
  that course, in the course's language.
- **A course whose modules have no cards** shows "*Lesson 1* in
  *Arabic 101* has no cards yet. Add some so your students have something
  to practise." **Add cards** opens the module, where you can make a new
  card, add ones you already have, or import.
- These come first in To do and count towards the number on Home.
- **To do is hidden until you have a course** to teach.

## 0.694 — 27 November 2026

**Courses opens again for students.** Learning › You › Courses showed
"Something broke" (reading 'filter') for anyone in a course, since 0.687
renamed decks to modules in the code: the Courses screen was still being
handed its modules under the old name and got none. It now gets them, and
each course counts its modules again. The type check now covers the props
of every screen that loads on demand, so a rename missed on one side
fails the build instead of the screen; it found one more such slip, in
claiming super admin from Settings, which is mended too.

## 0.693 — 27 November 2026

**Teaching opens on Home, with To do at the top.** The first tab in
Teaching is called Home (it was Courses). Above your courses, **To do**
lists everything waiting on you, each with a button that takes you
straight to it:

- recordings that are missing, so students can't hear a card;
- sentence cards waiting for you to review their sentences;
- imported cards students won't see until you publish them;
- courses with cards that don't reach students yet, and why;
- cards with more than one meaning on them.

The number of things waiting shows on Home's button in the bar, so you
can see it from Material or My space too. When nothing is waiting, To do
says "You're all caught up. Your students have everything they need.",
under a small drawing of a cup of tea in the logo's colours.

To do is about what students get, so it covers the space's material,
not My space.

**Fewer banners.** Missing recordings and imported cards waiting for
review are no longer bands across the top of every Teaching screen, and
the lines about sentences waiting for review and cards with more than one
meaning are no longer above the Cards list. They are all in To do. The
Review filter on Cards still finds the sentences waiting.

**A course has three tabs: Course, People and Exercises.** In
Teaching › Home, open a course:

- **Course** has its name, language, student code, path and modules;
- **People** has its teachers and students;
- **Exercises** has how much English, and which exercises students are
  asked.

The tabs look like the ones in Material. Each course opens on Course.

**Two lines are gone.** "Open a course to see its modules, its people and
its student code." in Teaching, and "Open a course to see its modules." on
a learner's Courses.

Trade-off: a teacher who has just imported cards no longer sees a banner
on the Cards tab; the count on Home's button says it instead.

## 0.692 — 27 November 2026

**Admin › Modules tiles use the three dots too.** Each module's Delete
button there has moved behind three dots that open the same panel as in
Material, headed with the module's name. Delete still asks first.

## 0.691 — 26 November 2026

**A card's status and "Filter by who made it" open the same panel too.**
The status button on a card (Published, Draft, Ready for review…) and the
"Filter by who made it" button in Admin › Modules now open the panel the
three dots open, instead of a small list hanging from the button. The
current choice is edged in colour and ticked. Unpublish and Discard changes
are in red and still ask first. Each person in the filter shows how many
modules they made. The menu behind your initials is unchanged.

## 0.690 — 26 November 2026

**Three dots open the same panel everywhere.** The three dots on a module's
tile and beside New in a list now open the panel a saved session's dots
open on Focused training: up from the bottom of the screen on a phone, in
the middle of a wide one, headed with the module's name (or the list's), and
a large row for each action. They used to open a small menu hanging from the
dots, which on a phone could run under the bar at the foot of the screen.
Tap the cross, tap outside the panel or press Escape to close it.

## 0.689 — 26 November 2026

**Module tiles are simpler.** In Teaching › Material › Modules and
My space › Modules:

- A module's quality is now a number in a ring that fills as far round as
  the score goes, in the score's colour, on the right of the tile. A module
  with nothing to score yet shows an empty ring with a dash.
- Export, Delete and, in My space, Copy and Move to the space are in a menu
  behind three dots beside the ring. The dots don't open the module, and
  Delete still asks first.
- The language and the number of cards are no longer on the tile. Whether
  it is a unit, what is waiting for review, cards reaching no students and
  missing recordings are still said under the title.

**Lists have their search on a line of its own.** Everywhere a list can be
searched, the search box has its own row, with Select, Sort and Filter after
it as icons (hold or hover to see their names; Sort and Filter still show a
count while they narrow the list). Import moved into a menu behind three dots
beside New. While a list is empty, its welcome panel keeps its own Import
button.

**Word sets have their own tab.** Material and My space now have three
tabs: Modules, Cards and Word sets. The Word sets tab lists numbers and
pronouns where the Cards tab used to have a row leading to them. It is left
out where no language you teach has a word set.

**The line describing Material and My space is above the tabs,** and says
more plainly who sees what:

- Material: "Shared with all of *your space*'s teachers. Students see a
  module once it's in a course."
- My space: "Only you can see these. When one is ready, copy or move it to
  *your space*."

Trade-off: Export, Delete and Import each take one more tap.

## 0.688 — 26 November 2026

**A unit can be placed and published from its own screen, in every course
it is on.** In Teaching › Material › Modules, open a unit and you'll find,
for each course whose path holds it:

- its place, such as "Unit 2 of 5 · Published", and "Open for the class"
  when it is;
- **Move earlier** and **Move later**, to change its place on that path;
- **Open for the class** (or **Close for the class**) once it is
  published there;
- that course's checklist and **Publish unit**, as before.

Before, the unit's screen showed only one course, and moving or opening a
unit could only be done from the course's page. The course page's Path
section is unchanged.

**Units are labelled in the Modules list.** A unit's tile now starts with
"Unit", so it can be told apart from a deck at a glance. Its place on each
path is on its own screen, not in the list.

**Trade-off:** there is still no single screen in Material that shows a
whole path in order; for that, open the course.

To check by hand: on a phone, open a unit that is on two courses' paths
and check each course has its own place, buttons and checklist; move it
and check the course's Path section shows the new order.

## 0.687 — 26 November 2026

**Nothing changes for people using the app.** Inside the code, decks,
units and personal sets are now called modules too, to match what the
screens have said since 0.686. Saved work, backups and anything waiting
to be sent from a phone keep their old names behind the scenes, so
nothing stored had to be converted and nothing needs checking by hand.

## 0.686 — 26 November 2026

**Decks, units and personal sets are now called modules.** A module is
anything a teacher gives a course to learn from: a deck of cards, a unit on
a course's path, or a personal set. The word is used wherever the app means
any of the three:

- **Teaching:** the Decks tab under Material and under My space is now
  **Modules**, and so is the one in Admin. The button is **New module**,
  and it asks "What kind of module?": **Deck** (which used to be called
  "Regular deck"), **Unit**, and **Personal set** where personal sets are
  switched on for the space. A
  course's screen lists its **Modules** beside its Path. A card says which
  modules it is in, and the card filter and card list use the same word.
  Importing, exporting, backups, handing over a space and the warnings
  about locked or deleted material all say "module" too.
- **On a module's own screen, the app names its kind.** A unit's screen
  says "This unit", "Edit unit" and "Delete unit". A personal set's says
  "This personal set" and "Personal set name". A deck's screen still says
  "Deck". The quality score is "Deck quality", "Unit quality" or
  "Personal set quality" to match, and just "Quality" in a list.
- **Students:** Progress shows **Modules**, Set a goal asks for **Modules to
  target**, Build a session offers **Choose modules**, and the help text
  explains what a module is.

Nothing about how anything works has changed: the same decks, units and
sets, in the same courses, with the same cards and progress.

To check by hand: on a phone, the search box under Material › Modules is
narrower than its words, so it reads "Search module" with the last letter
cut off, as it would for any longer word.

## 0.685 — 26 November 2026

**Every set of tabs inside a page now looks and works the same.** They all
take the look the card screen's tabs had: one full-width bar shared
equally, the current tab raised. That covers Decks / Cards in Material and
My space, All / By space in Super admin's People, the sentence review on a
card, choosing a blank in Narrow a blank, and Card reports / Feedback in
Super admin's Reports. The last three are now real tabs, so a screen
reader calls them tabs rather than switches. The sentence review keeps the
count under each tab's name; no other tabs gained one.

**Admin's Flags tab is now called Reports,** the same name Super admin uses,
and the search box on the reports list says "Search reports".

**Trade-off:** tabs in a page now look closer to the settings switches
around them; the raised tab, its outline and the icons are what set them
apart.

On the narrowest phones the tab names get a little smaller rather than
breaking in the middle of a word.

Still to check by hand: on a real phone, the sentence review's four tabs
and the card screen's tabs, in light and dark.

## 0.684 — 26 November 2026

**Switching personal sets off now hides the ones already made.** While
Personal sets is off for a space, its existing sets disappear for teachers
and students: they're not in the teacher's decks, and students aren't sent
them or asked about them. The word lists a set uses are ordinary decks and
stay. Nothing is deleted. Switch it back on and the sets return as they
were, with each student's answers and practice.

**Trade-off:** every space started with Personal sets off in 0.683, so any
space that already had sets has them hidden now, until you switch it on.
And a student's practice on a hidden set is kept for 180 days, as it is for
any card taken out of a course; a set left off for longer comes back
without it.

Still to check by hand: in a space that has a personal set, switch it off
and on and see it go and come back, for a teacher and a student.

## 0.683 — 26 November 2026

**Personal sets are off in every space until you switch them on.** In
Super admin → Spaces, each space now has a Features section with Personal
sets, Off or On. Only the super admin can change it. While it's off,
teachers in that space aren't offered Personal set when they make a new
deck; they see Regular deck and Unit only.

**Trade-off:** this starts off everywhere, including spaces where teachers
have already made personal sets. Those sets keep working for students, and
teachers can still edit them or turn them back into ordinary decks; only
making a new one needs the switch on.

**The New deck sheet is spaced properly.** Regular deck, Unit and Personal
set had no gap between them; they're now spaced like every other list of
tiles.

Still to check by hand: the new switch in Super admin → Spaces on a real
phone, and that a teacher sees Personal set appear after it's switched on
(they may need to reload the app).

## 0.682 — 26 November 2026

**Import sits in the empty box.** In Teaching › Material, when there are no
decks yet, Import is now an icon-only button beside New deck, in the "No
decks yet" box, instead of standing alone above it. The same goes for
Cards with no cards yet, beside New card, and for a deck with no cards on
Manage cards, beside New card and Add existing cards. Once there is
something in the list, Import goes back to its usual place beside search.

Still to check by hand: the three empty screens on a real phone, in light
and dark.

## 0.681 — 26 November 2026

**Prep mode is now Set a goal, and Focused training's buttons are two pairs.**

- **Set a goal** replaces Prep mode on Focused training, and on its own
  screen. Once a goal is set, both say **Your goal** instead, with where it
  stands under the button as before.
- The wording follows: the screen asks "What are you working towards?",
  saves with **Start working towards it**, and deletes with "Delete this
  goal". The line under the button says "Working towards Paris trip · 12
  days left", or "Paris trip has come — edit the goal or delete it." The
  notes after saving or deleting say "Goal set: Paris trip" and "Goal
  cleared".
- **On Home, the button while a goal is set says "Practice for Paris
  trip"** (it was "Prep for …").
- **Build a session and Set a goal sit side by side**, like Weak spots and
  Not seen lately above them, rather than each taking the full width.
- **Each button's icon is on the same line as its name**, before it, a
  little smaller than it was above it. A name too long for a half-width
  button wraps beside the icon.

**Trade-off:** the half-width buttons are taller where a name or its line
wraps, so the four buttons take about the same room as before.

Still to check by hand: the four buttons on a real phone, above all the
narrowest.

## 0.680 — 26 November 2026

**Saved sessions live on Focused training, and two can be pinned to Home.**

- **No more Saved sessions screen.** The Saved sessions button on Focused
  training is gone, and so is the screen it opened. In its place is a line
  across the screen and a **Saved sessions** heading, with the tiles under
  it. As before, the section shows only once something has been saved.
- **The dots on a tile open a panel from the bottom of the screen** (in the
  middle on a wide one), the same kind of panel as "Where you are". It is
  headed with the session's name and what it is, and offers Start, Edit,
  Pin to Home and Delete, each with its icon.
- **Pin to Home** puts the session's tile on Home, just under Practice. It
  looks the same, without the dots: pressing it starts the session. On
  Focused training a pinned tile has a small pin by its name, and the panel
  offers **Unpin from Home** instead.
- **Up to two can be pinned**, one row on a phone. With two on Home, Pin to
  Home is greyed out and says to unpin one first.
- Pinned tiles stay on Home while a Prep mode goal is set, and pinning
  follows you to your other devices.
- Deleting a session always asks first now, and takes it off Home too.

**Trade-off:** reaching a saved session's Edit or Delete takes a tap on its
dots, where the old screen had them on every row.

Still to check by hand: the panel and the pinned tiles on a real phone.

## 0.679 — 26 November 2026

**Imported cards say they haven't reached students yet.** Cards brought in
from a backup arrive as Ready for review, which students don't get, so a
course filled from a backup showed its decks to students with nothing in
them, and they were told there was nothing to practise. Nothing said so to
the teacher. Now:

- The message after an import ends "Students won't see them until you
  publish them", and a band across the top of Teaching stays, counting the
  imported cards still waiting, with **Show the cards** to list them. It
  goes once they're all published, or with Dismiss.
- A course's screen says, above its decks, how many cards in the course
  don't reach students yet and why (drafts, waiting for review, number
  words to write), with **Show the cards** — the line a deck already had.
- The card list's Filter has a **Status** choice: Waiting to publish, or
  Published. Waiting to publish holds drafts, cards ready for review, and
  published cards with changes not yet published.

**Still to check by hand:** the band is remembered while Teaching is open;
after the app is reopened, the course's line and the deck's own line are
what say it.

## 0.678 — 26 November 2026

**"Learn more" under an answer is folded again.** Everything else worth
knowing about a card (how it sounds and is written, related words, the
phrase it turned up in) sits behind a small "Learn more" with an arrow
beside it. A tap opens it, a second tap folds it, and it starts closed on
every new question. This puts back how it worked before 0.372.

**Trade-off:** what is in the box takes a tap to see, so most answers will
go by without it being read; in return Continue sits right under the answer.

Still to check by hand: on a phone, that the arrow and the tap feel right
and Continue is close under the answer.


## 0.677 — 26 November 2026

**A phrase question no longer drops a letter.** When the missing word is
two words and the phrase joins a letter to its front — ل in
"جمعية لحقوق الإنسان" — the gap used to swallow the letter, so the
learner saw "جمعية ____" and no choice fitted it. Now the letter stays
outside the gap, "جمعية ل____", as it already did for one-word answers,
and the phrase is whole again once answered.

**Writing a word from its picture says singular, dual or plural.** A
picture of one lemon didn't say whether ليمونة or ليمون was wanted. Where a
card has more than one of these forms, the picture question now says
which it wants under the picture, alongside "female" or "male" where that
was already said ("singular, female"). A word with one form, or one
marked uncountable, says nothing, as before.

**Trade-off:** 0.651 took "dual" and "plural" away from under pictures,
because a learner said they only repeated what a picture of two things
showed. They are back, so a label will sometimes repeat the picture.

Still to check by hand: the phrase card "جمعية لحقوق الإنسان" and the lemon
card on a real phone. The orange card (برتقال) reported for its spelling or
transliteration couldn't be checked from here and needs a look in the card
editor.

## 0.676 — 26 November 2026

**The fact on Home also changes when you come back after a while.** A
phone often keeps the app in the background rather than closing it, so
0.674's new card on opening didn't always happen. Now, coming back to the
app after it has been away for half an hour or more also brings the next
picture and fact. A quicker look away, such as tapping a fact's source and
coming straight back, keeps the fact you were reading.

Still to check by hand: leaving the installed app in the background on a
real phone for over half an hour, then coming back to it.

## 0.675 — 26 November 2026

**Focused training, tidied.** The dumbbell drawing at the top of the screen
is gone, so the choices start higher up.

- **Every button has a picture.** Weak spots a target, Not seen lately a clock
  turning back, Build a session sliders, Prep mode a ticked calendar and Saved
  sessions a bookmark — drawn like the app's other icons, in green on a round
  tint, and greyed out when the button is.
- **A saved session's tile says what it is**, the same line its row on Saved
  sessions has: the kind of practice, how long it runs and how many cards it
  holds (or how many are still there, if some have been withdrawn).
- **Three dots in the tile's corner open a menu** to Start, Edit or Delete
  the session without going to Saved sessions. The dots still work when
  every card in the session has gone, so it can be changed or deleted.

**Trade-off:** Delete from the menu asks first, because it sits a finger's
width from Edit and cannot be undone; the delete button on Saved sessions
still deletes at once, as before. The tiles are a line or two taller.

Still to check by hand: the menu on a real phone, opened from a tile near
the foot of the screen.

## 0.674 — 26 November 2026

**The fact on Home changes each time you open the app.** The picture and
the fact under the progress ring used to move on only after a finished
session, so opening the app again showed the same one. Now reloading the
page, or closing the app and opening it again, brings the next picture and
fact too. Finishing a session still moves it on as before; going to You and
back does not.

Still to check by hand: closing and reopening the app installed on a real
phone. A phone that only sends the app to the background, rather than
closing it, shows the same card when you come back.

## 0.673 — 26 November 2026

**Home is less crowded while you're prepping.** With a Prep mode goal set,
the card on Home (the drawing and the fact under it) is left off. The
prep's own tile already fills the top of the screen, and on a phone the
card pushed Practice off the bottom. Clear the goal and the card comes
back.

Still to check by hand: Home on a real phone with a goal set.

## 0.672 — 26 November 2026

**A noun can be marked uncountable.** On a noun's card in Arabic or Hebrew,
Advanced › Forms now starts with an **Uncountable** tick, for a word with no
plural, like water or bread. Ticking it takes the Dual, Plural and special
plural boxes away and leaves the word itself.

- The words beside it treat it as a singular, so an adjective or a verb
  agrees with it as before.
- Counting questions leave it out, and the number screen no longer lists it
  as a noun with "no plural" still to write.
- The card list tags it "uncount."; an import can say "uncountable" in its
  number column.
- Vietnamese is unchanged: it has no plurals to leave out.

**Trade-off:** ticking it on a card that already has a plural or a pair
written removes them when the card is saved, and students' progress on those
forms goes with them. The tick says so before you save, and unticking before
saving brings them back.

**A line of help for group words.** Above the boxes, the card now says where
a word for a group goes: in the box the words beside it agree with —
"family" in Singular, "people" in Plural.

Still to check by hand: the tick on a real phone, on a card for a person or
an animal (which keeps a masculine and a feminine side), and a session that
puts an uncountable noun beside an adjective.

## 0.671 — 26 November 2026

**Weak spots replaces Fix mistakes in Build a session.** Choosing Weak spots
there now asks only the questions you've got wrong lately among the cards
you picked, worst first. If a card keeps going wrong when you write it
from the English, that's all it asks about that card. Before, Fix mistakes
took the same cards and asked them every kind of question, including ones
you never got wrong. Sessions you saved with Fix mistakes now open as Weak
spots.

**Focused training has four choices, each saying what it is:**

- **Weak spots** and **Not seen lately**, side by side. Not seen lately is
  new here: it brings back cards you haven't practised in the last few
  days, across all your cards. Like Weak spots, it's dimmed when there's
  nothing for it, and says why if pressed.
- **Build a session**, full width, as before.
- **Prep mode**, full width. It has moved here from Progress. Once you've
  set a goal, its button also says what you're prepping for and how many
  days are left.

The line at the top is now just "Practise with a goal in mind."

**Trade-off:** cards last practised long ago, before the app kept a record
of each attempt, used to count as mistakes if they had ever gone wrong.
Weak spots doesn't count them, as the Weak spots button never has.

Still to check by hand: the four buttons on a real phone in light and dark,
and setting up, editing and deleting a goal from Prep mode's new place.
## 0.670 — 25 November 2026

**On Home, the button for your space and languages is on the top line.**
It sits at the right of the app's name, on the same line, where every
other tab already has it beside its title, and in the same spot on the
screen. To make room, the name and logo on Home are smaller than before,
on a phone the same size as the other tabs' titles. The line scrolls away
with the page, and the cards below it start higher up. For someone with
nothing to switch there is still no button, and the name stays centred.

**On a phone the button no longer lists your languages.** When some
languages are switched off, the button used to say so ("Arabic only");
on a phone that is now left to the sheet the button opens. A wider screen
still shows it. If the line is still too short, the space's name is cut
first and the mode last, each with "…", rather than running over the
arrow.

Still to check by hand: the top line on your own phone, above all for
someone in more than one space, where the space's name is cut to a letter
or two on a typical phone.

## 0.669 — 25 November 2026

**One way of saying "no connection", everywhere in the app, and never the
word "server".** There used to be six kinds of notice and about 25
sentences for the same few things. Now there are three, and only one of
them is an error.

- **No connection.** Whenever something you asked for couldn't get
  through — signing in, joining, loading a list, saving, uploading,
  syncing — the bar at the foot of the screen says **No connection**, with
  Retry, and **Still no connection** if Retry fails too. A line under it
  says what needed the connection where that helps ("Joining needs a
  connection."). It goes by itself when the connection comes back, or as
  soon as anything else gets through.
  - It now also appears where pressing something offline used to give its
    own sentence or nothing at all: the Join a course sheet, opening a
    sign-in link, Check for new material on the Courses screen, and Sync
    now.
  - It counts as no connection when the device is offline, when the
    connection is too slow to answer, while the app is being updated and
    restarts, and when a wifi login page answers instead of the app. These
    used to be told apart in four different ways, so one screen said
    "Can't reach the server" where another said something technical.
- **Saved for later.** Anything kept on the device because it couldn't be
  sent yet — a report about a card, a teacher's card, its pictures and
  recordings — says **Saved on this device. It will be sent when you're
  back online.** A teacher's card saved while the app is being updated is
  now kept and sent later too, the same as offline; it used to fail.
- **Where things stand.** The dot on the **You** button is **grey** when
  you're offline (it used to be red, though nothing was wrong), **amber**
  while syncing or while anything is waiting to be sent, and **red** only
  when something failed. The You menu says what is waiting, such as "1
  card to sync".
  - The two "waiting for a connection" bands across the top of the screen
    are gone; the menu says it instead. **Sync now** now sends everything
    waiting, including a teacher's cards from anywhere in the app — they
    used to go only while Teaching was open. Waiting work also goes when
    the app opens, when anything gets through, and every few minutes.

The word "server" is gone from everything the app says. Faults on our side
read "Something went wrong on our side. Try again in a moment." with a
short code in brackets for whoever runs the site; `docs/ERROR-CODES.md`
says what each means. Other wording that changed:

- "Some recordings didn't reach the server" (the red band in Teaching) is
  now "Some recordings are missing", and the filter "Missing from the
  server" is "Missing".
- Reporting a card the app refused now says "This report couldn't be sent.
  It's noted on this device only." It used to blame the connection.
- The card editor's offline note ends "…and will be sent when you're back
  online."

Settings' "Download all recordings and pictures" keeps its own message and
Try again button, as decided.

To check by hand, on a phone: turn the connection off, press Sync now,
then Retry, and see "No connection" then "Still no connection"; turn it
back on and see the bar go by itself. Check the dot is grey while offline.
As a teacher, save a card offline, go to Learning, turn the connection
back on and press Sync now: "1 card sent". Open the Join a course sheet
offline and press Join.

## 0.668 — 25 November 2026

**Focused training says what it is for.** The screen behind the dumbbell on
Home now opens with a small drawing of a dumbbell and one line under it:
"Practise with a goal in mind. Fix what keeps slipping, or build a session
from the cards you choose." Once a student has saved a session, the line
ends "…or go back to one you saved." The buttons below are unchanged.

Still to check by hand: the drawing and the line on a real phone, in light
and dark.

## 0.667 — 24 November 2026

**The Focused training button waits until a student has started.** The
dumbbell beside Practice now appears on the second day a student
practises, the same day the facts replace the welcome. Before then there
is little behind it for a beginner (no weak spots yet, no saved sessions),
so Practice has the row to itself. A student who wants to practise a
particular unit early can still do it from the unit's own page.

Still to check by hand: with a brand-new student account, no dumbbell on
the first day, and the dumbbell beside Practice the next day.

## 0.666 — 24 November 2026

**A welcome before the facts.** The card on Home now shows its facts from
the second day a student practises. Until then it shows the logo's loops
and a welcome instead:

- **Before any practice:** "Welcome! Your first session takes just a few
  minutes."
- **On the first day, after practising:** "Great start! Come back
  tomorrow and your cards will begin to stick."

A student who practised yesterday sees a fact as soon as they open the
app today. The days are counted from the student's own practice, so this
follows them across their devices.

**Practice's second line stays on one line.** On the narrowest phones, a
long line such as "6 to review · 3 in progress" no longer wraps onto two
lines. It ends in "…" if it can't fit.

Still to check by hand: a brand-new student account sees the first
welcome, the second after its first session, and a fact the next day.

## 0.665 — 23 November 2026

**The card on Home is simpler, and Practice looks like every other main
button.**

- **No title on the card.** The small label above the shape ("Italy" and
  so on) is gone, so the card is just the shape and the fact.
- **A smaller shape.** The shape is a fifth smaller, so the card takes
  less of the screen.
- **The fact runs wider.** It uses nearly the card's full width, so most
  facts now take two lines instead of three.
- **Practice matches the app's other main buttons:** the same corners,
  lettering and colour, and no glow around it. Its play symbol is larger.
- **The dumbbell for Focused training matches the app's other secondary
  buttons:** outlined and unfilled, instead of the soft green square. It
  takes Practice's height.

## 0.664 — 23 November 2026

**Home has a card with a fact about how language varies.** Under the
progress ring there is now a card with a small title, a shape drawn in the
logo's style, and a short fact about a dialect or regional language, such
as how Palestinian towns and villages say the letter qaf, or why "tea" and
"chai" are the same word. There are 53 facts, each approved and checked
against the source it names, and 20 shapes. The card turns after every
finished session, and the shapes and facts turn separately, so a fact
meets a different shape each time round. A small icon at the end of each
fact opens its source in the browser.

**Start session is now Practice, and it is bigger.** The main button is
taller, with a play symbol, and carries inside it the line that used to
sit above it, shorter: "6 to review · 3 in progress". The dumbbell for
Focused training beside it is the same height, in a soft green. Both sit
just under the card. On a unit's page, "Practise this unit" is now
"Practice this unit", matching. The end of a session still says "Session
complete".

**In dark mode the logo is its loops alone.** At the top of Home, beside
each screen's title, and on the sign-in page, the logo no longer sits on
its dark teal square in dark mode. A space's own logo is unchanged, and so
are the browser-tab icon and the installed app's icon.

Still to check by hand: the card and the bigger buttons on a short phone,
where the card is what gives way.

## 0.663 — 22 November 2026

**A teacher's change no longer makes every student's phone sync, and the
You menu's count is exact.** Follow-ups to 0.662.

- **No sync for a course change.** Whenever a teacher changed anything in
  a course, every student's phone sent its whole practice record up a few
  seconds later, though the student had changed nothing. Now a sync is
  started only by something the learner did; what the course brought
  rides along with the next one. Each phone still gets the course itself
  straight away, as before.
- **The count is what you changed, card by card.** It used to be worked
  out by comparing times, which went wrong after a sync with a device
  whose clock was ahead. Now each card you change is noted as you change
  it, and let go of once a sync has carried it. A count still waiting
  when the app is closed is there when it opens again.
- **"Changes to sync" instead of "Up to date"** when what is waiting is
  not a card (a setting you changed, say), so the menu never says "Up to
  date" while something has not been sent.

To check by hand: with the app open on a phone, change a course card from
Teaching on another device: the You menu stays "Up to date". Then, in
airplane mode, change the theme: it says "Changes to sync".

## 0.662 — 22 November 2026

**The You menu no longer says hundreds of cards are waiting to sync when
they are not.** Whenever a teacher changed anything in a course, every
student's phone counted every card of the course as "to sync" until its
next sync: a few seconds on the home screen, longer on a slow connection
or while a sync was failing. One card added by a teacher showed a student
"301 cards to sync". Nothing was unsaved; only the number was wrong.

The count is now only what you did on this phone since the last sync:
cards answered, marked, reset or flagged, and your own cards edited,
added or removed. What a teacher changed comes down from the course and
is not counted, and neither is a card a teacher withdrew.

To check by hand: with the app open on a phone, change a card of the
course from Teaching on another device, wait a minute, and open the You
menu: it still says "Up to date".

## 0.661 — 22 November 2026

**"Read the forms" checks a reading against the recording too.** Until
now, how a form is said meant its transliteration only.

- **A form with a recording has a Play button** once you uncover it, next
  to its transliteration.
- **A form with a recording and no transliteration is now asked too.**
  Instead of the blurred text it has "Play to check": tapping it plays the
  recording, and then you say whether you read it right. Before, such a
  form was only shown, and a verb recorded but never transliterated did
  not get this practice at all.
- A form with neither is shown and not asked, as before.

One thing to know: a form's recording is of the verb alone, unless the
teacher recorded the pronoun with it. The row now shows the pronoun, so
the recording may say less than the row does.

Languages that don't practise transliteration still don't get "Read the
forms".

To check by hand, on an iPhone: tapping "Play to check" should play the
recording straight away. If the phone holds it back, the Play button is
there to tap.

## 0.660 — 20 November 2026

**Recordings come down with everything else, and a listening question
waits for its recording**, exactly as pictures have since 0.658.

- **Recordings download in the background** whenever the cards sync, a
  course is refreshed, or the connection comes back. They used to come
  down only when a session was about to start.
- **A listening question is asked only once its recording is on the
  phone**, online as well as offline. Until then the card is asked in its
  other ways. Before, online, it could be asked while the recording was
  still on its way, and Play gave silence.
- **A card with an ordinary and a slow recording** plays whichever has
  arrived, rather than waiting on the other.

The cost: recordings now download on sync rather than when needed, so
the first time a course is opened uses more data than before. Recordings
are small (a few kilobytes each) and are only ever downloaded once. In the
rare browser that cannot store files, nothing changes: there, a
recording is fetched when its question comes up.

To check by hand: on a phone, join a course with recorded cards, wait a
moment on the home screen without starting a session, then turn on
airplane mode and start one: the listening questions are there.

## 0.659 — 20 November 2026

**Pictures and recordings can be added to a card while offline, and the
two now work the same way everywhere.**

For teachers (and anyone making their own cards in My space):

- **Offline, adding a picture or a recording just works.** It is kept on
  the device, shown or played in the editor straight away, and goes up
  when the connection comes back. It used to fail with "Can't reach the
  server", even though the card itself could be saved offline.
- **The picture or recording goes first, then the card.** A student is
  never sent a card whose picture or recording the server has not got.
  If it cannot go yet, the card waits on the device with it.
- **If the server refuses one** (too big, say), the card is still sent
  without it, and a message says which card lost which picture or
  recording.
- **The offline note in the editor** now says that what you write,
  record and add is all kept until you're back online.

For everyone:

- **The You menu counts what the editor is holding**: "3 cards,
  2 pictures and 1 recording to sync".
- **Recordings are no longer copied into each learner's own backup.**
  Like pictures, they already live on the server with the course or card
  they belong to, so the copy protected nothing and cost every learner
  data. Recordings already in someone's backup still come back to their
  devices. A recording no longer counts as "to sync" on a learner's
  device.
- **In the rare browser that cannot store files** (some private windows),
  recordings are now treated like pictures: fetched while online, and the
  questions that need one are not asked offline. They used to be squeezed
  into the small store the practice itself is saved in, where enough of
  them could leave no room to save progress.

To check by hand: on a phone in Teaching, turn on airplane mode, make a
card with a picture and a recording, save it, and look at the You menu;
then go back online and check the card, its picture and its recording
reach a student's device.

## 0.658 — 20 November 2026

**A picture question is asked only when its picture is ready.** A question
that shows a picture could come up before the picture had reached the
phone; the learner then looked at empty frames for about twenty seconds
before being told "The picture isn't on this device yet", and had to skip
a question they could never answer. Now a picture question is asked only
once its picture is on the device, online as well as offline. Until then
the card is asked in its other ways.

**Pictures come down with everything else.** They used to be fetched only
when a session was about to start, and only each card's first picture — a
card with several pictures shows the next on each turn, so the others were
often missing. Now every card's pictures are brought down in the
background whenever the cards sync, a course is refreshed, or the
connection comes back, so picture questions are ready by the time a
session starts. A card with several pictures takes turns only among those
that have arrived.

The cost: pictures now download on sync rather than when needed, which
uses more data the first time a course with many pictures is opened (each
picture is a few hundred kilobytes, and only ever downloaded once). In the
rare browser that cannot store pictures (some private windows), nothing
changes: there, a picture is still fetched when its question comes up.

To check by hand: on a phone, open a course whose cards have pictures,
start a session, and see the picture questions show their pictures at
once.

## 0.657 — 20 November 2026

**Every question with options in the script now has its harakat behind
the hint button**, as the matching grids got in 0.653. The "Show the
harakat" button above the options is gone from:

- Choose the word (from the English, and from a picture)
- Which word is missing? (in a phrase, and in a sentence)
- Choose the number
- Put each form beside its person
- Choose what you say next
- Which sentence means this?
- Put the scene back in order

The question-mark button in the bar at the foot puts the harakat back on
every option, stays lit while they show, and a second tap puts them away.
Using it still makes a right answer a near miss.

To check by hand: on a phone, a word whose meaning is known on "Choose the
word", and a conversation on "Choose what you say next".

## 0.656 — 20 November 2026

**"Keep going" at the end of a session starts the same session again.**
It sits above "Done" as the main button, both full width. It used to be a
small button beside "Done" that always started an ordinary session, and
was missing after a session built by hand or a weak-spots session.

- **The same settings, dealt afresh:** the same deck, unit or prep, the
  same practice or weak-spots choice, or, for a session built by hand or a
  saved one, the same cards, the same kind and the same length or number
  of minutes. The questions are chosen again, so it is what is due now,
  not a replay of the ones just answered.
- **Only shown when it has something to ask.** If the same session would
  come up empty (every weak spot fixed, nothing left in that unit), the
  button is left off rather than leading to "nothing to do".

To check by hand: on a phone, finish an ordinary session, a weak-spots
session and a timed session built by hand, and press "Keep going" on each.
## 0.655 — 20 November 2026

**The You menu says when you last synced and what is waiting, and a
failed sync is said in the bar at the foot of the screen, with Retry.**

- **The sync line at the bottom of the You menu** now has two parts. The
  first says where things stand: "Up to date", "Syncing now", "Offline —
  your work is saved on this device", or what is waiting, such as
  "2 reports, 23 cards and 1 recording to sync". The second says when the
  last sync was: "Last synced today at 14:32", "yesterday at 09:10", or a
  date for anything older. A device that has never synced says "Not synced
  yet" and what it would send.
- **A card counts as waiting** once it has been answered, edited, marked,
  added or removed since the last sync. A recording counts if it was made
  or downloaded on this device and has not been sent yet (until 0.659:
  see there).
- **"Sync failed" now appears in the large bar at the foot of the screen,
  with Retry**, the same bar as "Can't reach the server". Underneath it
  says why when the app knows ("Passphrase rejected", "Your cards are too
  big to sync…"), and otherwise that your work is saved on this device.
  It shows the first time a sync fails, and again whenever you press Sync
  now or Retry and it still fails. A background sync failing again does
  not bring it back after you've closed it. It goes away by itself once a
  sync works.
- **Offline is not a failure**: no bar. The menu says your work is safe
  and what is waiting, and the sync goes again on its own when the
  connection comes back.
- While the bar is up, the You menu opens above it rather than under it.

To check by hand: on a phone, put it in airplane mode, answer a few cards
and open the You menu; then, back online, check the time updates after
Sync now.

## 0.654 — 20 November 2026

**On a computer, Enter presses the screen's main button.** Wherever a
screen has one main button — the filled one — Enter now presses it, from
anywhere on the screen, including from the box being typed in. So a
session can be done from the keyboard alone: type the answer, Enter to
check, Enter to go on, and the cursor is back in the box for the next
question. Setting up, signing in, joining a course, saving and the rest
work the same way. When a sheet or dialog is open, Enter is its button,
not the screen's behind it.

Where Enter still does nothing, on purpose:

- **On a phone or tablet.** Its keyboard's Go is the same key, and the
  answer box stopped checking on it because a thumb reaching for the
  bottom row sent half-typed answers. That stays.
- **Where a screen has two main buttons, or none.** Enter will not guess
  between two.
- **On a red button.** Delete and remove are never pressed by Enter.
- **While a greyed-out button is waiting** for something to be filled in
  or ticked first.
- **In a box that already uses Enter for itself** — a search box, a
  longer text, naming a tag — and on a button or link that has the
  cursor, which Enter presses as it always has.

To check by hand: on a laptop, a whole session from the keyboard; on a
phone, that the keyboard's Go/Done in an answer box still does nothing.

## 0.653 — 20 November 2026

**On "Match each word to its meaning", the harakat are behind the hint
button.** The "Show the harakat" button above the tiles is gone; the
question-mark button in the bar at the foot, beside "I don't know", now
puts the harakat back on every tile. Like the hint on other questions, it
stays lit while they are showing and a second tap puts them away again.
Using it still makes a right answer a near miss, even if they are put
away before checking.

"Match each recording to its word", the same grid heard, does the same.
Other questions with options keep their "Show the harakat" button.

To check by hand: a matching grid with words whose meaning is already
known, on a phone.

## 0.652 — 20 November 2026

**A verb's tense reads as English on the left and the language on the
right.** On "Read the forms" and "See the pattern", each row of the tense
is now two sides:

- **On the left, the whole form in English**, who it is about included:
  "she writes", not "she" in one place and "writes" in another. Where a
  teacher wrote the meaning without the person ("write"), the person is
  put in front ("You (f) write").
- **On the right, the whole form in the language, its pronoun included**:
  هي بتكتب rather than بتكتب. The pronoun is the one written on the
  space's Pronouns screen. A person with no pronoun there shows the verb
  on its own, as before.
- **What "Read the forms" hides is how the whole right side is said**,
  pronoun and all ("hiyye btiktub"), under the form it belongs to.

"Fill the row" is unchanged.

To check by hand: a space with its Pronouns screen filled in, on a phone,
on "See the pattern" and "Read the forms".

## 0.651 — 20 November 2026

**Fixes from a learner's 16 reports.** Most were already settled by
0.605–0.621. These four were not.

For students:

- **"Which word is missing?" is never asked of a phrase that is only the
  word.** A one-word reply in a conversation, عفواً, was used as a phrase
  for عفواً, so the screen showed nothing but the blank and the answer
  was obvious. Reported twice. Such a reply is no longer used as a
  phrase for its word, in questions or under "Where it turned up". Its
  longer phrases are still used.
- **Counting questions write the noun in small letters: "3 sisters", not
  "3 Sisters".** The capital came from how the word is written on its
  card. A word whose second letter is a capital too (TVs) keeps its
  capitals, and so does a card ticked "keeps its capital letters".
- **A picture question says "female" or "male" when the picture can't
  show it.** Asked for كلبة from a picture of a dog, nothing said the
  female was wanted. Now "female" is under the picture. It says "male"
  for the male form too, where the card has a female form of the same
  number, and says nothing on a card with only one gender.
- **A picture question no longer says "dual" or "plural".** The picture
  shows how many. Which form it was is still said beside the answer, as
  on other questions.

Trade-off: in "Picture → choose", where the plural and the pair are both
offered, only the picture now tells them apart.

To check by hand: a picture question on كلبة shows "female" under the
picture; one on نَبتِتين shows nothing under it; a counting question
reads "3 sisters".

Checked and left alone:

- **"Sisters" every time** in counting questions: the app rotates among
  the nouns already learnt in the shape the number needs, and the
  learner had two (sisters and brothers). More arrive as more are learnt.
- **The whole phrase's pronunciation** after choosing a missing word is
  shown where the phrase has one written; the phrase reported has none.
  A teacher can add it.
- **The learner's app was still on 0.612 on 17 November**, a week after
  it came out. Nothing in the app changes for this; the learner is to reload it.

## 0.650 — 18 November 2026

**Home has one thing to do: Start session.** Weak spots, Build a session
and your saved sessions have moved off the home screen to a new screen,
**Focused training**, opened by the dumbbell button at the right of Start
session. They work as they did: Weak spots is dimmed when nothing is
slipping, and pressing it then says so. Starting a session from Focused
training closes it, so when the session ends you are back on Home.

There is no mark on the dumbbell when something is slipping, so weak
spots are found by opening Focused training.

## 0.649 — 18 November 2026

**A screen with little on it no longer scrolls in DuckDuckGo.** Every
screen was made at least as tall as the browser said a screen was.
DuckDuckGo counts the room behind its own address bar in that, so even a
nearly empty home screen came out a little taller than what you could see,
and moved under your finger. Screens are now only as tall as what is on
them, and scroll only when there is more than fits. Nothing looks
different: the colour behind the page was already the same as the page.
Still to check by hand: the home screen in DuckDuckGo on the phone where
it was seen.

## 0.648 — 18 November 2026

**The feedback box stays above the phone's keyboard, for real this
time.** The two earlier attempts (0.647) did not fix it. Run side by side
on a phone-sized screen, the cause was plain: Flag a problem has four
options, so its screen is taller than the phone and the phone had
something to scroll when the keyboard came up. Share feedback has two,
fits the phone exactly, and had nothing to scroll, so its box stayed
under the keyboard. In both, Send could sit over the bottom of the box.

The screen now looks after this itself instead of leaving it to the
phone. While you type, it shrinks to the part of the display the
keyboard leaves and moves the box, with its "Tell us what happened"
label, clear of Send. Share feedback and Flag a problem are the same
screen, so both now behave identically, and both return to full height
when the keyboard goes.

## 0.647 — 18 November 2026

**The phone's keyboard no longer hides the feedback box.** Share
feedback from the You menu is the same screen as Flag a problem in a
session, but while the keyboard was up only a session trimmed the page
underneath to the room left above the keyboard. Without that, tapping the
feedback box scrolled the page behind it and pushed the screen out of
place. Share feedback now gets exactly what a session gets, so typing in
it works the way typing in a card report does.

## 0.646 — 17 November 2026

**Feedback in Super admin's Reports works like card reports.** The
Feedback list now has the same tools as Card reports:

- **Copy all** at the top puts every message on the clipboard as plain
  text — who sent it, from which space and screen, when, and what they
  said — ready to paste somewhere.
- **Select** ticks messages, and the bar that rises offers **Copy** and
  **Clear** for the ticked ones.
- Each message has its own **Copy** and **Clear** buttons. Clear asks
  first, as it does for card reports, where Dismiss used to remove a
  message at once.

Each message now leads with what was said, like a card report, with the
rest of a long message underneath.

**Feedback says enough to find where a problem came from.** A message
now records, as things stood when it was sent:

- the sender's part in the space (Learner, Teacher, Space admin, App
  admin, or App admin trying the space) and the space's name;
- every course they are on in that space, its language, and whether they
  teach it, learn in it, or both;
- if they were practising: the question on screen, its exercise and
  language, and the course, deck and card it came from;
- the languages they had switched off;
- their device: screen size, installed app or browser, offline or not,
  the device's language, and the browser's own description.

The tile shows their part, their courses and what they were practising;
Copy gives all of it. Feedback sent before this release has none of it.

## 0.645 — 17 November 2026

**Join a course from Home without leaving it.** The Join a course button
on the empty home screen opens a sheet over Home instead of the whole
Courses screen. It takes a course code or a pasted invitation link. A
code that does not work keeps the sheet open with the reason, so a typo
can be fixed on the spot; offline, it says joining needs a connection.
A code that works closes the sheet, says "Joined …", and Home shows what
the new course holds. The Courses screen, reached from the You menu,
keeps its own join box as before.

## 0.644 — 17 November 2026

**The empty home screen says what happens next.** Under the large line, a
smaller one, in plain words:

- Not in any course: "Ask your teacher for a course code, then tap Join a
  course."
- In a course with nothing in it yet, or nothing ready yet: "Your teacher
  is getting your lessons ready. Check back shortly!" ("Your teachers
  are…" for someone in more than one course).
- Everything in a switched-off language: the large line is now "Nothing
  to practice in the selected language." and the smaller one names the
  language: "Switch on French to pick up where you left off."

## 0.643 — 17 November 2026

**No more flash on coming back to the app.**

- **The flash.** When a phone had let the app go in the background,
  coming back to it opened it afresh, and the moment of loading was always
  in the dark theme. On a light phone that was light, dark, light. The
  loading moment now uses the theme the device last used, and its "Loading
  your items…" line only appears if loading takes longer than a moment.
- **New versions wait for the next launch.** Coming back to the app after
  a new version went out used to reload it in front of you if you had not
  tapped anything yet, which on an empty home screen was every time. Now
  the "A new version is ready" banner says so, as it already did once you
  had tapped something, and the next launch opens the new version. A
  version that arrives while the app is still opening is still taken
  straight away.
- **Home stays in the bar.** With nothing to practise the bar holds Home
  and your menu, side by side in the middle rather than across the whole
  window. Progress and Cards still come back when there is something to
  practise.
- **A larger line.** "Nothing to practice yet!", and the other lines in
  its place, are now the screen's headline: larger and bolder.

## 0.642 — 17 November 2026

**A friendlier empty home screen, and directions to install that match
the browser you are in.**

- **Install, in your browser's words.** The offer to add the app to your
  home screen said "Use your browser's Share menu" to everyone, which is
  right only for Safari on an iPhone. It now names the button in the
  browser the app is open in: Safari, Chrome, Firefox and Edge on an
  iPhone or iPad; Chrome, Samsung Internet, Firefox, Edge and Opera on
  Android; Chrome, Edge and Safari on a computer. Inside another app's
  browser (Instagram, Facebook and the like) it says to open the page in
  Safari or Chrome first, since those cannot install anything. Firefox on
  a computer cannot install a site at all, so it is no longer offered
  there. Where the browser has its own Install button, that is offered
  as before.
- **No Progress or Cards with nothing to practise.** In every case where
  the home screen says there is nothing to practise (no course, a course
  with no cards yet, cards not ready yet, or every card in a switched-off
  language), the bar at the bottom shows only your menu. Progress and
  Cards come back as soon as there is something to practise.
- **A picture on the empty home screen.** Three speech bubbles in the
  app's colours sit above the line saying what to do next.
- **The name centred when there is nothing to switch.** With one space
  and one language there is no switcher in the top corner, so the app's
  name and logo sit in the middle of the top again.

## 0.641 — 17 November 2026

**The home screen says less when there is nothing to practise, and counts
cards as cards.**

- **Nothing to practise, in one line.** The heading over it is gone.
  Someone in no course reads "Join a course to get started!", with the Join
  a course button as before. Someone whose course has no cards yet, or
  whose cards are not ready yet, reads "Nothing to practice yet!". Someone
  whose cards are all in languages they have switched off reads "Nothing
  to practice in the selected language. Switch on a language to get
  started." ("languages" when more than one is still on), and the button
  under it names the language it switches back on: "Switch on French".
- **Cards, not words.** The line above Start session counted new cards as
  "new words", though a new card can be a phrase, a sentence or a number.
  It now says "5 new cards waiting", "ready to learn 5 new cards" and "new
  cards wait until you've caught up". The note on a card marked high
  priority says "a card" for the same reason.

The Cards and Progress tabs keep their longer wording for having no cards.

## 0.640 — 17 November 2026

**Every student now has a private sign-in link, without anyone's key
changing, and admins can see it whenever they need it.** Each person on a
list of people is folded down to their name; opening them shows what can
be done to them and, for a student, their link.

- **Links for everyone at once.** Students who joined before sign-in links
  get one the first time an admin opens a list they are on, or the next
  time they open the app. Nobody's key is replaced, and nobody is signed
  out.
- **A link is no longer the key written as an address.** It carries a code
  of its own that signs the student in, to the same progress. Giving a
  student a new key gives them a new link too and stops the old one. Links
  from 0.638, which carried the key, keep working until that key is
  replaced.
- **Folded people.** In a space's People, Super admin's list of everyone
  (both views), a course's people in Admin, and Former members, each
  person is folded under their name the way a form is in the card editor.
  Opened: their actions, their courses and when they were last seen, and a
  student's private sign-in link. On a course's people, the Teacher and
  Student switches stay on the folded row, and only a student's row opens.
- **Who sees which links.** The super admin sees every student's. A space
  admin sees those of the students in their space who are in no other
  space. Teachers and admins have no link.
- **A new key shows once, in the person's tile.** The panel that used to
  appear at the top of the list is gone: the person's tile opens by
  itself with the new key, to be passed on, and their new link.
- Keys are still never shown again after they are made.

The links are worked out from the App admin key. If that key is changed,
every student's link changes with it and the old ones stop working, so
pass the new ones on. A copy of the site with no App admin key gives no
links.

To check by hand, on beta: open People as a space admin. Everyone is
folded, and opening a student shows their link; open that link in a
private window and you are signed in as them, with their progress. Open a
teacher: no link. Give a student a new key: their tile opens with the key
and a new link, and the old link no longer works. Open a course in Admin:
the Teacher and Student switches work without opening anyone, and opening
a student shows their link. As the super admin, check the same in the list
of everyone. A student who joined before 0.638 now has a link, and their
key still works.

## 0.639 — 17 November 2026

**When the space you have picked has nothing for you to practise, the home
screen now says so and shows nothing else.** Until now it still showed
Start session, Weak spots and Build a session, all greyed out, a saved
session from another space, and a warning about "exercise types" that was
written for teachers.

- The "Nothing to practice yet" message gives the real reason in one line:
  you're in no course in this space (with Join a course), this space's
  courses have no cards yet, there are cards here but none is ready to
  practise yet, or this space's cards are in languages you've switched off
  (with a button to switch them back on).
- Course counts in that message are this space's, as the Cards and
  Progress tabs already count them.
- Saved sessions are offered only in a space where they have something to
  practise. None is deleted: each one is back in any space where it works.
  A saved session whose cards have all gone everywhere is no longer shown.
- A newly saved session's suggested name is its type alone, such as
  "Regular", without a card count. A count in a name was fixed on the day
  it was saved and went out of date. Names already saved are unchanged.

## 0.638 — 16 November 2026

**A student now has a private sign-in link beside their sign-in key.
Opening it signs that device in and shows their space's home page, with
nothing to type.** The key stays and works exactly as before; the link is
only another way of carrying it.

- **Students** see "Your private sign-in link" wherever they see their key:
  on "Keep this somewhere safe" when they first join, and under "Show my
  link" on their account page at any time. A student whose account was made
  for them is no longer stopped to tick "I've saved my key" when they
  arrive by link.
- **Admins** adding a student, or giving one a new key, get the link under
  the key, to pass on privately. A new key stops the old link working.
- **Links are for students only.** Anyone who teaches a course, runs a
  space or is the App admin signs in with their key, as today; an old link
  of theirs says "Sign-in links are for students. Type your sign-in key
  instead."
- **Opened on a device someone else is signed in to**, the link asks
  "Switch to …?" first. Staying keeps that person; switching sets their
  progress aside for them, as Log out does.
- A whole link pasted into the sign-in key box works too.
- The key never stays in the address bar or the browser's history, and the
  link is never sent to the server.

On an iPhone, an app installed to the home screen still has to be signed
in once by pasting the link or the key, because a link always opens the
browser. There is no QR code yet, and setting up a whole class at once is
left for later.

To check by hand: as an admin, add a student (key and link shown) and a
teacher (key only). Open the student's link in a private window: straight
in, no tick box, no key in the address bar; open it again: nothing more
happens. Signed in as one student, open another's link: you're asked
before switching, and the first keeps their progress. Give the student a
new key: the old link says it no longer works. Make them a teacher of a
course: their link is refused, and typing the key works. A student's
account page has "Show my link"; a teacher's doesn't. Pasting a whole link
into "I already have a sign-in key" signs in. A new student joining with a
course code sees both the key and the link.

## 0.637 — 16 November 2026

**A space you make with "I'll be this space's admin" now appears in your
own list of spaces, so you can go into it and run it.** Until now the
super admin who chose that option was recorded as the space's admin but
not as one of its members, so the space never showed up for them and
there was no way in.

- Right after you create the space, the app refreshes and the new space is
  in your list, marked as one you run.
- Spaces already made this way are put right automatically the first time
  you sign in after this release: they appear in your list without you
  doing anything.

## 0.636 — 16 November 2026

**When the app can't reach the server, a large bar at the foot of the
screen says so and offers Retry.** It replaces the "Can't reach the server"
and "The server didn't answer" messages that used to appear under a form,
in place of a list, or in a pop-up that faded before it could be acted on.

- **Retry redoes exactly what failed**: it reloads the list, or sends the
  join, sign-in, save or upload again, with what you had typed. While it
  works the button reads "Retrying…"; if it fails again the bar says
  "Still can't reach the server".
- **It stays** until Retry works, the connection comes back, or you close
  it. When the device comes back online it retries by itself.
- Leaving a space, closing an account, clearing data and taking someone
  off a space are only ever redone when you press Retry, never by
  themselves.
- A list that could not load keeps a short line where it would be, such as
  "Couldn't load the latest from the server", so the screen doesn't look
  empty for no reason.
- Errors that retrying won't fix — a wrong code, a full device — are shown
  where they were before.

Background checks, like the courses check when the app opens, stay quiet;
the Courses screen shows the bar for them while it is open. The sync dot
in the corner keeps its own wording.

To check by hand: with the network off, sign in, join a course, open the
Courses screen, and in Teaching or Admin press refresh. Each should show
the bar; Retry should show "Retrying…" and then "Still can't reach the
server"; turning the network back on should make it go by itself.

## 0.635 — 16 November 2026

**A personal set's "word lists" are now called what they are: decks.** On
a set's screen the heading reads **Words to choose from**, the button is
**Add a deck**, and the warning for a set with none says no deck of words
is chosen yet. Students choosing which words to learn are told "Your
teacher has given two to choose from", and the button for changing it in
Settings reads **Choose other words**. Nothing else changes.

To check by hand: open a personal set and check the heading and the
button; as a student of a set with two decks of words, check the choice
screen's wording.

## 0.634 — 16 November 2026

**A card in a personal set is always a basic card, and its English is
optional.** A set uses only a card's name, its photos and its recordings,
so a card that is only in personal sets no longer offers "Build an
advanced card"; a line says why instead. Its English box is no longer
required, even before a photo is added: a name needs no translation, and
a line says the English is only how the name is spelt in English.

A card that is also in an ordinary deck keeps the advanced card, and a
card that already has advanced details keeps showing them.

To check by hand: in a personal set, add a card and check there is no
"Build an advanced card" box and that it saves with a name and no English.
Add the same card to an ordinary deck too and check the box comes back.

## 0.633 — 15 November 2026

**New deck now asks what kind of deck you want: a regular deck, a unit, or
a personal set.** In Teaching, pressing New deck opens a short sheet with
the three choices.

- **Regular deck** is made exactly as before.
- **Unit** asks for its name and which of your courses it belongs to, and
  goes at the end of that course's path as a draft. The New unit button
  on a course's page is still there too.
- **Personal set** asks for its name (and language, where there is a
  choice). Once it is in a course, its screen is where you choose its word
  lists and write its wording.

The kind is fixed once a deck is made. So the Personal set section no
longer appears on every deck with an On/Off switch: it is only on decks
made as personal sets, and has no switch. In My space, New deck makes a
regular deck straight away, as before.

To check by hand: in Teaching, press New deck and check the three choices.
Make a unit and check it appears at the end of its course's path. Make a
personal set, add it to a course, and check its screen offers that
course's other decks as word lists. Open an ordinary deck and check it
has no Personal set section.

## 0.632 — 15 November 2026

**Personal sets: a deck of pictures each student answers once, then
practises with their own word.** Think of a family's photos: a student
says once who each person is to them, and is then asked with the word
they would use — *cô*, *bà* — rather than one word for everybody.

For teachers, any deck's screen has a new section, **Personal set**, off
until you switch it on. Switched on, the deck's cards that have a picture
are the set's pictures, added, photographed and recorded as on any deck.
The section holds the wording (the question, the "doesn't apply" button
and the three practice questions), the **word lists** (other decks of the
same course, each an ordinary deck of words; with two or more, each
student picks one), which words are **said with the name**, and **what is
asked**: the name, their word, both together, and whether the word goes
before or after the name. Warnings say what is missing, and never stop a
save. You won't see what each student chose; it is sent only in a problem
report a student makes. In your list of decks a set says "Personal set".

The recording screen, on every card, now asks **"Who is speaking?"**. A
recording made or uploaded while it holds a name is saved with that name,
which then shows beside the recording and under the play button.

For students, as in the earlier steps: Home says how many pictures are
waiting; before a session with new pictures they choose a list (if there
are several) and answer the question for each, with a skip and a "doesn't
apply"; in practice each picture takes turns between its name, their word
and both together, from the picture or a recording; and Settings lists
their answers and lets them change any of them, which starts that picture
— or, for the list, the set — again.

A phone that hasn't updated sees a set as an ordinary deck: it asks each
picture's name and teaches the words of every list.

To check by hand:

- A teacher switches Personal set on for a deck, picks two lists, and every
  part of the section saves and comes back after a reload.
- Changing the wording changes every screen the student sees: the
  question, the doesn't-apply button, the practice questions, Home,
  Settings.
- Two students of one course, answering differently, are each asked their
  own word.
- Each picture takes turns between name, word and both, from the picture
  and from recordings.
- Wrong choices are always of the same kind, and never from the list the
  student did not choose.
- With one list nobody is asked to choose; with two each student is asked
  once, and is not taught the other list's words.
- A skipped picture is asked its name only, and Home says how many are
  waiting.
- "Doesn't apply" removes the picture; changing it back brings it back
  with its progress.
- Changing an answer warns and starts that one picture again; changing
  list warns and starts the set again.
- Answers made on a phone are there on a laptop, and are still there after
  Reset scheduling.
- Signed in as an ordinary teacher, nothing shows a student's answers; a
  report from a picture shows the answer to the admin.
- A recording made with "Who is speaking?" filled in shows that name
  wherever it is listed and under the play button.
- "Both together", heard, plays one voice when one person recorded both,
  and names two voices otherwise.
- Hear it, pick the picture never offers two pictures the student calls by
  the same word.
- A person with three photos is shown a different one after each right
  answer and the same one after a miss; so is an ordinary card with
  several pictures.
- A phone that has not updated since before 0.629 still opens, keeps its
  progress, and treats the set as an ordinary deck.

## 0.631 — 15 November 2026

**A card with several pictures now shows a different one each time you get
it right.** Where a teacher has given a card two, three or four photos,
the questions that show its picture take turns between them: the next one
after each right answer, and the same one again after a miss, so a
question you missed comes back looking the same. The picture choices do
the same. Lists of cards and the editors still show the first photo.

Where a teacher has said who is speaking on a recording, the name now
shows under the play button: "Recorded by …".

The rest of this release is the third step towards personal sets: how a
picture in a set is practised, taking turns between its name, the
student's own word and both together. No teacher can make a set yet, so
nobody meets that part.

To check by hand: practise a card with three pictures from its picture
(Picture → choose, or Picture → writing). Get it right and it should show
the next photo the next time it comes round; get it wrong and the same
photo again.

## 0.630 — 15 November 2026

**A second step towards personal sets, still with nothing you can see.**
The app can now ask a student about a personal set: which of the
teacher's word lists they want to learn from (only when there are
several), and then the teacher's question once for each picture, with a
button for "doesn't apply" and a Skip. Home would say how many pictures
are waiting, and Settings would list a student's answers and let them
change any of them. A student's answers are kept with their practice
progress, sync between their devices, and survive Reset scheduling.

No teacher can make a personal set yet, so nobody meets any of this.
Practice does not use the answers yet either.

To check by hand: nothing to see. Home, Settings and Start session should
look and behave exactly as before; Reset scheduling should still send
every card back to the beginning.

## 0.629 — 15 November 2026

**A first step towards personal sets, with nothing you can see yet.** A
personal set will be a deck of pictures — the people in a family, say —
that each student answers a question about once ("Who is this person to
you?") and is then asked with their own word. This release teaches the
server and the app to carry the two new pieces of information that needs:
whether a deck is a personal set and how it is worded, and, on any
recording, the name of whoever is speaking. Nothing yet sets either, so
nothing changes for anyone.

To check by hand: nothing to see. Cards, decks and recordings should
behave exactly as before; a card saved and opened again keeps its
recordings.

## 0.628 — 15 November 2026

**A small spelling slip no longer costs you a word you know.** When you
write a word from its meaning (from its English, its picture, a phrase it
is in, or its figures), getting it right twice running is what proves you
know it. A near miss there, one letter out or the right letters with the
wrong harakat, used to count as getting it wrong, so right, near miss,
right wasn't "twice running" and you had to start again. A near miss now
leaves the run as it was: it doesn't count towards it, and it doesn't
break it.

Everything else about a near miss is unchanged: it is still marked as a
near miss and the word still comes round again soon. Other kinds of
question are unchanged too.

To check by hand: on a word you are writing from its English, answer
right, then make a one-letter slip, then answer right. The word should
count as right twice running.

## 0.627 — 14 November 2026

**Teachers can run a course with less English, or none.** A course's
page has a new section, Exercises, with four choices at the top:

- **With translation** — everything is asked, as before.
- **Little translation** — an exercise that uses English is dropped
  wherever the same word has one without English on the same level (a
  picture instead of the English, say). On the answer, the English meaning
  is behind a "Show the meaning" tap; opening it makes a right answer count
  as a near miss.
- **No translation** — no exercise that uses English is asked, and English
  isn't shown on the question or the answer. A word with nothing but
  English to teach it (no picture, recording or phrase) isn't asked at
  all; the page says how many such words there are and lists them.
- **Custom** — every exercise is yours to switch on or off.

Under the choices, every exercise is listed by level with its own switch.
The first three choices set the English ones for you and show them
greyed; the others are yours. A change that would leave cards with no
question at all says how many first and asks.

A card that is in two courses is asked whatever either course allows. A
student's own cards are never affected. Switching never deletes anything:
a switched-off exercise just isn't asked, and its progress is still there
if it's switched back on. No card loses its Cleared or Learnt status when
a teacher changes these, either way round; a question switched back on
joins the card's reviews.

Phones on an older version of the app ignore the switches and keep asking
everything until they update.

To check by hand: set a course to each of the four choices in turn and
practise as a student of it. In No translation, no English should appear
anywhere on a question or its answer; in Little translation, the meaning
on the answer should need a tap.

## 0.626 — 14 November 2026

**Getting ready for new kinds of question.** Coming releases add new
exercises, and each keeps its own progress. Until now, a phone or laptop
that had not updated would quietly throw that progress away each time it
opened the app, and could wipe it from your other devices. From this
release, the app keeps any progress it doesn't recognise, untouched, and
takes no notice of it: nothing you see or are asked changes.

This is out on its own, before any new exercise, so that it has reached
your devices first. A device that hasn't been opened since will still
drop such progress from its own copy until it updates; the copy kept
online is unaffected.

## 0.625 — 14 November 2026

**A new form no longer picks up a removed form's progress.** When a
teacher deleted a form from a card and added a different one in the same
place, the new form arrived on students' phones carrying the old one's
progress, as if it were the same word. It now starts fresh, and the
removed form's progress is set aside (see 0.624) in case it comes back.

Cards made before forms had names of their own are matched by place as
before, including the first time a teacher saves such a card and its
forms are given names. Nothing a student has already got changes.

To check by hand: on a practised card, delete a form and add another in
its place. On the student's phone the new form should show as not
started.

## 0.624 — 14 November 2026

**A form or a line a teacher removes no longer takes students' progress
with it.** When a teacher took a form off a card (a plural, say) or a
line out of a conversation, every student's progress on it was thrown
away on their next refresh, on all their devices. It is now set aside,
the way a whole card's progress already is when it leaves a course. If
the teacher puts the form or line back, under the same name, its progress
comes back with it. What is never put back is cleared after six months,
as before.

Nothing changes for cards whose forms stay as they are, and a whole card
leaving and returning works as it did.

To check by hand: on a card a student has practised, remove one of its
forms, let the student's app refresh, then put the form back. Its
progress should return.

## 0.623 — 13 November 2026

**A short session no longer tops up with the same cards every time.** When
a session has places left after the cards due and the cards being learnt,
it fills them with Cleared and Learnt cards that are not due yet. It used
to pick those nearest to falling due. A right answer before a card is due
doesn't move its date, so the same few cards came back every sitting. It
now picks the cards that have waited the largest share of their gap since
you last answered them. A card you have just answered goes to the back,
and weaker cards, which come round more often, still come first.

Nothing else changes: cards that are due still come first, and cards
practised in the last three hours still come last.

To check by hand: with nothing due, do two short sessions a few hours
apart. The second should top up with different cards from the first.

## 0.622 — 13 November 2026

**The next numbers open sooner.** A stretch of numbers, like 20 to 99,
used to wait until 8 of the 10 words in the stretch below were learnt. It
now waits for 6 of 10. A learner with 11, 12, 14 and 16 to 19 learnt, and
10, 13 and 15 still climbing, now has twenty, thirty and the rest to start
on, where before all of them waited on one more word.

Nothing is asked before it can be: a number like 47 is still only asked
once the words in it are learnt. The new words come in as new cards
usually do, a few at a time.

Sentences in a text are unchanged: one still waits until 8 in 10 of its
words are known.

To check by hand: with 6 of the 10 words for 10 to 19 learnt, the words
for 20, 30 and so on should no longer show "Opens later".

## 0.621 — 12 November 2026

**A picture question's picture shrinks once you have answered it.** After
you answer, the picture asked about (or the grid of pictures you chose
from) eases down to half its size, so the verdict, the right answer and
the button to go on fit on the screen without scrolling. Anyone whose
device is set to reduce motion sees it shrink straight away, without the
animation.

To check by hand: on a phone, answer a "Which picture is…" question and a
question that shows a picture; each picture should shrink to half once
the answer is checked, and come back full size on the next question.
## 0.620 — 12 November 2026

**Marking a unit cleared now clears its numbers whole, in one press.**
Until now a unit holding a number part was left with the part's
questions in figures to answer, since those only open once the figures
are cleared; it now counts as finished straight away and the next unit
opens. Nothing else about marking changes: no undo, nothing becomes
learnt, and the cards come back as reviews a day later.

To check by hand: as a student, mark a unit that holds numbers 0 to 9 as
cleared; it should read as finished at once, with the next unit open.

## 0.619 — 12 November 2026

**Units, written down.** Nothing changes in the app. The README now has
the whole of how a course's path works, in one place, and the decisions
file says why each rule is shaped as it is and what was weighed and left
out of this first version: a class view of who is on which unit, a goal
per unit, turning a deck into a unit, a teacher's switch for "Mark as
cleared", undoing a marking, marking several units at once, and units in
a learner's own space, among others. Which of those are wanted later is
still to be said.

## 0.618 — 12 November 2026

**Units, step six: a student can mark a unit as cleared.**

- **"Mark as cleared"** is on the page of a unit that is open for the
  student — reached, or opened early by the teacher. Not on a locked or a
  finished one. The app asks first, and there is no undo.
- **Every word and sentence in it then counts as cleared**, everywhere it
  appears, and comes back as ordinary reviews a day later, asked at its
  top level. Nothing becomes learnt this way, and a card missed twice drops
  back to be relearnt, as any card does. Cards already cleared or learnt,
  and the unit's text or conversation, are left as they were.
- The unit then shows as finished and the next one opens. To skip several
  units, mark each in turn. Teachers cannot switch this off.
- **One thing for the owner to decide (see the summary of this work):** a
  unit holding numbers clears their words and the figures, but the number
  part itself then gains its questions in figures, which only open once
  the figures are cleared. So such a unit is not finished until those are
  answered, or the unit is marked a second time.

To check by hand: mark unit 2 as cleared and see the confirmation, then
unit 2 finished and unit 3 open; the next sessions bring unit 2's cards
back as reviews, at their top level; a unit 3 sentence can now use unit
2's words in its blanks; and all of it after a sync to a second device.

## 0.617 — 12 November 2026

**Units, step five: students see their course's path.** Nothing changes
for anyone whose courses have no units.

- **Home shows a line for each course with a path**, above Start session:
  the course, "Unit 3 of 8" and the unit's name, then how far it has got —
  words, sentences, and its text or conversation if it has one. When every
  unit is finished it says "Path complete". Tapping the line opens the
  unit. There is still one Start session, and it still draws from all of
  the student's courses at once.
- **Progress shows the whole path above the deck tiles**, each unit as
  Finished, Current, Locked or Opened by your teacher. A finished unit
  whose every card is also learnt says so, more quietly. Units are no
  longer among the deck tiles, nor among the decks a saved session or a
  prep picks from.
- **Any unit can be opened, locked ones too**: its words, sentences and
  text or conversation, to read. A locked unit says which unit to finish
  first.
- **Practise this unit**, on a unit that is open — or one the teacher
  opened early — starts a session of that unit alone, bringing in its new
  words. Ordinary sessions keep bringing new words from the student's own
  place on the path.
- An open unit that an earlier unit has since slipped behind is shown as
  "Open": the plan named four states, and this fifth case needed a word.

To check by hand: as a student in a course with units, Home shows unit 1
and Progress shows it current with the rest locked; a locked unit lists
its cards with no button; clearing every word and sentence of unit 1 opens
unit 2 without the text being read; a unit the teacher opens shows as
opened by your teacher, and Practise this unit brings its new words while
an ordinary session still brings unit 2's; all of it works offline after
one download.

## 0.616 — 11 November 2026

**Units, step four: teachers can build a course's path.** Students see
nothing of it yet; that comes next.

For teachers, on a course's page:

- **A Path section above the decks** lists the course's units in order,
  each with its number, whether it is a draft or published in this
  course, its quality score, and "Needs attention" when it is published
  but something has since left its checklist unclear. It stays live for
  students while it is fixed.
- **New unit** and **Add an existing unit** (one already in another
  course) put a unit at the end of the path, as a draft here. **Move up**
  and **Move down** reorder it. **Open for the class** lets the whole
  class practise a published unit early; **Close for the class** takes
  that back without taking anyone's progress. **Remove from this course**
  and **Delete unit** work as they do for a deck; deleting says so when
  the unit is in other courses too.
- **Units are no longer listed among the course's ordinary decks.**

On a unit's page — the deck page, headed "Unit 3 · its title":

- **A checklist** says what is missing before it can be published in
  this course: sentences with a blank still needed, blanks with fewer than
  five approved words from this unit or earlier ones, words not used in
  any of its sentences, a second text or conversation. **Publish unit**
  works once it is clear. Cards still in draft are not counted, and the
  checklist says how many there are.
- **The quality score counts a word as untaught** if only a later unit
  teaches it.
- **Advice on forms**: blanks whose approved words all share one gender
  or number are listed under the score. Advice only: no points, and it
  never stops publishing.
- Adding, editing and reviewing cards work exactly as on a deck, including
  adding a card that is already in other decks or units.

To check by hand: make a course with three units, reorder, remove and
delete one; fill unit 1 until its checklist clears and publish it; add
unit 1 to a second course and see it there as a draft with its own
checklist; take an approved word out of a published unit's blank and see
"Needs attention" while it stays published.

## 0.615 — 11 November 2026

**Units, step three: a student's device follows the path. Still nothing
on screen, and nothing changes for anyone whose courses have no units.**

- **New words come in path order.** A word that has never come up is held
  back while every place it lives is a unit the student has not reached.
  A word that is also in an ordinary deck, or in a unit already open in
  any of their courses, arrives as today. This holds in every kind of
  session — regular, saved, prep and Ultimate — and the home screen's
  count of what is waiting follows the same rule, so the two never
  disagree.
- **Words already met are never held back.** They come back for review
  wherever they live, as today.
- **Numbers and times in a unit wait with it**: a number part's skill, its
  words and the figures arrive when the unit opens, and count toward
  finishing it. A part also held by an ordinary deck arrives as today.
- **A unit that has opened never closes again**, on any of the student's
  devices: which units each student has reached is kept with their
  settings and joined, never written over, when devices sync — also on the
  server, so a phone still on an older version cannot take a unit back.
- Trade-off: the server now reads a student's saved progress once more
  each time a device uploads it, to make that join.
- An older version of the app that receives a course with units shows
  them as ordinary decks, in no order. Updating fixes it.

## 0.614 — 11 November 2026

**Units, step two: the server keeps a course's path, and checks a unit
before it is published. Still nothing on screen.**

- **A unit is made in a course, ordered on its path, published there and
  opened early there**, each per course: the same unit can be in several
  courses, a draft in one and published in another.
- **A unit is published only once it is ready**, checked in that course:
  at least five sentences with a blank; every word in the unit used in at
  least one of them; and each blank with at least five different words a
  teacher has approved in it, from this unit, the published units before
  it, or names kept anywhere. Numbers count where a unit up to this one
  holds their part. Only published cards are counted.
- **A unit that is a draft in a course reaches none of its students**,
  numbers and all. Once published there, it is sent like any deck.
- **Removing a unit from a course, or deleting it, takes it off the path
  too.** Backups keep units and paths.
- A course with no units sends and stores exactly what it did before.

## 0.613 — 11 November 2026

**Units, step one: the rules of a course's path. Nothing changes on
screen yet.**

A course is getting a second kind of element beside its decks: the
**unit**. Units sit in a fixed order, the path, and each opens when the
one before it is finished. This release writes down the rules the rest of
the work will follow, with tests, and nothing a teacher or student can see
uses them yet:

- **A unit opens when every word and sentence of the one before it is
  cleared.** The first is always open. A text or conversation at the end
  does not have to be done first.
- **Nobody is ever sent back.** A unit that has opened for a student stays
  open, whatever a teacher adds, reorders or inserts later, and even if
  cards of an earlier unit slip back.
- **A new word is held back only while every place it lives is a unit the
  student has not reached.** A word that is also in an ordinary deck, or in
  a unit already open, arrives as it does today.

## 0.612 — 11 November 2026

**A reported problem now says what the learner was looking at.** Copied
out of Admin, each report used to give the word the question was about,
but not always what was on the screen. So some reports could not be
answered without guessing. From this release a report also carries:

- **On screen**: the question as it was shown, where that isn't the word
  itself. For example "5 sisters" for a number written from figures, or a
  phrase with its gap.
- **Phrase**: the phrase or line the word stood in, its meaning, and its
  pronunciation, or "no pronunciation written" where there isn't one.
- **Offered**: the answers on offer, where the question was a choice.
- **Nouns**: for a number with a noun, which nouns the app could have
  used (those the learner has learnt in that shape) and every noun the
  number system can count. It shows straight away why a learner always
  gets "sisters".

Reports sent before this, or from a phone still on an older version, don't
have these lines; nothing is shown empty.

To check by hand: report a "Write this number in Arabic" question on a
number with a noun, then copy the reports out of Admin. The report should
have "On screen" and "Nouns" lines.

## 0.611 — 11 November 2026

**Writing a counted phrase in Arabic is asked from "5 sisters", not
"٥ sisters".** The top question for a number before a noun showed the
Arabic numeral beside an English word, and a learner reported the mix as
confusing. It now shows the phrase in the figures English uses. Reading
the Arabic numerals is still asked where it is the point: on the plain
number cards, ٥ on its own.

- **Progress already made on these questions is kept.** The Arabic
  written is the same either way; only the figure in the question changes.
- **Reading a counted phrase is unchanged**: خمس أخوات, written in English
  as "5 sisters".

To check by hand: a "Write this number in Arabic" question on a number
with a noun shows "5 sisters" (or whichever), and its answer screen does
not repeat it under "In Arabic numerals".

Checked and left alone:

- **The noun in counting questions is "sisters" every time.** The app
  rotates among the nouns a learner has already learnt in the plural, so
  more variety arrives as more nouns are learnt.
- **The whole phrase's pronunciation after "choose the missing word"**
  already shows where the phrase has one written; the phrase reported has
  none.
- Reports sent before 0.605 on "neutral" and "plural", vowel marks in
  "Who is it?", "lives", two right answers in "Choose the meaning", the
  phrase's meaning when typing the missing word, and "Two cats" were fixed
  or settled in 0.605.
## 0.610 — 11 November 2026

**"Where you are" is shorter, and every space has its buttons.**

- **Each space's buttons now sit on the same line as its name**, as small
  squares with the icon above a short word: Learn, Teach, Admin.
- **Every one of your spaces shows them, not only the one you are in.**
  Each shows only what you can do there: Teach where you teach or run the
  space, Admin where you run it. Tapping one takes you straight there.
  A space where you only learn shows no buttons; tapping its name takes
  you to learn there, as before.
- **The line of explanation under each place is gone** ("Learning across
  every space you are in", "You teach here." and the rest).

To check by hand: someone who teaches in one space and only learns in
another sees Teach on the first only. Right after you are made a teacher
in another space, Teach appears there once the app next refreshes your
courses.

## 0.609 — 11 November 2026

**"Tap a word to see its harakat" shows only in your first three
sessions.** After that it was just repeating itself; tapping a word still
works the same.

- It is counted on each device, so a new phone or tablet shows it for
  three sessions again.
- Hebrew's "Tap a word to see its niqqud" works the same way.

To check by hand: after three sessions with bare words, the line under the
word should no longer appear, and tapping a word should still bring back
its harakat.

## 0.608 — 11 November 2026

**Students learn to read Arabic without harakat.** Everyday Arabic is
written without them, so the app now takes them away as a student gets to
know each word. Hebrew niqqud work the same way. Vietnamese is not
affected.

For students:

- **A new word is shown with its harakat** while you learn what it means.
- **Once you know what it means, it is shown without them**: in every
  question, in the answer options, in matching tiles, and when an early
  question about it comes back for review. Get its meaning wrong twice in
  a row and the harakat come back until you have it again.
- **Sentences are always shown without harakat**: conversations, texts,
  phrases, example sentences and replies, from the first time you see
  them.
- **Stuck on a word? Tap it** to see its harakat for that question. A line
  under the question says so. In a sentence only the word you tap gets its
  harakat back. Where the options are buttons, "Show the harakat" puts
  them back on all the options at once.
- **Asking for the harakat makes the answer a near miss**, even if you then
  get it right, and the word comes round again sooner. The answer screen
  says so.
- **Once you have answered, the harakat come back** on the word and on the
  right answer, so you can check how it is said. Sentences stay without
  them.
- **Typing is unchanged**: answers are accepted with or without harakat,
  and any you type must be right.

One exception: **the harakat stay where they are all that tells two words
apart**. For example, كَتَب "he wrote" and كُتُب "books", if you are
learning both. The same goes for two persons of a verb that differ only in
their vowels, which "Who is it?" asks about.

For teachers:

- **A word card written without harakat says so** under its Arabic, since
  students then never see how it is vowelled. It is a note, not an error:
  some words need none. Sentences don't get the note, because students see
  them without harakat anyway.

To check by hand: practise a Palestinian word you know the meaning of. Its
options or tiles should have no harakat, "Show the harakat" should bring
them back, and the verdict should then say "near miss". A brand-new word
should still show its harakat. Also try a conversation: its lines should
have no harakat, and tapping a word should bring back that word's harakat
alone.

## 0.607 — 11 November 2026

**"Which word is missing?" shows the answer where you are already
looking.** Once you've answered, the missing word is highlighted in green
in the sentence, and the options show what was right.

For students:

- **The word that went in is highlighted** in the sentence at the top, so
  you don't have to hunt for it. This also applies when you type the
  missing word ("Fill the gap").
- **When you choose, the options are marked.** The right word turns green
  with a tick. If you picked a different word, yours turns red with a
  cross. The sentence above always shows the right word, whichever you
  picked.
- **The right word is no longer written out again under "Not quite".** The
  green option and the highlighted word already show it.
- This applies to a missing word in a phrase and to a missing word in a
  text or conversation.

Unchanged: what the sentence means stays under the verdict, and how the
whole sentence is pronounced stays in "Learn more".

To check by hand: pick a wrong word in "Which word is missing?". Yours
turns red, the right one green, and the right word appears highlighted in
the sentence.

## 0.606 — 11 November 2026

**Pictures in questions take less of the screen.** A picture is never
taller than a third of the screen, and never more than 240 pixels, so the
answer stays in view.

For students:

- **The four picture choices fit in one glance.** On a tablet or computer
  they used to fill the screen and push the buttons below out of sight; the
  four of them together now take no more room than the picture you are
  asked about.
- **On a short phone the picture you are asked about shrinks** rather than
  taking half the space above the keyboard.
- Pictures are shrunk to fit, never cropped, so nothing in them is cut off.

## 0.605 — 10 November 2026

**Fixes from a learner's 8 reports.** Questions say more clearly what they
want, and two answers marked wrong are now right.

For students:

- **A question asking for the plural says "plural".** "And you?" has three
  forms, and the one for several people was asked as "neutral", which told
  you nothing. "Neutral" is now said only where nothing else tells the
  forms apart.
- **"Who is it?" goes by the vowel marks it shows.** عندِك, with the
  kasra, is *you (f)* alone; before, you also had to tick *you (m)*. Where
  the other person's form is written without marks, the app can't rule it
  out and still counts it.
- **"Who is it?" says what the verb means without pointing at anyone.**
  "live", not "lives", which reads as *he*.
- **"Choose the meaning" never offers a second right answer.** A word that
  means both "sad" and "upset" is not asked beside "upset" as a wrong one.
- **Typing the missing word in a phrase shows what the phrase means from
  the start**, as choosing it already did. Two reports took the question
  for a test of remembering the phrase. The hint button now gives the
  word's pronunciation, which costs the mark.

Trade-off: typing the missing word is a little easier, since the meaning
no longer has to be asked for.

To check by hand: a "Who is it?" on عندِك, ticking only *you (f)*, is
right; a card with a neutral plural asked from English says "plural".

Checked and left alone:

- "Two cats" asked from Arabic to English needs no gender: the Arabic
  shows which it is, and the answer was marked right.

## 0.604 — 10 November 2026

**A saved Catch up session's tile on the home screen now shows how many
of its cards are due, not how much of them is learnt.** The learnt share
was mostly made up of cards Catch up never asks, so it hardly moved
however much you caught up on, and it didn't tell you whether there was
anything to do.

- **"12 due"** counts the same cards Catch up would ask and the home
  screen's "ready to review" counts, so the three always agree, and the
  number goes down as you work through them.
- **"Nothing due"** shows on a dimmed tile when there is nothing to
  catch up on. It can still be pressed and says you're all caught up.
- **Every other saved session** still shows how much of it is learnt.

## 0.603 — 10 November 2026

**"Ready to review" and Catch up now mean the same thing: Cleared and
Learnt cards that are due.** Before, the home screen also counted cards
still being learnt, including ones where a harder question had just
opened up. Catch up never asked those, and answering its questions well
opened more of them, so after several Catch up sessions the number on the
home screen barely moved.

- **The home screen's "ready to review"** counts only Cleared and Learnt
  cards with a review due.
- **Cards still being learnt that have a question waiting** are shown
  beside it: "12 cards ready to review · 5 in progress", or "Nothing to
  review — 5 cards in progress" when no review is due.
- **Catch up asks exactly what "ready to review" counts**, so a Catch up
  over all your cards with "Everything due" brings the number to nought.
  It no longer asks cards still being learnt; a regular session does.
- **Start session and Keep going** still offer a session whenever a
  regular session has anything to deal, reviews or not.

Trade-off: a Learnt card you miss twice in a row on its hardest question
can drop back to still being learnt, and then shows under "in progress" until
it is passed again, rather than under "ready to review". To check by
hand: run a Catch up of everything on all cards, then see the home
screen's review number at nought, with anything left counted as in
progress.

## 0.602 — 10 November 2026

**Build a session can take every card in one tick.** The Cards section now
opens with an "All cards" box, above Decks. Ticked, the session takes in
every card you can practise, and the Choose decks and Choose cards buttons
grey out and can't be used. Anything already chosen in them stays shown,
greyed, and comes back if the box is unticked. A session saved with the box
ticked keeps it ticked when opened again, and takes in cards added since.

## 0.601 — 10 November 2026

**Where you are is one line at the top of every page, and one place to
change it.** Choosing a space, Learning, Teaching or Admin, and the
languages used to be spread over the top, middle and foot of the You menu
and a round button in Learning's corner.

- **The line** sits at the right of each tab's title, and under the app's
  name on Home. It names the space, what you are doing there, and the
  languages once some are switched off: "Lingua School · Teaching",
  "All your spaces · Learning", "Super admin", "Learning · Arabic only".
- **Tapping it opens "Where you are".** Super admin is first, for the
  super admin. Then comes "All your spaces", for anyone learning in more
  than one. Then each of your spaces, with a line on what you do there.
  The space you are in has Learning, Teaching and Admin under it, as you
  have them, so changing mode is one tap. The language ticks are at the
  foot.
- **In Learning, choosing a space narrows Learning to it.** If it is
  another of your spaces, the app goes to that space's address too, and
  opens there in Learning.
- **The You menu is only about you now**: Courses, Settings, How it
  works, Share feedback and sync. Its list of spaces, its language ticks
  and its Learning / Teaching / Admin toggle have gone, and so has
  Learning's round space button.
- **Settings no longer has "Open administration".** Super admin is reached
  from the line, like everywhere else.
- **Nothing changes for someone with nothing to choose**: one space, only
  learning, one language. They see no line, and the You menu still names
  their space.

Trade-offs:

- Only the space you are in lists its modes. Whether you teach in or run
  your other spaces is only known once you are there, so they are a place
  to go, and the app picks the mode when you arrive, as before.
- Choosing another space from Learning now reloads the app at that space's
  address, where the round button only changed the list in place.
- On a narrow phone a long space name is shortened in the line ("Lingua
  S… · Teaching"), so the mode always shows.

To check by hand, on the deployed app at phone width:

- As a learner in two spaces: the line reads "All your spaces · Learning".
  Choose the other space in the sheet: the app opens at its address, and
  the line names it.
- As a teacher: in Teaching, the line is at the right of the tab's title.
  Learning is one tap in the sheet, and back again.
- As the super admin: Super admin is first in the sheet. Open a space from
  Spaces: the line marks it Opened, and the "You're in …" band is still
  there.

Also included: the app's checks walk the line and the sheet instead of the
old menu, and the decisions log says why only the space you are in lists
its modes. Checked with `npm run check` on the pushed tree.

## 0.600 — 9 November 2026

**A deck's score no longer counts a sentence with a blank that nothing
fills.** A sentence whose blank no card fits, or whose sentences are none
of them approved, is never shown to a student, but it still earned its
part of the 10 points for well-made sentences. It now loses them, and the
deck's suggestions say so: "Fill the blank in 2 sentences", with the
sentences listed to open. Add cards that fill the blank, or approve the
sentences it makes, and the points come back. Decks with such a sentence
will score a little lower than yesterday; nothing changes for students.

## 0.599 — 9 November 2026

**Every search box now has a cross to clear it.** As soon as something is
typed, a small cross appears at the right end of the box; tapping it
empties the search and leaves the cursor there for the next one. It is on
every box that searches or narrows a list: the card, deck and course lists,
choosing decks or single cards for a course or a session, the people list
in Admin, and finding a blank, a tag or a sentence while editing a card.
Some browsers drew their own clear button on a few of these boxes and not
others; that one is gone, so there is one cross, in the same place,
everywhere.

## 0.598 — 9 November 2026

**Five places where what the app said about a card's progress disagreed
with what it did.** Found by going through the progress, scheduling and
review-date code after 0.597.

- **"This was too easy" on a Cleared card now counts as one of its two
  reviews.** It used to say "counted as learnt" while leaving the card
  Cleared with two reviews to go — and, because flagging a question also
  takes it out of the grading, it threw away the very answer that would
  have been a review had the question come round. Now the message says
  "Counted as a review. One more, when it comes round, and it's learnt" —
  or "Counted as a review — learnt" on the second. A review that had
  genuinely come round is moved on so the card isn't dealt again next
  session for a second one; one flagged early keeps its date, as every
  early answer does. It counts on each of the card's top questions, so a
  word with a picture moves too.
- **Fix mistakes no longer keeps dealing a card for a slip on a question
  it will never ask again.** A card at the top of its ladder is asked its
  hardest question only, so a slip on an easier one (reading the script,
  say) before the climb stayed in the record for good, and the card was in
  every Fix mistakes session — dealt the one question it had never got
  wrong. It now looks only at the questions a session can ask, as Weak
  spots already did, so the two modes agree.
- **The home screen no longer promises new words the session can't bring
  in.** A sentence with a gap counted as ready to learn while none of the
  words that could fill the gap were cleared yet, though the session
  rightly left it out — so it could say "ready to learn 12 new words" and
  bring 2. The count now uses the same test as the session.
- **"2 reviews to go" says when it means on each of several questions.**
  A word with a picture is written from its meaning and from the picture,
  and each makes its own reviews; the card reports the fewer. So a card
  could say "First review due now", have its review, and still say "First
  review due now" — the other question hadn't had its turn. The card now
  reads "Cleared · 2 reviews to go on each of 2 questions", and the line
  above the Cleared list says the same. Nothing about how Learnt is
  earned changes.
- **A Cleared card you've just slipped on says so, instead of "First
  review due now".** Miss its hardest question and leave the session
  before the retry, and the card stayed Cleared with "First review due
  now" — but that review couldn't count until the retry was got right,
  so the count stood still after it. It now reads "Slipped · retry due
  now, then the first review" (or "retry in 8m").
- Each is covered by a test, except the home-screen count, whose change
  is one word that makes it read the same list as the session; still to
  be looked at by hand: a Cleared card's tile after Too easy, and the
  Cleared list's wording on a card with a picture.

## 0.597 — 9 November 2026

**A learnt card no longer says "Review due now" when nothing on it is due.**

- A card you have learnt is only ever asked its hardest question — writing
  the word from its meaning. The easier questions below it stay on the
  card but are never asked again, so their review dates quietly passed
  and the card then read "Review due now" on the Progress tab for good:
  no session would deal those questions, the hardest one wasn't due yet,
  and a right answer on it moved nothing. It was most visible in a custom
  session built on such a card, which was met several times over and
  still said due.
- The date on a learnt card is now the hardest question's — "Next review
  in 20d" — the same question the home screen counts and a session asks.
  Cards whose hardest question really is due still say "Review due now",
  and answering it still moves the card as before. Cleared cards already
  read this way and are unchanged.
- Nothing about scheduling changes: no card's dates move, only what the
  tile says. Covered by a test.

## 0.596 — 9 November 2026

**A copied picture can be pasted onto a card.**

- On the screen for adding a picture, a picture you have copied — a
  screenshot, or an image copied from a web page — can be pasted with
  Ctrl+V (⌘+V on a Mac), or with the new Paste button beside Take a photo.
- The first time the Paste button is used, the browser may ask to allow
  it; on a phone it may show its own Paste bubble to tap. Where a browser
  can't offer the button at all, it isn't shown, and Ctrl+V still works.
- If what was copied is text rather than a picture, the screen says so.
- Checked in a browser: Ctrl+V and the button each added a picture, and
  copied text gave the message. Still to try by hand on a phone.

## 0.595 — 9 November 2026

**More places say they are working, and two of them are quicker.**

For teachers:

- **Putting a range of numbers in a deck** (Numbers → a range → Decks)
  shows "Adding…" or "Removing…" with the turning ring on that deck until
  it is saved, as a course's decks do since 0.590.
- **Removing cards from a deck** (a card's Remove, or Remove from this
  deck on several) shows the ring where Remove was until they have gone,
  and Remove can't be pressed twice meanwhile. It is also much quicker:
  it no longer reloads all your courses, decks and cards afterwards. The
  same goes for Undo on the message that follows.
- **Add existing cards → Done** turns into "Saving 3 of 12…" with the
  ring while it works through the cards you picked, and can't be pressed
  again. It no longer reloads everything at the end either.
- **"Working…" now shows on every screen in Teaching and Admin**, not
  only their main tabs: a course, a deck, Manage cards and the rest say it too
  when something takes more than half a second. Like the confirmation
  message, it sits near the bottom and can briefly cover what is there.

## 0.594 — 9 November 2026

**Make a deck while writing a card.**

- In a card's Decks section, "Add this card to a deck" (and "Another
  deck") now opens the same screen used to add selected cards to decks:
  **New deck** at the top, the decks to tick below, and Cancel or Done at
  the foot.
- New deck asks only for a name and says which language the deck will be
  — the card's. Create makes it and ticks it, so Done puts the card in it.
- The card's decks start ticked. Nothing changes until Done; Cancel leaves
  them as they were. The card itself is still saved with Save.
- A card with no decks yet offers the same button, where it used to say
  to go and make one under Decks.
- Trade-off: choosing a card's decks is now a full screen with a Done
  press, where it was a small window that took each tap at once.
- Unchanged: the selected-cards screen, and choosing a course's decks,
  Prep mode's decks and Build a session's decks.

## 0.593 — 9 November 2026

**A noun's dual box says how to write its English.**

- On the Advanced tab of an Arabic or Hebrew noun, the Dual box now says
  to write the English with "two", like "two hours", so it doesn't read
  the same as the plural. It shows on both sides of a person or an animal.
- While the Dual box is empty it still says it is never asked, after that
  line.

## 0.592 — 9 November 2026

**Change the status of several cards at once.**

- Tick cards in the Cards tab, or in a deck's Manage cards, and the bulk
  actions now have Change status: Draft, Ready for review or Publish, each
  saying how many of the ticked cards it would change.
- Publish sends drafts and cards waiting for review out to students, and
  publishes the changes waiting on cards they already have. Published cards
  with nothing waiting are left as they are.
- Draft and Ready for review take published cards away from students. When
  any of the ticked cards are published, the app says how many and asks
  before unpublishing them; any changes waiting on them become the card.
- Cards that belong to someone else are left and counted in the message.
- To check by hand: a mix of draft, waiting, published and changed cards
  through each choice, on both lists.

## 0.591 — 9 November 2026

**Save and publish, beside Save, when editing a card.**

- Editing a card now has two floating buttons: Save, in the corner as
  before, and Save and publish beside it. Save and publish saves the card
  and sends it to students in one go — a new card, a draft, or changes to
  a card that is already out. Afterwards the card is shown as read, with
  "Published" at the top.
- It is off whenever Save is off. Changes already waiting from an earlier
  Save are still published from the status menu.
- Offline, the card is kept on the device as Save does, and published
  when the connection comes back.
- It is offered on every card, "Ready for review" included: anyone who can
  edit a card could already publish it from the status menu.
- Save and publish is the quieter of the two, so the corner keeps the
  button a thumb is used to. Checked at phone widths down to 320px: both
  names fit.

## 0.590 — 9 November 2026

**Adding a deck to a course is quicker, and says it is working.**

For teachers:

- **A deck you tap in a course's deck list says "Adding…"** (or
  "Removing…") with a small turning ring until it is saved, then switches
  to "Added". It can't be tapped again while it is saving, so a second
  tap no longer undoes the first. Taking a deck out with the × on its
  name shows the same ring.
- **And the wait is much shorter.** Each tap used to reload all your
  courses, decks and cards before anything on screen changed; now only
  the one change is saved and shown.
- The "added to the course" message still appears where it did, and can
  still cover "Another deck" on some screens; that is left for later.

## 0.589 — 8 November 2026

**A backup from before spaces goes back into your space, cards and all.**

For admins:

- **Restoring an old backup no longer leaves a course's decks empty.**
  Backups taken before spaces arrived (2 November) don't say which space
  their courses, decks and cards belong to, and Restore filed them all
  under Main. A class that had since moved to a space of its own then
  showed its decks, each saying how many cards it held, with no cards in
  them, for the teacher and the students alike.
- **Now that material goes into the space you restore from.** Restore
  says so before you press it, names the space, and tells you to switch
  to another space first if that is where it belongs. Anything that
  already names a space keeps it.
- **If this has already happened to you**, switch to the space the class
  belongs to and restore the same file again from Super admin → App. The
  cards an earlier restore left in Main move into the space and appear.
  This is the one thing a restore now changes about something already on
  the site: it gives material from before spaces a space, and nothing
  else about it changes.

Trade-off: restored from inside a space, material from before spaces that
is still in Main moves into that space, so restore an old backup from the
space it belongs to. Restored from Main, nothing changes from before. To
check by hand: in a space other than Main, restore a backup from before
2 November, then open a deck in Teaching and as a student.

## 0.588 — 8 November 2026

**Playing a recording picks it up, ready to pair.**

- In "Match each recording to its word", and in the grids that match
  number recordings to their figures, pressing a recording's play button
  now also selects it, so the next tap on the right pairs it. Before,
  playing only played, and the card had to be tapped as well.
- Playing a recording that is already paired only plays it: the pair is
  kept.
- With a word on the right already selected, playing recordings only
  plays them, so listening for the right one pairs nothing and the word
  stays selected. Tap the card itself to pair it.
- Tapping a card outside its play button still selects it, deselects it,
  pairs it or frees it, as before. Stopping a recording does not
  deselect it.
- Selecting a recording by playing it does not make the soft tap from
  0.585: the recording is already sounding.

To check by hand: in a listening grid, play a recording, then tap a word
on the right — they should pair. Play a paired recording — it should stay
paired.

## 0.587 — 8 November 2026

**A new custom session mode, Catch up: only what is due.**

For learners:

- **Catch up practises only the cards waiting for you** among the decks
  and cards you pick: reviews that have come round, and cards you are
  still learning whose next question has. It never brings in a new card.
- **Each card is asked only the questions that are due**, nothing early.
- **The longest waiting come first** when more is due than fits.
- **Pick a length as usual, or "Everything due"** to clear the whole pile
  in one sitting. A length larger than what is due gives a shorter session
  rather than padding it with things not yet due.
- **With nothing due, it says you're all caught up** instead of starting.
- Kept Catch up sessions show "everything due" in Saved sessions when they
  have no length.

Trade-off: a question that has just opened on a card you know (a new
level) counts as new, so Catch up leaves it for a regular session. To check
by hand: build a Catch up over a deck with some reviews due, try 10
questions and "Everything due", and one over cards with nothing due.
## 0.586 — 8 November 2026

**Fixes from a learner's 18 reports.** What each question asks is now
clearer, and some right answers that were marked wrong or nearly right
now count as right.

For students:

- **"Who is it?" asks you to tick everyone the form could be.** ساكن
  can be "I", "you" or "he", and بتحكي can be "you" or "she". Before, any
  one of them counted. Now you tick all the right people and none of the
  wrong ones. The question says so every time, so it doesn't give away how
  many there are.
- **"Who is it?" says what the verb means.** It shows the verb's own
  meaning ("to keep"), not the form's ("I keep"), which would give away
  the answer.
- **"See the pattern" shows the English pronouns clearly.** I, you, she,
  they and the rest were there in small grey type and went unnoticed. They
  are now as easy to read as the rest of the row.
- **"Which word is missing?" in a phrase shows what the phrase means from
  the start.** It was hidden behind the hint button, so a word like اه
  ("yes") could not be told from the other choices. The version where you
  type the word still keeps the meaning behind the hint.
- **After a gap in a phrase or sentence, "Learn more" shows how the whole
  of it is pronounced**, not only the missing word. "Where it turned up"
  shows the phrase's pronunciation too.
- **A sentence built around a word with several accepted answers takes any
  of them.** "How do we say how are you??" now takes كيفك as well as كيف
  حالك.
- **Writing another form of the card than the one the question names is
  nearly right, not wrong.** Asked for "Not good" marked *feminine*,
  writing the masculine says "Nearly — that is the masculine. This one
  asks for the feminine."

For teachers:

- **Deck quality lists every sentence with words no card teaches**, with
  those words, so you can add the cards or reword the sentence. Before,
  it was only one of the suggestions and could be hidden by bigger ones.
  The app never adds words to practise on its own.

Checked and left alone:

- The wrong choices in "choose the meaning" already come only from cards
  in the learner's own courses, so a hard word among them is on one of
  those cards.
- Where a card has two forms with the same English and nothing saying
  which is masculine or feminine (or singular or plural), the app can't
  tell the learner which one it wants, so it still accepts either. The
  card editor already warns about this. The teacher fixes it by marking
  each form.

Trade-offs:

- "Who is it?" is harder: leaving out one right person is now a miss.
- "Which word is missing?" (choosing) is easier, now that the meaning is
  shown from the start.

To check by hand:

- A "Who is it?" question on a form shared by two persons (بتكتب: you (m)
  and she): only ticking both is right.
- A sentence card filled from a value card that accepts two answers: the
  sentence written with the second answer is marked right.
- A deck with a sentence using a word that has no card: the warning under
  Deck quality names the sentence and the word.

## 0.585 — 8 November 2026

**Tapping a card in a matching exercise makes a short, soft sound.**

For learners:

- **Picking up a card, putting it against its pair, or freeing it again now
  answers with a light tap**, so you know the tap registered without
  looking back at the tile. It says nothing about whether the pair is
  right — the grid is still only marked when you check it.
- It follows your sound setting: louder on Loud, quieter on Soft, and
  silent on Off. Playing a recording in the listening grid does not make it.

To check by hand: on a phone, tap through a matching grid with sound on,
then with sound off.

## 0.584 — 8 November 2026

For the App admin, in Super admin → Spaces → a space → Back up this space:

- **The screen says which space it is backing up.** It is titled "Back up"
  and the space's name, says the file holds that space and nothing from any
  other, and each part is described as that space's ("The space itself",
  "Its people", "Every card in the space…") rather than in words that read
  as if every space were going into the file. The site's own backup is now
  titled "Back up the site".
- **Each part says how large it will make the file**, beside how many
  things it holds, and under the list the whole file's size for what is
  ticked — so you can see at a glance that the recordings are most of it.
  The same sizes show on the site's backup.

Trade-off: the screen reads what the space holds as it opens, which takes
a few seconds on a large space before the sizes appear. Downloading within
two minutes uses that same reading; after that the file is made fresh.

To check by hand: open a space with recordings, Back up this space, and
see its name in the title and a size on each part; untick Recordings and
images and see the total drop.

## 0.583 — 8 November 2026

**A space can be backed up and put back, and putting anything back can no
longer lose anything.** (`docs/PLAN-space-backup.md`)

For the App admin, in Super admin:

- **Back up this space** replaces Export this space, under each space in
  Spaces. It offers the same choice of parts as the site's backup, and the
  file now holds the space's members' My space material made there, and
  every member's practice.
- **Restore this space from a file** sits beside it, and **Restore a space
  from a file** at the top of the list puts back a space that was deleted
  whole — its people with their old keys, their My space and their practice.
- **Backups now include people's practice**, both kinds, as a new part
  called Progress, ticked by default. Putting it back folds it into whatever
  the person has practised since, the way two of their devices do when they
  meet, so nothing practised since is lost.
- **A restore never overwrites and never removes.** It adds what the file
  holds and the site lacks: a deleted card comes back, a deck gets back a
  card it lost, but a card edited since keeps its edit, and nobody's
  account, key, spaces or suspensions are touched.
- **Before anything is written, Check what this will do** shows, by name,
  who is left as they are, who will not be put back into the space (left or
  removed since), who will be re-created with their old key, and who was
  deleted since and stays deleted unless you tick them back. It names whose
  names come off restored courses, which spaces will be re-created, and how
  many cards, decks and courses it adds against how many are already there.
  Restore waits until that has run for the choices on screen.
- **When the space still exists**, it keeps its current name, address, look
  and admins unless you choose the file's (never its address or codes). When
  its old address has been taken by another space, it asks for a new one.
- **Afterwards it reports** what it added, what it folded in, and everything
  it left alone and why, by name where the reason is about a person.
- **Each door takes its own files.** Super admin → App's Restore a backup
  refuses a space's file and says whose it is; a space's restore refuses the
  site's file. Files made before this release are taken as the site's.
- **Clear data gains Progress too**: the one place on the site that removes
  people's practice, still behind the deploy's admin key.

Trade-offs: a backup is larger (Progress can be left out when size matters);
a restore cannot repair a record that exists but is wrong — delete it, or
the whole space, and restore; and taking a backup reads every member's
practice, a few seconds on a teaching site. For learners, teachers and space
admins nothing changes.

To check by hand on the deployed site:

1. Back up a space with a member whose first space is Main and who has
   practised; Verify the file: complete, with Progress in it.
2. In that space delete a card, take a card out of a deck and remove a
   student; restore the file. The preview names the student under "not put
   back"; afterwards the card and the deck's card are back, the student is
   still out, and nothing else moved.
3. Give that member a new key and restore again: the new key works, the old
   one is refused.
4. Delete a member's account, restore: they are listed as deleted since,
   unticked. Tick them and restore: back in this space only, old key working.
5. Practise on a device, restore an older file: both the newer and the older
   practice are there.
6. Delete the whole space and restore it: its people, keys, practice and My
   space are back.
7. Restore the same file again: nothing added.
8. A space's file in Super admin → App is refused with the space's name, and
   the site's file in Spaces likewise.
9. Back up the site, Clear data (all parts), restore: everyone, everything
   and all practice are back, and your own key still works.

## 0.582 — 7 November 2026

**A space shows its own things and nobody else's, from the first moment.**

For teachers and admins:

- **Opening a space from Super Admin, or landing at a space's address, can
  no longer show another space's decks, cards or people.** Before, the first
  moment after opening could fetch your own first space's contents instead,
  and they could stay on screen until a reload.
- **Nothing you do in that first moment can land in the wrong space.** The
  app now waits the moment it takes to learn which space it is in, rather
  than acting before it knows.
- **The first visit to a space on a device starts blank** while it loads,
  rather than showing another space's list.
- **Teaching is offered per space.** Someone who teaches in one of their
  spaces and only learns in another opens straight into the right one in
  each.

Trade-off: an App admin opening another space's address on a slow
connection sees Admin or Teaching load a moment later than before, because
it no longer guesses. To check by hand: open a space from Super Admin with
`?open=admin`, and a member of two spaces at each of their addresses.

## 0.581 — 6 November 2026

For teachers:

- **An empty card list no longer shows a table heading with nothing under
  it.** In the table view, the Cards tab (and an open deck) used to keep the
  row of column names standing when there were no cards at all, or when a
  search or filter matched none. Now the table goes, leaving only the
  "make your first card" panel or the "nothing matches" line.

## 0.580 — 6 November 2026

**Nothing a teacher saves or a learner practises goes missing quietly any
more.** Every fix from the 6 November audit of 0.579
(`docs/AUDIT-stability-0.579.md`).

For students:

- **A new sign-in key keeps your progress.** When an admin gives you a new
  key, your practice and recordings move with it, so signing in on a new
  phone picks up where you were.
- **Logging out sets your practice aside on that device.** The next person
  to sign in there starts with nothing of yours, and nothing of yours is
  sent up under their name. When you sign in there again, it comes back.
- **A phone with its clock set wrong can no longer bring deleted cards back**
  or lose progress that was set aside.
- **The "no space to open" page shows only the way back in**, with nothing
  from Learning behind it.
- Recordings and pictures no card of yours uses any more are cleared from
  your device once a day, so it does not fill up over time.

For teachers:

- **Two people editing one card at once both keep their changes**, and so
  does one person in two tabs. Changing a card's status at the same moment
  as someone saves it no longer undoes the save.
- **Adding a card to a deck, or taking it out, no longer undoes somebody
  else's change** made from another screen.
- **A card saved while offline is never silently dropped.** It waits
  through server errors and deploys, and is discarded only if the server
  refuses it — and then you are told which card and why, until you dismiss
  it.
- **If your device's storage is full, saving says so** and keeps the editor
  open with what you typed, instead of saying it was saved.
- **A card saved offline goes to the space you made it in**, even if you
  have moved to another space by the time it is sent.
- **Reviewing sentences from inside the card editor keeps what you typed.**
- **A save that fails says why inside the editor**, and says it aloud.
- Teaching and Admin no longer download the whole space again every 45
  seconds when nothing has changed.

For admins:

- **A full backup now really holds everything**, including the cards,
  recordings and numbers of teachers whose accounts were deleted. **A
  space's export includes everyone in that space**, including members whose
  first space is elsewhere.
- **Super admin uses Admin's own People actions and report list**, so the
  two say the same things. Super admin's Reports now has search, Copy and
  Clear for ticked reports, grouped by space.
- The "new sign-in key" dialogs say the same thing in both places: the
  person's handle, courses and progress are untouched.

Behind the scenes:

- The learner card editor, switched off since 0.404, is gone.
- The stylesheet learners download is about 30% smaller: unused rules are
  gone, repeated ones merged, and teacher-only styles load with the
  teaching screens.
- Recordings and pictures are served so a browser may keep them.
- A failing step at server start-up no longer keeps the site down.
- The checks share one build of the app and the slowest simulation is
  smaller, so they run in a fraction of the time.

Trade-offs:

- Two people changing **the same part** of a card at the same moment (its
  words, say) still leave whichever saved last.
- A shared device keeps one set-aside copy of practice for each person who
  has logged out there, until they sign in there again.
- Teacher-only styles now load after the rest. A screen where the two used
  to compete may look slightly different — that is what the screen checks
  below are for.

To check by hand:

- Issue a new key to a student who has practised, sign in with it on
  another device, and see their progress there.
- Export a space that has a member whose first space is Main; the export
  lists them and their cards.
- Edit one card in two tabs: change its note in one and its name in the
  other, save both, and both changes are there.
- Save a card offline, then reconnect while a deploy is happening; it
  waits, and goes once the site is back.
- Log out and in on one device as two people: the second sees none of the
  first's practice, and the first gets theirs back.
- Open a sentence card, Edit, type something, Review sentences, Save review:
  what you typed is still there.
- Every Teaching, Admin and Super admin screen, the card editor, the number
  editor, the gallery and the review sheet, at phone and desktop width,
  after the stylesheet split.

## 0.579 — 6 November 2026

**Learning's space button sits level with the app's name, and its list
opens on top.**

- The round space button in Learning's top right corner is now centred on
  the line of the logo and "ManyTongues" on Home, and on the tab's title
  on Progress and Cards. It sat a little too high.
- The list it opens now shows over the logo and name. It used to open
  underneath them.

To check by hand: as a learner in two or more spaces, on a phone, the
button lines up with the logo and name on Home and with the title on
Progress and Cards, and its list covers the name when open.

## 0.578 — 5 November 2026

**Suspending, removing and deleting people: who can do what.**

Space admins:

- **A space admin can never delete anyone.** The Delete on a person in
  Admin → People is gone, and so is the bulk Delete. This is true for the
  super admin too: an account is now deleted only from Super admin →
  People.
- **Suspend** is in that space only, on each person and in bulk. A
  suspended person comes off the space's courses and can't use it, but
  stays on its People list marked "Suspended", with Reactivate beside them.
  An invitation or course code doesn't lift it.
- **Remove from this space** is new, on each person and in bulk. The
  person comes off the space's courses and its People list and moves to
  Former members. Their account and their other spaces stay. They can come
  back with an invitation link or a course code, or be reactivated from
  Former members.
- **Former members no longer deletes accounts.** "Delete permanently" is
  only offered for someone whose account is already gone, and clears
  their entry and what of theirs is left in the space.

The super admin:

- **Super admin → People has two tabs: All and By space.** All lists
  everyone once, with the spaces they are in. By space lists each space's
  people under it, so someone in several spaces appears under each.
- **Suspend everywhere:** the person can't sign in anywhere and comes off
  every course in every space. Each space's People list shows them as
  "Suspended by the super admin", and no space admin can undo it. Lifting
  it puts them back on every course they were on.
- **Remove from a space**, beside "Add to a space": under a space in By
  space, or choosing one of their spaces in All.
- **Delete** is here and only here. Its confirmation names every space the
  person is in.

Someone left with no space:

- Someone suspended in, removed from, or who left their only space can
  still sign in. They see a page that says so ("You're suspended in …",
  "You were removed from …", "You left …"), with a box for an invitation
  link or a course code, and their You menu for Settings and logging out.
  Until now they were signed out.

Also included:

- Tests for the super admin in several spaces (0.575 to 0.577), which were
  released without them.
- People suspended before this release are treated as removed: they are
  under Former members, not on the People list, and can come back with an
  invitation or a code.

To check by hand, on the deployed app:

- As a space admin, in Admin → People: no Delete anywhere; Suspend keeps
  the person listed as suspended; Remove moves them to Former members.
- Sign in as someone suspended in their only space: the "No space to
  open" page, and a course code from another space gets them in.
- As the super admin: the All and By space tabs; Suspend everywhere on
  someone, then sign in as them (refused), then Lift and check their
  courses are back.

## 0.577 — 5 November 2026

**The super admin's Learning covers all their spaces, with the space
button.**

- A super admin in several spaces now sees, at home in Learning, the
  courses they are on in every one of their spaces, and the space button
  in the top right corner to narrow it to one. Until now they saw only the
  space they were in, and no button.
- Inside a space opened from Super admin, nothing changes: that space's
  courses as a try-out, and no button.
- Released without running the tests, at the owner's request. The type
  check and the build were run.

To check by hand: as the super admin in two spaces, on a course in each,
Learning shows both courses and the corner button; choosing one space
narrows it.

## 0.576 — 5 November 2026

**Spaces are listed one per line, and Learning's space choice moves to a
button in the top right corner.**

- **The You menu's "Where you are" (super admin) and "Your spaces"** are
  now a list under one heading, one place per line: the space's logo or
  initials in a small square, its name, and a tick on the one you are in.
  A long name is cut short with "…", so the menu no longer runs off the
  right edge with more than a few spaces. Super admin is first, with its
  key; a space opened from Super admin is marked "Opened".
- **A space is no longer drawn like a person.** Someone in one space sees
  its name as one quiet line with its square badge, above their own name.
- **Learning's "All · space · space" row is gone.** For someone in more
  than one space, a round button in the top right corner opens the list:
  "All your spaces", then each space. With one space chosen, the button
  fills green and shows that space's initials, so a narrowed Learning
  never looks like the whole of it. Someone in one space sees no button.
- **The app's logo and name on Learning's Home are at the left**, leaving
  the top right corner to the space button.
- Released without running the tests, at the owner's request. The type
  check, lint and build were run, and the menu and the button were looked
  at in a browser at phone width.

To check by hand, on the deployed app:

- As the super admin with several spaces, open the You menu: one line per
  place, nothing past the right edge, the tick on where you are.
- As a learner in two or more spaces, the button in the top right of
  Learning opens the list; choosing a space narrows Home, Progress and
  Cards, and the button shows its initials; "All your spaces" undoes it.
- A learner in one space sees no button, and their space's name as one
  line at the top of the You menu.

## 0.575 — 5 November 2026

**The super admin can add themselves to an existing space.**

- **Super admin → People** now has **Add to a space** on your own row too.
  The space becomes one of yours, like anyone else's membership: it is
  listed among your spaces in "Where you are", you appear in its People
  list and head count, and its admin can make you a space admin.
- In a space you are in, Learning shows the courses you are on, not every
  course as when trying it. Put yourself on a course from its Admin, or
  with a course code. Practice there syncs and counts like your own.
- If you were trying that space on this device, the app starts again and
  the trial's practice is dropped.
- **Settings has a Leave line** for each space you added yourself to.
  Leaving takes its courses out of your Learning and deletes anything of
  yours in its My space; you can still open it from Super admin → Spaces.
  Your first space can't be left.
- Released without running the tests, at the owner's request. The type
  check and the build were run.

To check by hand, on the deployed app, as the super admin:

- Super admin → People: on your own row, Add to a space, pick a space.
  The app reloads; "Where you are" lists it among your spaces, with no
  "You're in …" band there.
- Put yourself on one of its courses; Learning there shows it.
- Settings → Leave that space: you land back home, and the space is only
  reachable from Super admin → Spaces again.
- Another device signed in as you picks up the new space on its next
  start.

## 0.574 — 5 November 2026

**Super admin is a level above spaces, and the super admin can try a space
as a learner.** Only the super admin sees any of this; space admins,
teachers and learners see everything as in 0.573.

- **"Where you are"** at the top of the You menu lists Super admin, then
  each of your own spaces, then the space you opened from Super admin →
  Spaces while you are in it. Choosing Super admin or one of your spaces
  from an opened space takes you there, reloading the app, as Back to
  Spaces does.
- **The toggle at the foot of the You menu keeps only the space's own
  modes:** Learning, Teaching and Admin. Super admin is no longer one of
  its buttons, and at Super admin the toggle is not shown.
- **In an opened space you get Learning as well**, as a try-out: every
  course there is dealt to you as if you were in it. You are put on no
  roster and do not become a member. Teaching and Admin are that space's,
  as before.
- **Practice there stays on this device** and is dropped when you leave
  the space, by Back to Spaces or "Where you are", and on logging out. It
  is not synced and counts nowhere. App preferences start as a copy of
  yours, and changes made there are dropped with the rest. Learning's Home
  says so, and the You menu's sync line reads "Practice here stays on this
  device".
- **No joining while trying:** the Courses page has no join box there,
  and the server refuses a course code with "You're trying this space,
  not joining it."
- **The band at the top of an opened space is one line:** "You're in
  {space}." with Back to Spaces beside it. A long name is cut short.
- Reports flagged while trying land in that space's reports under your
  name. Recordings and pictures downloaded there stay on the device, as
  any download does.

To check by hand, on the deployed app, at phone width, as the super admin:

- At home, "Where you are" lists Super admin and your space(s); the toggle
  shows Learning, Teaching and Admin.
- At Super admin, the toggle is gone, and the foot bar shows Spaces,
  People, Reports, App.
- Open a space from Super admin → Spaces: "Where you are" lists it as well,
  chosen; Learning lists its courses and deals a session; Courses has no
  join box; Teaching shows its material and none of your own My space.
- Back to Spaces, and choosing Super admin or your space, leave your own
  Learning as it was.
- The band fits on one line with a long space name.
- A learner in two spaces sees "Your spaces" as in 0.573, and a teacher's
  and a space admin's toggle are unchanged.
- Known edge: typing an *old* address of one of your own spaces gives a
  try-out of it until you go to its current address.

## 0.573 — 5 November 2026

**One account can be in several spaces, and Learning shows them all.**

Joining and moving around:

- **Joining another space** is the same as joining the first: open its
  invitation link, or type one of its course codes in Learning → Courses.
  Signed in, another space's invitation now asks "Join {space}?" instead of
  telling you to make a new account. The account is then in both, with one
  key.
- **The You menu lists your spaces** when you are in more than one. Tapping
  one takes you to its address. Teaching and Admin are of the space you are
  in, as before.
- Signing in at a space you're not in no longer stops you: you land in
  your own. At manytongues.co, you land in the space you were last in on
  that device.
- **Leaving is per space.** Settings has a Leave line for each space you
  are in. Leaving one, or being removed from it, takes its courses out of
  your Learning and lists you among its former members; your account and
  your other spaces stay. Someone who left can come back with an
  invitation link or a course code. Someone removed can't; their space's
  admin, or the super admin, puts them back.
- A closed space hides its courses from people who are also in another
  space, instead of locking them out.
- Deleting an account removes it from every space it is in, with a former
  members record in each.

Learning across spaces:

- **Home, Progress, Cards and Courses show every space's material**, and
  one daily session draws from all of it.
- **For someone in more than one space**, a row at the top of Learning
  reads All · and then each space. Choosing a space narrows every tab, and
  a session started then draws from that space alone. The choice is
  remembered on the device. With one space, nothing changes.
- Under All, Courses puts each space's courses under its own heading, and
  Progress names the space on each deck, so two decks called "Lesson 1"
  in two spaces are two tiles.

For admins:

- **Lost keys:** one key opens every space its person is in, so a space
  admin can give a new key only to someone in their space alone. For
  anyone in more than one, only the super admin can, and the space admin
  is told so.
- **Admin → People** shows "Last practised" and "Last changed material" for
  that space only. Super admin still sees the account's own dates. Until
  someone practises after this release, the date shown is the one shown
  before.
- **Super admin → People** lists someone under every space they are in, and
  has **Add to a space** on each person: their own key opens it too, and
  no new key is made. Someone a space admin removed is put back with their
  courses.

People who already have two accounts keep both. Nothing is merged.

To check by hand, on the deployed app:

- With a learner in one space, type a course code from another space in
  Learning → Courses. The course appears under that space's heading, the
  row at the top of Learning appears, and the You menu lists both spaces.
- Choose each space in the row: Home's number changes, and a session
  started then asks only that space's cards.
- In each space's Admin → People, "Last practised" counts only that space.
- As a space admin, try to give that learner a new key: it is refused with
  a sentence saying to ask the super admin.
- In Super admin → People, use Add to a space on someone, then sign in as
  them and check the You menu lists the new space.
## 0.572 — 5 November 2026

**Courses: the first course sits closer to its heading.**

- The space between "My courses" and the first course is now the same as
  between a heading and what follows it in the card editor. Since 0.570 it
  was about twice that, left behind by the search box that moved up.
- Released without running the test suite, at the owner's request.

## 0.571 — 5 November 2026

**Courses: one clear button, bigger headings.**

- Typing in the course search no longer shows two crosses at its right
  end. Only the larger one, which closes the search, is left.
- "My courses" and the heading over the box for joining a course are now
  the size of the headings in the card editor.
- Released without running the test suite, at the owner's request.

## 0.570 — 5 November 2026

**Courses are searched from a button beside "My courses".**

- The search box above the course list is gone. In its place, a search
  button sits at the end of the "My courses" line.
- Pressing it opens a search field that grows out of the button to the
  left, over the heading. Pressing it again (now a cross) closes the
  field and clears the search; so does leaving the field empty.
- The courses page is shared by Teaching and Learning, so both change.
- Released without running the test suite or checking in a browser, at
  the owner's request.

## 0.569 — 5 November 2026

**"Built-in" cards are now word sets, all found in one place.**

- Numbers and pronouns are called **word sets**: lists every language
  has, which you write once for the language and add to a deck as a
  whole. "Built-in" wrongly suggested the app came with the words.
  Months, days of the week and more will join them later.
- Teaching → Cards has one **Word sets** row above the list, in place of
  the two small Numbers and Pronouns icons. It opens a screen listing
  each set, under its language when more than one is switched on, so
  there is no "Which language?" step any more.
- Each set says how much of it is written and how many decks hold it,
  such as "6 of 9 pronouns written · in 2 decks". Numbers count in
  ranges, the way a deck holds them.
- The Pronouns screen has its own Decks line, so the set can be put in a
  deck from there as well as from the deck. Numbers already could, a
  range at a time.
- A deck can take a set that is not finished. The deck then says what is
  still to write, with a Write them button that opens the set. Students
  get what is written so far.
- A pronoun written after the set is in a deck now joins that deck too.
  Before, it stayed out of every deck and reached no student.
- In a deck and on Add existing cards, these entries are marked "Word
  set", and each range and the pronouns say when words are still missing.
- The trade-off: pronouns can go into a deck only once at least one is
  written, because until then there is nothing to put in it.

To check by hand: on a phone, open Teaching → Cards → Word sets, open
Pronouns, write one and save, put the set in a deck, then open that deck
and check the "still to write" note and its Write them button. With two
languages switched on, check that each has its own heading.

## 0.568 — 4 November 2026

**Teaching names the space you are in, also for a super admin.**

- The line at the top of Material → Decks and Cards ("…'s decks and
  cards, shared with its teachers.") and the Copy/Move to the space
  confirmations named the super admin's own space, even while they were
  working in another one. They now name the space being worked in, as the
  menu behind your initial already did. Nothing changes for anyone else.
- Released without running the test suite, at the owner's request.

To check by hand: as super admin, open another space's Teaching →
Material and read the line above the list; it names that space.

## 0.567 — 4 November 2026

**Teaching → Material → Decks prompts you to make your first deck.**

- With no decks yet, the Decks tab shows the same kind of panel the Cards
  tab shows with no cards: a short line on what a deck is and a New deck
  button, in place of an empty list.
- Released without running the test suite, at the owner's request.

To check by hand: in a space with no decks, open Teaching → Material →
Decks and see the panel; press New deck and make one.

## 0.566 — 4 November 2026

**Admin → People heads its list "This space's people".**

- The part of People where you add someone and see everyone in the space
  now has a heading, "This space's people", like Invite people above it
  and Former members below.
- Released without running the test suite, at the owner's request.

To check by hand: open Admin → People and see the new heading above the
list.

## 0.565 — 4 November 2026

**The title bar at the top of each tab spans the whole window.**

- The bar holding a tab's title ("Teaching · Courses", "Progress" and so
  on) and the line under it now run edge to edge on a wide window, as
  they already did on a phone. The logo and title stay in line with the
  page beneath.
- Checked in a browser on a wide window and at phone size: the bar reaches
  both edges, and nothing scrolls sideways.
- Released without running the test suite, at the owner's request.

To check by hand: on a computer, open a tab in Teaching or Admin, and
Progress or Cards in Learning, and see the white bar reach both sides.

## 0.564 — 4 November 2026

**New wording across Settings, Progress, the welcome screen and Teaching,
from the owner's review in the wording workshop.**

- Settings: the display name, handle and sign-in key are explained more
  plainly ("The name your teachers and classmates see.", "This is a
  permanent username…", "The key you use to sign into the app."). The
  warning about sharing the key is gone from that line.
- Settings: "Reset scheduling" is now "Reset progress", in its label,
  button and confirmation; "Close this account" is now "Delete your
  account"; "On-screen keys" is now "On-screen keyboard"; the Sounds,
  Log out, administrator and device-recordings explanations are
  shorter; "Remove from this device" is now "Remove all from this
  device".
- Progress: the ladder and Prep mode explanations are shorter.
- Welcome screen: "Your language journey starts here. After a quick
  setup, you can learn anywhere, with or without internet."
- Teaching: Export and Import explain themselves more simply; deck
  quality now reads "Decks with higher scores tend to achieve better
  learning outcomes."
- Removed: the note under Saved sessions about deleted cards, and the
  warning under a new course's language choice.

To check by hand: open Settings, Progress, the welcome screen (signed
out), and a deck's Export screen in Teaching, and read the new lines.

## 0.563 — 4 November 2026

**Deck quality tips say what to do, and a deck counts number parts as cards.**

- Each quality tip now has a bold headline saying what to do ("Record 5
  words or sentences", "Link 1 sentence to its words"), and a line under it
  saying why or how.
- Every tip about particular cards lists them, to tap and open: unlinked
  sentences, sentences with untaught words, recordings, pronunciation,
  pictures, sentences to check, repeated words and long sentences, as well
  as words that need more sentences.
- The word and the number in each of those pills are centred.
- "See every word and its sentences" is gone.
- **Number parts count as cards**: a deck with 2 cards and 1 number part says
  "3 cards", everywhere a deck's size is shown.
- On a deck's screen, under "This deck", the language and the number of
  cards are each on a line of their own. When some cards don't reach
  students, a third line says how many and why: "3 don't reach students
  yet: 1 draft, 1 waiting for review, 1 needs its number words written".
  Deck tiles in Material say "3 not reaching students". This replaces
  "none ready yet".
- Released without running the test suite, at the owner's request. The
  tests for the new wording and the deck's size were updated to match.

## 0.562 — 4 November 2026

**A deck's quality tips are always shown.**

- The tips that would raise a deck's quality show under the score without
  a tap; the "What would raise it" button is gone.
- The words tip lists every word that needs more sentences, not just the
  first 12.
- "Not in any phrase yet" is gone from the list of every word and its
  sentences. The words tip names them, counted the same way as the score,
  so the two no longer disagree.
- Released without running the test suite, at the owner's request.

## 0.561 — 4 November 2026

**A deck's quality: one place to see what to fix, and on which words.**

- **What would raise it** now shows each suggestion as a card of its own:
  an icon for what to add, the points it is worth, and where it is about
  particular words, those words. "Words need more sentences" lists the
  words, worst first, each with how many more sentences it needs; tap one
  to open its card. "No picture" lists the words without one the same way.
- Under the score, a bar shows where the deck stands, and a fainter part of
  it shows where the suggestions would take it ("These would take it to
  about 87.").
- **Show the pairings** is gone, with the line above it. Every word and the
  sentences it is paired with is still there, under a quieter **See every
  word and its sentences**, for checking a pairing.
- Released without running the test suite, at the owner's request.

## 0.560 — 4 November 2026

**A space's address is typed straight after manytongues.co/, and Main is a space like any other.**

- On a space's screen and on the New space form, "manytongues.co/" now sits
  fixed at the start of the address box, with the address typed right after
  it, instead of on a line of its own above. Read, the address is one line:
  "manytongues.co/…". A space that has had other addresses says under the
  field which ones it still answers to.
- **Main's address can be changed**, and Main can be closed and deleted,
  like any other space. Its old address forwards to the new one.
- Trade-off: nobody can close or delete the space their own account is in,
  since that would lock them out or delete them. For the super admin that
  is Main, unless their account is elsewhere.
- Released without running the test suite, at the owner's request.

## 0.559 — 4 November 2026

**A space's screen in Super admin reads first, then edits, like a deck's.**

- Super admin → Spaces → a space now opens to read: its name, address,
  logo and colour as plain text, with **Edit** floating in the bottom
  corner. Edit turns them into fields, and **Save** floats where Edit was.
  The cross at the top cancels, and asks first if something was changed.
- The screen is titled "Space", or "Edit space" while editing, as a deck's
  is "Deck" or "Edit deck".
- The big gap above "About this space" is gone.
- The logo is still saved as soon as it is chosen, and the invitation
  link, space admins, storage and closing work in either mode, as before.
- Released without running the test suite, at the owner's request.

## 0.558 — 4 November 2026

**Tiles: a larger title and details line, centred on their buttons.**

- Everywhere tiles are used (Admin's and Super admin's lists, course
  tiles in Teaching and Learning, the number system screens), the title is
  a little larger and so is the line of details under it.
- The title and details now sit centred on the buttons beside them,
  rather than lined up with their top.
- On a phone, the buttons stay on the right and a long title wraps beside
  them. A tile with three or more buttons still puts them under the text
  on a phone, so the title isn't squeezed.
- Admin → People's tiles change the same way.
- Released without running the test suite, at the owner's request.

## 0.557 — 3 November 2026

**Learning's tab titles match Teaching's.**

- Progress and Cards no longer leave a gap above their title, so it no
  longer slides up a little before staying put. It sits at the very top
  from the start, as in Teaching.
- Every tab title now sits on a white bar, in all four spaces.
- Checked in a browser at phone size against Teaching.
- Released without running the test suite, at the owner's request.

## 0.556 — 3 November 2026

**Learning's tab titles stay at the top too.**

- In Learning, Progress and Cards now keep their title at the top while
  the page scrolls, as the other spaces already did. In 0.555 they
  scrolled away with the page.
- Progress's title sits on the same white as the rest of that page.
- Checked in a browser at phone size: every tab with a title, in all four
  spaces, shows the logo and the line beneath, and keeps its title in
  place while scrolling.
- Released without running the test suite, at the owner's request.

## 0.555 — 3 November 2026

**Tab titles stay at the top, with the logo and a line under them.**

- Each tab's title now stays in place at the top while the page scrolls
  under it, in every space.
- The ManyTongues logo sits just left of the title, and a thin line runs
  across beneath it.
- Released without running the test suite, at the owner's request.

## 0.554 — 3 November 2026

**Tab titles sit in the page, and the app name is gone from Teaching, Admin and Super admin.**

- The titles added in 0.553 were pinned to the top of the window, over the
  app name and the page. They now sit at the top of the page and scroll
  away with it.
- Teaching, Admin and Super admin no longer show the app name and logo
  above the page. Home in Learning keeps its large one.
- Released without running the test suite, at the owner's request.

## 0.553 — 3 November 2026

**Every tab says which one it is at the top.**

- In Learning, Progress and Cards are headed with their name. Home and the
  Courses page are unchanged.
- In Teaching, Admin and Super admin, the heading names the space too:
  "Teaching · Material", "Admin · People", "Super admin · Reports" and so
  on, in the words of the bar at the foot of the window. Inside Material
  and My space, the Decks and Cards tabs aren't part of the heading.
- The headings are the size used inside Progress and scroll away with the
  page. A screen opened over a tab — a course, a deck, a person — keeps
  its own title instead.
- Admin → People no longer has a second "People" heading under the new one.
- Released without running the test suite, at the owner's request.

## 0.552 — 3 November 2026

**Share feedback, deleting former members for good, and opening any space.**

- **Share feedback** in the You menu, for everyone signed in. It opens the
  same screen as flagging a question, with two options: "Something isn't
  working properly" and "I have an idea of something to improve". Words are
  required. It goes to the super admin alone, with the sender's space and
  the part of the app they were in.
- **Super admin → Reports** has a toggle at the top: **Card reports** ·
  **Feedback**. It opens on whichever you used last. Feedback is dismissed
  the same way as card reports.
- **Admin → People → Former members:** "Delete permanently" replaces
  "Remove this record", for space admins as well as the super admin. For
  someone who left or was removed, their account goes for good, along with
  every deck and card they made in the space, including any in courses.
  The warning suggests handing their material over first. For someone
  already deleted, it clears their entry. Reports they sent stay.
- **Super admin → Spaces:** each space's tile has an **Open** button. It
  takes you into that space as its admin sees it, with a band at the top
  naming the space and a **Back to Spaces** button.
- **New space:** you can choose "I'll be this space's admin" instead of
  making a new admin account. No key to hand over.
- Tiles in Super admin's Spaces, People and Reports have space between
  them, as everywhere else.
- Headings in Super admin's People and App, an opened space, and Admin →
  People now look and are spaced like Settings and Progress.
- To check by hand: Open on a space and Back to Spaces; deleting a
  suspended former member. Feedback isn't in backups yet.
- Released without running the test suite, at the owner's request.

## 0.551 — 3 November 2026

**Material and My space say which one you're in.**

- Under the Decks / Cards tabs, one line: in Material, "{your space}'s
  decks and cards, shared with its teachers."; in My space, "Only you see
  these. Copy or move them to the space when they're ready."

## 0.550 — 3 November 2026

**Teaching: Material and My space. Students no longer have a My space.**

- In Teaching, **Decks** and **Cards** become two tabs: **Material**, the
  space's own decks and cards and nothing that is only yours, and **My
  space**, your own. Inside each, the same row of tabs as the card screen
  chooses between Decks and Cards. The Space / My space switch is gone.
- **Students** no longer have a My space: it's gone from the You menu, and
  they can't make decks or cards. What students had made there is deleted
  the first time this release runs.
- **Nobody practises My space decks in Learning** any more; the My space
  group there is gone. My space is a place to prepare material, then copy
  or move it into the space.
- A My space deck no longer holds cards borrowed from courses.
- A teacher who stops teaching keeps their My space, hidden, for when they
  teach again.
- Released without running the test suite, at the owner's request.

## 0.549 — 3 November 2026

**Moving your own material into the space, and practising it from Learning.**

- **Copy or move into the space.** In Teaching → Decks → My space, each
  deck's tile has **Copy to the space** and **Move to the space**. Moving
  leaves nothing in My space; copying keeps your version, separate from
  then on. Either way you can tick the courses to put it in, or none for
  now. A single card can be copied or moved too, from its own screen, into
  any deck of the space you can change.
- **Practise from Learning.** "Practise this myself" now lives in Learning,
  in the My space group: a tick beside each of your decks. Decks switched
  off stay listed there, so they can be switched back on.
- **Cards from your courses** are chosen on a My space deck's screen as
  before, and now work without tapping Edit.
- **The Teaching toggle** says your space's name instead of "Space".
- **The invitation link** sits in the same box as the join codes, across
  the full width, with Copy and Replace underneath.
- Released without running the test suite, at the owner's request.

## 0.548 — 3 November 2026

**The You menu's toggle is back in shape.**

- In 0.547, Learning, Teaching and Admin were squeezed into slivers at the
  left of the toggle, with Super admin stretched across. They are back on
  one row, evenly spaced, with Super admin full width underneath.
- Released without running the test suite, at the owner's request.

## 0.547 — 3 November 2026

**Super admin: the app admin's own tools, in every space.**

- A new **Super admin** button in the You menu, on its own full-width row
  under Learning, Teaching and Admin. Only app admins see it, whichever
  space they are in.
- Super admin holds what belongs to the whole app: **Spaces**, **People**
  (everyone in every space, grouped by space, with one search across all
  of them, and a new key, suspend, reactivate or delete for anyone),
  **Reports** (learners' reports from every space, to read and dismiss),
  and **App** (backups, restore, clearing).
- **Admin** is now only about the space you're in, for space admins and
  the app admin alike.
- Released without running the test suite, at the owner's request.

## 0.546 — 3 November 2026

**A space's storage, and the whole space in one file.**

- In Admin → Spaces, each space now shows how much it holds: people,
  courses, decks, cards, recordings and pictures, and about how many
  megabytes. A recording used by two spaces counts in both.
- **Export this space** saves the whole space as one file: its people,
  courses, decks, cards, recordings and pictures. Nobody's My space is in
  it. It's for keeping; there's no restoring a single space yet.

## 0.545 — 3 November 2026

**My space: everyone's own decks and cards.**

- Everyone has a **My space**: a private place for their own decks and
  cards. Nobody else sees it, not a teacher, not the space's admin, not
  you.
- **Learners** find "My space" in the You menu, next to Learning. It is the
  same screens teachers use, showing only their own decks and cards.
- **Teachers** get a Space / My space switch at the top of Decks and Cards
  in Teaching, to prepare material privately. A My space deck can be
  copied to the space for a course; the copy and the original are
  separate from then on.
- Each My space deck has **Practise this myself**, ticked when it is made.
  Practised decks appear in Learning as one more group, **My space**, and
  are dealt in the same daily sessions as courses. The deck list says
  "Not practised" on the ones left out.
- A My space deck can also hold **cards from your courses**: the same
  card, practised once. If the course stops carrying it, it drops out.
- Only a space's teachers and admins now make decks for the space;
  everyone else makes theirs in My space.

## 0.544 — 2 November 2026

**Space admins run their own space.**

- A space admin sees Admin and Teaching for their space: they can make
  courses, add people and make them teachers or students, issue a new key
  to someone who lost theirs, read learners' reports, and see and edit all
  of the space's decks and cards. Deleting courses and people, backups,
  and everything about the space itself stay with you.
- **Suspending.** A space admin can suspend someone: they can't sign in,
  come off their courses, and appear under **Former members**, where they
  can be reactivated and put back on their courses. Only you can suspend a
  space admin, or give one a new key.
- **Leaving.** Anyone but you can leave their space from Settings, which
  suspends them in the same way.
- **Deleting an account** — your own, or someone's by you — now keeps what
  they made for the space, under their name, and leaves a record under
  Former members. Their My space and practice history go. A space admin can
  hand a former teacher's decks and cards to another teacher.
- **Invitation link.** The space's link sits at the top of People, to copy,
  or to replace when it has gone too far.
- **Deleting someone else's deck or card** first says who made it, and that
  it leaves every course for every student.
- **Saving your key.** Right after signing up, and the first time someone
  signs in to an account another person made, they tick "I've saved my key
  somewhere safe" before carrying on. The sign-in page says who to ask about
  a lost key: your space's admin, or contact@manytongues.co.

## 0.543 — 2 November 2026

**Spaces can be created, each with its own address.**

- In Admin, a new **Spaces** tab (yours only) lists every space. Create one
  with a name, an address such as `manytongues.co/lingua-academy`, and its
  first space admin, whose sign-in key you're shown to hand over. Later you
  can change its name, address, logo and colour, choose its admins, close
  it, reopen it, or delete it for good after typing its name.
- A space's address shows its own sign-in page, with its name, logo and
  colour. A colour too faint to see is ignored, and the Spaces tab says so.
- Making an account now needs a code: a space's invitation link, or a
  course code from a teacher. The code decides which space the account is
  in. The old single sign-up code is gone.
- Signing in with a key, or using a code, from another space says whose it
  is, with a button to go there or to make a new account here. Someone
  signed in who follows another space's invitation is asked what they meant.
- Once signed in, the address always shows your own space. The space's
  name and logo are at the top of the You menu.
- A closed space's people see "This space is closed" until it reopens.
- Deleting an account now also erases its practice history from the server.
- **To do by hand:** if the server has a `SIGNUP_CODE` setting, remove it.
  It no longer does anything.

## 0.542 — 2 November 2026

**Spaces, underneath. Nothing changes on screen.**

- Everything in the app now belongs to a space: the first one, called
  Main, holds everything there is today. The server refuses anything that
  crosses from one space to another, and checks of every kind of request
  prove it.
- Nobody will notice a difference yet. Creating spaces, and their
  addresses, come next.
- Two gaps found while checking, both only reachable by the app admin, are
  closed: deleting a person from another space, and exporting another
  space's cards.

## 0.541 — 2 November 2026

**A deck's numbers come from one teacher, chosen on the deck.**

- A course with two teachers who both had numbers gave its students every
  number twice, once in each teacher's words and voice. Now each number
  comes once.
- A deck that holds numbers has a new choice on its screen, **Numbers
  from**: the deck owner's own numbers, or any other teacher's who has
  numbers in that language. It starts on the owner's. Changing it takes
  effect for students the next time their app checks in.
- A teacher with no numbers of their own can make a numbers deck from a
  colleague's numbers instead of writing their own.

## 0.540 — 31 October 2026

**Everything since 0.521 checked, and two bugs it found fixed.**

- A card in no deck: choosing its first deck no longer closes the list of
  decks, so several can be picked in one go.
- A card being read no longer fails to open outside a full browser (as in
  the app's own checks).
- The app's checks now describe it as it is since 0.521: the version and
  sync in their new places, one Settings screen, the deck screen with
  Manage cards, and locks set aside. All of them pass.

## 0.539 — 30 October 2026

**The transliteration on a card being read is as wide as its words.**

- Read, the transliteration or pronunciation note is plain text taking
  only the room it needs; the recordings fill the rest of its line at the
  right, wrapping underneath when there isn't room. A long note takes the
  line it needs, with the recordings below it at the right.
- Checked in a browser with a two-letter and a long note.

## 0.538 — 30 October 2026

**Recordings really do share the transliteration's line now.**

- On a card being read, the transliteration or pronunciation note and the
  first recordings sit on one line, level with each other; recordings
  that don't fit wrap underneath, at the right. 0.537 still pushed them
  all below, because the line's two halves asked for more than its width.
- Checked by opening the card screen in a browser.

## 0.537 — 30 October 2026

**Recordings share the transliteration's line on a card being read.**

- The first recordings now sit on the transliteration or pronunciation
  line, at its right; only those that don't fit carry on to the next
  line, still at the right. (0.536 put them all on the line below.)

## 0.536 — 30 October 2026

**Every recording on a card being read, in line with its words.**

- Read, every recording of an answer has its own button — Regular ones
  first, then Slow — centred on the transliteration or pronunciation line
  at its right; any that don't fit carry on to the next line, still at
  the right.
- While editing, a further answer in the language has its − at the very
  right and its box filling the rest of the line, as English's do.
- Exercises still offer one Regular and one Slow.

## 0.535 — 30 October 2026

**A card being read plays its recordings the way a practice question does,
and says when it is in no deck.**

- Read, an answer's recordings use the same player as the exercises, at
  a button's size at the end of the transliteration line: Regular, and
  Slow with its own icon, where there is a slow recording.
- A card in no deck shows the attention panel under Decks: "Not in a deck
  yet, so no students can see it." Read, it is the message alone; while
  editing, the way to add it to a deck is inside the panel.
- To check by hand: a card with a regular and a slow recording, read; the
  exercises' player still looks as before; a card in no deck, read and
  edited.

## 0.534 — 30 October 2026

**Play buttons on a card being read are proper buttons, at the end of the
line.**

- Read, each recording of an answer is the app's usual square icon
  button — play, and pause while it plays — at the right end of that
  answer's transliteration or pronunciation line. A recording that can't
  be found says so.

## 0.533 — 30 October 2026

**A card being read: bigger words, recordings that play in place, images
full screen.**

- Read, the card's name, each answer in the language and English are one
  larger size; the transliteration or pronunciation note is a step
  smaller, in italics.
- An answer's recordings are play buttons beside its transliteration and
  play right there; recording is still done while editing.
- Image thumbnails are twice the size and open full screen; a tap or
  Escape closes them.
- To check by hand: Vietnamese, Arabic and Hebrew cards read; playing
  recordings; opening an image on a phone.

## 0.532 — 30 October 2026

**A card being read looks like a dictionary entry, not a form.**

- Read, the Basic tab leaves out anything empty — no more "None" rows —
  and its lines are the height of their words, with no room kept for the
  buttons that only show while editing.
- Each answer's script stands large, with its transliteration or
  pronunciation note in grey italics under it and its recordings as small
  play chips beside that; further answers follow straight underneath.
- English's accepted meanings read on one line, between dots.
- Images show as small thumbnails, which open them; with none, there is
  no Image heading.
- Editing is unchanged.
- To check by hand: a full and a sparse card read; switching between
  reading and editing; a phone.

## 0.531 — 30 October 2026

**The target language's accepted answers stack, as English's do.**

- On the Basic tab, a further answer in the language being taught goes
  straight under the one before — its box with a − beside it, then its
  transliteration or pronunciation note with its recordings — with no
  heading or line between them. With more than one, "Multiple accepted
  answers" is said under the language's heading, level with the +.
- To check by hand: removing a middle answer takes its transliteration
  and recordings with it; phone width.

## 0.530 — 30 October 2026

**English's accepted answers sit together, and empty boxes give examples.**

- On the Basic tab, a second English answer goes straight under the
  first rather than under a heading of its own; each extra one has its −
  beside it. With more than one, "Multiple accepted answers" is said
  under the English heading, both level with the +.
- The English box shows an example ("e.g. book"), and the transliteration
  or pronunciation note box says what goes there with an example:
  "transliteration (e.g. kitāb)", "pronunciation note (e.g. rising tone;
  ư like the u in ‘put’)".

## 0.529 — 30 October 2026

**A card's boxes are one height, and Content's separators are quieter.**

- The + and − beside an answer's heading are ordinary icon buttons, the
  height of a box, at the right of the heading's line.
- Every one-line box on a card is the same height: the card's name, the
  script, its transliteration or pronunciation note, and English.
- Inside Content, answers, English and Image are separated by a short
  faint stub in the middle of the gap rather than a line across; the
  full-width line is only between sections.
- To check by hand: script text still fits its box; phone width.

## 0.528 — 30 October 2026

**Accepted answers: + and − on their headings, everything on one edge.**

- Each answer after the first is headed "Another accepted answer".
- The + that adds an answer is at the right of the language's heading,
  and of English's; each further answer has its − at the right of its own
  heading. The boxes take the full width. Neither shows while reading.
- The record button is as tall as the box beside it.
- English and Image line up with the answers above them; only the dashed
  line between them is drawn short of the edges.
- To check by hand: adding and removing answers and English meanings,
  reading, and a phone-width screen.

## 0.527 — 30 October 2026

**Accepted answers on a card are compact, one heading each.**

- On the Basic tab, each accepted answer has one heading — Arabic for the
  first, "Accepted answer 2" and on after it — with its script, then its
  transliteration and the record button beside it on one line.
- Between answers, and above English and Image, a dashed line short of
  the edges, lighter than the solid line between sections.
- Read, the script stands at its size and the transliteration is quieter
  under it, in grey italics; an empty one is left out.
- To check by hand: one and two answers, read and edited, on a phone.

## 0.526 — 30 October 2026

**A teacher's card: recordings with their answer, the picture on its own.**

- The tabs on a card have no line under them and no dots on them.
- Vietnamese's pronunciation note shows an example in the empty box
  ("e.g. rising tone; ư like the u in ‘put’") instead of "(optional)".
- Tapping a field on a card or deck that is only being read no longer
  shows "You are in view-only mode".
- On the Basic tab, each accepted answer holds its script, its
  transliteration or pronunciation note, and its Recordings. The image is
  for the whole card, so it has its own Image heading after English.
- To check by hand: a card with two answers, each with its own
  recordings; the image once at the end; a Vietnamese card.

## 0.525 — 30 October 2026

**English is optional on a card that can be heard or seen.**

- On a teacher's card, the Basic tab's section is called Content rather
  than "Word or phrase". The card type keeps its name.
- Arabic, Transliteration, Add-ons, English and "Accepted answer 2" are
  headed like "Card name" above them, rather than in large type.
- English is no longer required once the word has a recording or a
  picture; its asterisk goes and the card saves without it. Such a card
  is practised only in the exercises that need no meaning, such as
  listening and matching recordings. Without either, English is still
  required.
- To check by hand: a card saved with a recording and no English, its
  tile, and that it turns up in listening exercises.

## 0.524 — 30 October 2026

**A teacher's card: a plainer Basic tab, with every part headed.**

- The selected tab on a card no longer has a drop shadow.
- The Basic tab's form has no frame and no divider at its top: it is the
  only form there, so its fields sit straight on the screen.
- Each accepted answer is headed in three parts: the language's script
  (Arabic, for example), Transliteration where the language has one, and
  Add-ons for its grammar, recordings and images. Answers after the first
  start with "Accepted answer 2", "Accepted answer 3", under a thin line.
- These headings and English use the size of the section headings in
  Settings.
- To check by hand: a card with one answer and with two, read and edited;
  a language with no transliteration; a sentence with blanks.

## 0.523 — 30 October 2026

**A deck's cards are managed on a page of their own, and locking decks is
set aside for now.**

- Opening a deck shows its cards to read, search, sort and filter. Which
  cards it holds is changed on a new Manage cards page, laid out like
  Teaching > Cards: New card, Import and the view switch, the search, then
  Select, Sort and Filter. Add existing cards opens a picker of your cards
  in the deck's language, with the built-in numbers and pronouns at the
  top; nothing changes until Done. Each card has a Remove button, and
  removing can be undone from the message that follows.
- Built-in cards are now among a deck's cards, marked Built-in: one entry
  per range of numbers, and one for the pronouns. They are added and
  removed on Manage cards and saved straight away, not with the deck.
- A deck with no cards, and Teaching > Cards with none, show a panel
  inviting you to add some instead of the search, Sort and Filter.
- Locking a deck is gone for now: there is no Lock or Unlock, and decks
  that were locked can be changed like any other. Whether a deck was
  locked is still remembered.
- Edit and Save no longer jump back to the top of a card or deck.
- A card or deck being read shows its fields as plain words under their
  labels, like a course's name and language; an empty field says "None".
- In Settings, Check is a full-size button under the version, and turns
  into a filled Reload button when a newer version is waiting.
- To check by hand: Import on Manage cards brings cards in as the file
  says rather than straight into the deck.

## 0.522 — 30 October 2026

**Courses opens as its own screen, the You menu is tidier, and empty
spots in Teaching invite you to fill them.**

- In Learning, Courses opens as a full screen with a back arrow, like
  Settings and How it works, and the arrow takes you back to where you
  were. Courses is in the You menu only in Learning; Teaching and Admin
  keep it in their bar.
- Choosing a space is now at the very bottom of the You menu, under the
  sync line, without a heading.
- In Settings, the version reads like the recordings figures above it:
  the version number large, the build and date as a quieter line under it.
- A new "nothing yet" panel replaces the plain grey lines in Teaching: a
  course with no decks, a deck in no course, and a deck with no built-in
  cards. Where students are missing out it is in the warm accent colour;
  where empty is fine it is calm. While editing, the way to fill it sits
  inside the panel.
- To check by hand: adding the first deck to an empty course closes the
  picker after that one deck, as the panel gives way to the list.

## 0.521 — 29 October 2026

**The You menu is simpler, and settings are on one screen.**

- Choosing a space in the You menu no longer closes it: the space changes
  behind the menu and you stay where you were.
- Account settings and App preferences are now one Settings screen, with
  the preferences first. It always opens at the top.
- The version number and the check for a newer one have moved from the
  menu into Settings, just above Sign out.
- Sync status and Sync now sit at the bottom of the You menu.
- Courses, Settings and How it works are bigger and easier to tap.

## 0.520 — 29 October 2026

**Edit and Save float in the corner, and the card screen tells you why
when it can't save.**

- On a card or deck, Edit (while reading) and Save (while editing) are a
  floating button in the bottom right. It shows its name when the screen
  opens and while scrolling up, and only its icon while scrolling down.
  While saving it says "Saving…". There is room at the bottom of these
  screens so it never covers anything. Create card and Create deck have
  the floating Save too.
- The bar at the top of a card now holds only the status menu, and only
  while the card is being read. A deck's top bar holds nothing on the
  right.
- Saving a new or edited card goes straight back to reading it. Adding
  another meaning still opens the next card for editing.
- Tapping a greyed-out Save says why: "No changes to save.", "Some
  required fields are missing. They're marked with *.", or "Something
  needs fixing before saving." Required fields carry a red asterisk:
  the card name, the word and its English, a sentence and its English,
  a scene's subtype and its first lines, a verb table ("Fill in at least
  one form."), and a deck's name. "Every card needs a name." is gone.
- Delete moved off the top bar to the bottom, under its own heading with
  "…is permanent and cannot be undone." and a red button: Delete card (at
  the foot of the Basic tab, while editing a saved card), Delete deck
  (at the foot of a deck being edited) and Delete course. Each still asks
  first.
- Tapping a field or tick on a card or deck being read says "You are in
  view-only mode. Switch to edit to make changes to the card." (or "the
  deck"). Recordings, tabs, exercises, Export and the status menu work as
  before.
- The Basic, Advanced and Exercises tabs sit flush under the top bar and
  no longer jump when the card scrolls.
- Draft in the status menu has its own icon, an empty dashed circle,
  instead of the pencil Edit uses.

To check by hand: on a real phone, scroll a long card and watch the
floating button; tap the grey Save on an empty card and on an unchanged
one; delete a card from the bottom of its Basic tab.

## 0.519 — 29 October 2026

**The card screen says less until it has something to say.**

- "Every card needs a name." no longer shows on a card just opened. Save
  stays grey until the card can be saved; tapping the grey Save with the
  name empty shows the line under the name. The dot on the tab waits for
  that tap too, so a new card starts with no warnings.
- The grey explanation under a Vietnamese word's pronunciation note is
  gone; the box itself now reads "Pronunciation note (optional)". It is
  still never asked in an exercise, and Arabic and Hebrew are unchanged.
- Once a second accepted answer is added with +, a small line over the
  extra boxes says what they are: "Other Vietnamese answers" (in the
  course's language) or "Other English answers". A card with one answer
  shows nothing new. On the Basic and the Advanced tab alike.

To check by hand: on a phone, open New card and tap the grey Save; add
and remove a second answer.

## 0.518 — 29 October 2026

**A card's parts are one segmented switch.**

- At the top of a card's screen, Basic, Advanced (on an advanced card) and
  Exercises are now one rounded track shared out equally, each with its
  icon above its name. The part you are on is raised, with its icon in
  green. The same whether the card is being read or edited.
- The dot that says a part has a change not yet saved sits in the corner
  of that part's segment.

## 0.517 — 29 October 2026

**The Basic tab is shorter: the Advanced box sits at the top of "This
card".**

- "Build an advanced card" is now the first thing under "This card",
  above the card's name, with no heading or explanation of its own. The
  separate Advanced section is gone. A saved sentence or scene, whose box
  cannot be unticked, still says why under it.
- The name's heading is now "Card name", without the "required" marker.
  The line "How this card is listed and searched" stays, and an empty
  name still says every card needs one.

To check by hand: open New card on a phone and look at the top of the
Basic tab.

## 0.516 — 29 October 2026

**A basic card is just the word: no grammar on it.**

- The word on the Basic tab no longer has a Grammar button (number,
  gender and the like), and a Vietnamese word no longer shows its
  classifier box there. Both are on the Advanced tab, where they were
  before.
- A saved card that already says something about its grammar or its
  classifier opens as an advanced card, so none of it is hidden.
- Saving a card as basic drops any grammar written on the Advanced tab,
  and the line under the Advanced box lists "the grammar" among what
  would be dropped, while ticking the box again still keeps it.

To check by hand: open a basic card and see the word has no Grammar
button; open a card whose word was marked feminine, plural or similar and
see it opens as advanced.

## 0.515 — 29 October 2026

**A card can be made quickly, as a basic card, or fully, as an advanced one.**

- New card opens straight onto the card screen. It no longer asks
  "word, sentence or scene?" first.
- The first tab is now called Basic. It holds the card's name, a box
  headed Advanced saying "Build an advanced card", the word or phrase
  itself (its English, recordings and other accepted answers), and its
  decks. Leave the box unticked, fill those in and save: that is a
  quick card with one form.
- Ticking the box hides the word from the Basic tab and opens the
  Advanced tab (what was the Forms tab). The word already typed becomes
  its first form. At the top are the type (word or phrase, sentence or
  scene) and the subtype; at the bottom is everything that was on the
  Settings tab, which is gone.
- The type can be changed freely until the card is first saved, then it
  is locked as before. Choosing sentence or scene on a new card says the
  word from the Basic tab will be dropped on saving; choosing word or
  phrase again before saving brings it back.
- Unticking the box brings the word back to the Basic tab and says what
  saving would drop from the Advanced tab. Nothing is lost until the
  card is saved, and ticking the box again keeps it all.
- A saved card opens as advanced when it has anything beyond one plain
  form; sentences and scenes always do, and their box cannot be
  unticked. Every new card starts as basic.

To check by hand: make a quick card on a phone and save it; make a
sentence through the Advanced tab; tick and untick the box on a card with
two forms and read the warning.

## 0.514 — 29 October 2026

**Join codes work after a restore, and removed people really go.**

- A course put back from a backup now answers to its join codes again.
  Before, the codes shown in the teaching space could be turned away as
  unknown in the learning space. Courses already restored are mended the
  first time someone uses their code.
- A join code pasted with capitals or stray spaces is accepted.
- Deleting someone who came back on a course's roster from a backup, but
  whose account no longer exists, now takes them off every course instead
  of leaving them listed.
- Deleting a course also retires its teacher code.

To check by hand: copy a join code from a restored course's teaching
space and join with it in the learning space; delete a person who was
restored from a backup and confirm they are gone from the course.

## 0.513 — 29 October 2026

**The home screen no longer scrolls when everything already fits.**

- Every screen was built a little taller than the phone, so the home
  screen always scrolled by about a thumb's width even with room to spare.
  It now fills the screen exactly and only scrolls when there is more on it
  than fits.
- On phones, the height used is the part actually on show, not the height
  with the browser's bars hidden.

To check by hand: open the home screen on a phone with only a few saved
sessions and try to scroll it.

## 0.512 — 28 October 2026

**Vietnamese is just Vietnamese, with no one accent built in.**

- The language is called Vietnamese everywhere the app names it, and
  tiếng Việt in its own words, instead of Huế Vietnamese and tiếng Huế.
- Tone practice now has all six tones. Hỏi and ngã, which used to be
  practised as one tone because they sound alike in Huế, are two again,
  as they are in the spelling. Typing a word is unchanged.
- The teaching note on tones no longer describes Huế speech. It says
  accents differ, cards carry the standard spelling, and the teacher's
  recordings teach whichever accent the teacher has chosen.
- Cards, courses, settings and numbers already made in Vietnamese carry
  over by themselves, on this device and on the server. Nothing needs
  redoing, and progress is kept.
- A phone or tab still running the previous release, until it refreshes,
  will not recognise Vietnamese material saved since this update.

To check by hand: open a Vietnamese course and look at its name and the
tone choices in a listening exercise; on a device that already had
Vietnamese cards, check they are all still there after the update.

## 0.511 — 28 October 2026

**A course's screen is laid out like a deck's, and its decks are chosen the
same way a deck's courses are.**

- In Teaching, a course opens on one sheet headed "Course", in the same
  style as a deck's or a card's screen: This course (its name and
  language), then Join code, then People (teachers and students), then
  Decks.
- The course's decks are shown as their names, each with a cross to take
  it out; "Another deck" opens the list of your decks, with a search, to
  add one. A change is saved as you tap it — there is no Edit or Save on
  this screen — and a deck's name opens the deck.
- The separate "Manage decks" screen, with its ticks and its own Save, is
  gone.

## 0.510 — 28 October 2026

**Progress and Cards lose their headings; the You menu is shorter.**

- Progress and Cards no longer have a title at the top: the section lit
  in the bar says where you are.
- On Progress, Prep mode is now at the bottom, after your decks.
- In the menu behind your initial, the languages are listed by name
  alone, without how many cards each has, so the list is shorter. The
  note under Languages now says what the choice does in plain words — in
  Learning, "Select the languages you see in your cards, progress, and
  anything you practice"; in Teaching, "Select the languages you see in
  your courses, decks, and cards. This doesn't change anything for your
  students."
- The menu's dividers are gone, except the one above the version.

## 0.509 — 28 October 2026

**Every card has a name, and the top of a card or deck says what you are doing.**

- The top bar of a card says Card while you read it, Edit card while you
  edit it and Create card while you make one. A deck's says Deck, Edit
  deck or Create deck. The name is no longer in the top bar.
- Every card has a name, whatever its kind: it is the first thing in
  "This card", and a card cannot be saved without one. Nothing fills it
  in for you, because it is asked before anything else is written. A
  scene's name is what used to be its title.
- Cards made before this keep being listed by their words until they are
  next edited, when they are asked for a name before they can be saved.
- A deck's Title is now called Deck name.
- A card's status button, beside Edit, says the status in words
  (Published, Draft…) and opens like the other menus, rather than being
  a coloured icon on its own.

To check by hand: open a card and a deck, read them and edit them, and
look at the top bar; make a new card of each kind and see Save stay off
until it has a name; edit an old word card and give it one.

## 0.508 — 28 October 2026

**Home has a proper title, and its content is no longer in a box.**

- The ManyTongues name and logo head the home screen, twice the size and
  centred, instead of sitting small in the top-left corner.
- The other tabs are headed with their own name — Progress, Cards,
  Courses — centred in the same place.
- The progress ring, the line about what is waiting and the session
  buttons sit straight on the page in one centred column, with space
  between them instead of a bordered card. With a prep set, its part and
  the everyday part are divided by a thin line.
## 0.507 — 28 October 2026

**In context is hidden in Teaching for now.**

- The bar in the teaching space no longer offers In context; it shows
  Courses, Decks and Cards. It is set aside rather than removed, and will
  come back.

## 0.506 — 28 October 2026

**Space and languages move into the menu behind your initial.**

- Choosing the space (Learning, Teaching, Admin) and which languages are
  in play now happens at the top of the menu behind your initial, "You",
  so the bar at the foot of the window no longer has a Space item.
- That menu no longer has its own Appearance switch: the look is chosen
  in App preferences, where it already was.
- Every item in the bar is now the same width, as wide as the widest; on
  a narrow phone they shrink together. Their names are a touch smaller and
  lighter, their icons a touch smaller, and the bar a little shorter.

## 0.505 — 28 October 2026

**The bar at the foot of the window is one bar again, and easier to read.**

- The sections, the space and language button, and the button with your
  initial now sit together in one see-through bar, shared out evenly,
  instead of a bar and two round buttons beside it.
- Every item has its icon above its name, in larger type. The section you
  are on is green, on a faint green ground; the others are white rather
  than grey.
- The space and language item is named after what it changes ("Space",
  or "Languages" when only the languages can change), and your initial is
  named "You".
- On a narrow phone the names come down a size, rather than wrap, when a
  space has more items than fit.

## 0.504 — 28 October 2026

**Fewer buttons at the top of a card while editing it.**

- The way out is a cross in the top left, Cancel, as on a deck being
  edited. With changes not yet saved, it asks whether to discard them
  first; without, it goes straight back to reading the card (a card not
  made yet closes).
- Save is the one save button: Save and exit is gone, and so is the
  separate Cancel on the right, which the cross replaces.
- The card's status is shown only while reading the card, not while
  editing it.

To check by hand: open a card, tap Edit, change something and tap the
cross; try again with no changes; start a new card and tap the cross.

## 0.503 — 28 October 2026

**The bar at the foot of the window, tidied.**

- Each section in the bar now has its icon above its name, with the name
  near the bottom edge, on every screen size and in every space. The bar
  is a little taller and a little narrower.
- The space and language button and the button with your initial are two
  separate round buttons now, each as tall as the bar, rather than sharing
  a pill.
- The space and language menu has more room inside it and between its
  parts, the note on what switching a language off does sits right under
  the Languages heading, and the Learning, Teaching and Admin buttons are
  a little wider.

## 0.502 — 28 October 2026

**A card or deck being read shows only what it says; changing it waits for
Edit. A deck's lock is a button by its cards.**

- On a card or a deck that is only being read, the boxes you type in once
  you press Edit have a lighter outline and ground, and their words are a
  shade softer. An empty box no longer shows its grey example (such as "For
  example: the plant"), which read like an answer.
- Ticks and choices of a few ("Keeps its capital letters", the practice
  ticks, who says a line) take the same lighter look; the one chosen still
  stands out.
- Every button that would change something is hidden until you press Edit:
  "Another deck", "Another course" and "Add custom tags"; the × on a deck,
  course or tag already added; duplicating a form, adding an accepted
  answer, the subtype's pencil, checking a card's ID, "Add a form",
  "Record", "Add image", "Add another meaning of …" and the like; and the
  on-screen keyboard button. They are all back in edit mode.
- The grammar of an answer is written out in words where its button was,
  and an unset subtype says "Not set".
- Recordings and pictures that are already on a card can still be opened,
  listened to and looked at while it is read, without the buttons to record,
  upload or remove. A line or form with none says "None.", and so do custom
  tags.
- A deck's Lock section is gone. In its place is a Lock (or Unlock) button,
  with a padlock, on the right of the Cards heading. It is dimmed until you
  press Edit; pressed then, it explains what locking or unlocking does, and
  the change is made when you save the deck, like everything else there.
- On a locked deck, New card is dimmed, and pressing it says "This deck is
  locked, so no cards can be added. Unlock it to add one."

To check by hand: on a phone, open a card of each kind and a deck and look
for anything that changes it before pressing Edit, then press Edit and
check it all comes back; lock a deck, save, and try New card; unlock it
again.


## 0.501 — 28 October 2026

**The sections and the corner menu move to a bar at the foot of the window.**

- The tabs no longer sit loose under the app's name, scrolling away with
  the page and wrapping onto a second line on a phone. In their place is a
  bar that floats near the bottom of every page, in reach of a thumb: Home,
  Progress and Cards in Learning, and each space's own sections in
  Teaching and Admin. It stays put as the page scrolls under it, and goes
  away during an exercise, as the tabs did.
- A smaller bar beside it holds what used to be in the top-right corner.
  The round button with your initial opens the same menu as before —
  sync, appearance, account settings, app preferences, how it works and
  the version — and it now opens upward, off the bar.
- Choosing a space and choosing which languages are in play are one
  button and one menu now, instead of two controls. The button shows what
  you can actually change: the space's icon if only the space can change,
  the languages' mark ("All", "AR"…) if only they can, a globe if both
  can. Somebody with one space and one language has nothing to choose, so
  the button is not there and the initial stands on its own.
- **Courses is in the corner menu** rather than a tab of its own. It is
  where you join a course or look one up, not a place you work in every
  day; one more tap away is the cost.
- The app's name stays at the top of the page, and scrolls away with it.
- While cards are ticked for a change to all of them, the tray of actions
  along the foot of the window takes the bar's place until the ticking is
  done.
- On a narrow phone the section names come down a size so they stay on
  one line; on a wider screen they carry their icons as well.
## 0.500 — 28 October 2026

**A deck is read and edited on one screen, the way a card is.**

- Opening a deck under Teaching › Decks shows it as it is saved, with an
  Edit button at the top right. Its title, courses and lock are shown in
  the same boxes and ticks you edit them with, held still until you press
  Edit. Deck settings is no longer a separate screen, and the pencil on
  each deck in the Decks list, and in a course's list of decks, is gone:
  open the deck and press Edit.
- While editing, the back arrow becomes a cross that cancels; if anything
  has changed it asks "Discard your changes?" first. Save, at the top
  right, writes everything at once and goes back to reading the deck.
- "This deck" now says which courses the deck is in, as tags like the
  decks on a card, or "Not in a course yet — nobody can see it". While
  editing, "Another course" adds one and the × on a tag takes it out.
- Deck quality is part of "This deck", after the lock, and what used to be
  "In context" (how many words appear in a phrase, and the pairings) sits
  under the score rather than under a heading of its own.
- "Numbers and pronouns" is now "Built-in cards", "Cards that come with
  the language, such as numbers and pronouns." They are chosen while
  editing, with "Choose built-in cards", and saved with the deck rather
  than on their own.
- Delete this deck is at the foot of the screen while editing; it is
  still on each deck in the Decks list too. A locked deck still cannot be
  deleted.
- The card list works the same whether the deck is being edited or not,
  and a locked deck still takes no cards in or out.
- New deck opens the same screen, already being edited, asking for the
  title (and the language, where there is a choice). Saved, it opens as
  the deck itself, where its courses and cards are added.

To check by hand: on a phone, open a deck, press Edit, change its title,
add a course and tick a part of the numbers, then Save; edit again and
cancel after a change; make a new deck; open a locked deck and edit it.

## 0.499 — 27 October 2026

**Custom session: clearer button, quieter screen, 20 questions to start.**

- The screen is called Custom session (Edit custom session when changing
  a saved one).
- The button in the top bar says Start beside its play icon. When editing
  a saved session it says Save, with a save icon.
- Nothing is marked as missing when the screen opens. Tapping Start before
  it is ready starts nothing; it shows "Choose a mode." or "Choose at least
  one deck or card." only under the sections still to fill in, and each
  goes away once that section is filled.
- Length now starts on 20 questions, and says "Pick how long you want the
  session to be." Picking minutes instead says "The session ends after 5
  minutes." (or however many). Ultimate still has no length and is not cut
  to 20.
- The numbers for questions and for minutes are now the same size.
- Under Mode, one line: "The mode sets which exercise types are asked.
  Cards you've already fully learnt are left out."

To check by hand: on a phone, open Custom session and tap Start straight
away; then compare the two rows of numbers under Length; then edit a saved
session and look at the button.

## 0.498 — 27 October 2026

**Build a session uses the card screen's pickers, and keeps a session with a tick.**

- The mode is chosen the way a card's subtype is: a button that opens the
  list of modes in a sheet, and once one is chosen, its name with a pencil
  to change it.
- Decks are chosen the way a card's decks are: a button that opens the
  list of decks, and the chosen ones shown as pills, each with a cross to
  take it out. Single cards are chosen the same way, from a second list
  with a search box at the top, and also show as pills. A session can mix
  both.
- The Everything row is gone. Choosing every deck does the same, and a
  card that is in no deck can still be chosen on its own.
- Keeping a session is now a tick box, "Save this session to reuse", under
  a section called Save for later. The name box only appears once it is
  ticked, and the session is saved when it starts. There is no separate
  Save button to remember any more. Left without a name, it is called
  after its mode and size, as before.
- The Start button is now an icon in the top bar, on the right, like the
  card screen's saves. Its name changes to "Save and start" when the box
  is ticked, and to "Save changes" when editing a saved session. Because
  an icon can't say what is missing, each section says what it still
  needs ("Choose a mode.") until it has it.

To check by hand: on a phone, build a session from one deck and two single
cards found by search, tick the box, name it and start it; then find it
under Saved sessions, edit it, and check the deck and cards come back as
they were chosen.

## 0.497 — 27 October 2026

**A deck's screen in Teaching is laid out like a card's.**

- Opening a deck under Teaching › Decks now shows the same white sheet,
  ruled into sections, with the same large headings as a card's screen.
- It opens on "This deck", with the language and how many cards it holds
  under the heading, and Export as an icon beside it — where a card keeps
  its Export by "This card". The worded Export button on the title line is
  gone.
- Numbers and pronouns, Deck quality, In context, and a new Cards heading
  over the list each have a line under the heading saying what they are
  for. Deck quality's explanation of its score now comes before the score
  rather than after it.
- How to use the list ("Tap a card to see it. Tap Select to …") sits under
  the Cards heading, next to the cards, instead of at the top of the screen.
- On a locked deck, the line saying it is locked stays under "This deck".

To check by hand: on a phone, open a deck under Teaching › Decks and then a
card, and compare the two; open a locked deck too.

## 0.496 — 27 October 2026

**Screens, menus and buttons stay inside the window.**

- With a card open, the scroll bar belongs to the card. The page under it
  — often a long list of cards — no longer scrolls behind it, so a card
  that fits on the screen no longer shows a long scroll bar, and the wheel
  no longer moves anything out of sight. The same holds under every
  full-screen view, question and sheet in the app.
- A card's status menu opens back across the screen from its button,
  instead of off the right-hand side of a phone. Every menu that drops
  from a button — the filters, the corner menu, the space selector, a
  blank's values — now checks it fits once it opens, and moves back into
  the window, or scrolls, if it does not.
- A button whose words are longer than the screen is wide — "Add another
  meaning of …" and "Add another Vietnamese word for …" on a card with a
  long name — now takes a second line inside the button instead of
  running off the side. This applies to every row of buttons, and to the
  buttons along the foot of a screen.

To check by hand: on a phone, open a card from a long list and scroll;
open its status menu; open its Settings tab on a card with a long name.

## 0.495 — 27 October 2026

**Progress is laid out like the card editor.**

- Each part of Progress now has the card editor's large heading, with
  what it is for straight underneath, and a thin line between one part
  and the next. The screen is on the same plain sheet as the editor.
- The lines at the top saying what moved today and this week have a
  heading of their own, Lately, instead of sitting above everything
  without one.
- Nothing on the screen does anything different; the screen is a little
  longer, so there is slightly more to scroll on a phone.

To check by hand: open Learning > Progress in light and dark, and compare
it with a card open in the editor.

## 0.494 — 27 October 2026

**App preferences no longer has a Language section.**

- The "Learning" language choice is gone from App preferences, with the
  Language heading over it. Every card carries its own language, so it
  changed nothing about what was practised: with one language the app sets
  it from the course, and with several the language switch in the top bar
  decides what is practised. All it did was decide which language that
  switch listed first.
- The app still keeps a language of its own for the rare thing that
  carries none, and takes it from the courses, as before. A language
  picked here in the past no longer holds it: when all of someone's
  courses are in one language, the app follows them.

To check by hand: open App preferences and see Appearance and Feedback
only; with courses in two languages, the top bar's switch still chooses
what is practised.

## 0.493 — 27 October 2026

**Build a session is one screen.**

- Building a session, and changing one you saved, used to take three
  steps: the mode, then the cards, then the length. All of it is now on a
  single screen, in sections headed Mode, Cards, Length and Keep this
  session, laid out the way the card screen is, with the same headings
  and the same line under each saying what it is for.
- Everything chosen stays in view, so changing a saved session's length
  no longer means walking through its mode and cards first.
- The button at the foot says what is still missing (choose a mode,
  choose a card, choose a length) until there is nothing left, then
  starts the session, or saves the changes to a saved one.
- Ultimate, which has no length to choose, says so under Length.

To check by hand: open Build a session on a phone, choose a mode, some
cards and a length, and start it; then edit a saved session and save a
change.

## 0.492 — 27 October 2026

**ManyTongues has a logo: the dialect map.**

- The logo is a handful of hand-drawn, overlapping zones in four colours
  on dark teal, like a map of where one way of speaking shades into the
  next, with no hard borders.
- The browser tab shows the logo on its own, without the name.
- The icon on a phone's home screen, and the one an installed app uses,
  is the logo in place of the old Arabic letter.
- The first screen shows the logo above the name, and the name in the
  top corner of the app has the logo beside it.
- A home screen that already has the app may keep the old icon until the
  app is removed and added again; that is the phone's choice, not the
  app's.

To check by hand: open the app in a browser and look at the tab; open the
first screen and the app itself; add it to a phone's home screen.

## 0.491 — 27 October 2026

**The app is called ManyTongues.**

- Everywhere the app shows its name, it now says ManyTongues instead of
  Taleb33: the first screen, the top of every screen, the browser tab,
  the invitation to add it to your home screen, and the name it gets once
  added there. A file of your data saved from the app is named after it
  too, and so is the note at the top of an exported deck.
- An app already added to a home screen may keep its old name under the
  icon until it is removed and added again; that is the phone's choice,
  not the app's.

To check by hand: open the app in a browser and on a phone; the tab, the
first screen and the top of the app say ManyTongues.

## 0.490 — 27 October 2026

**Account settings says plainly what is kept on this device, and lets you
fetch the rest or clear it.**

- The "Storage" section is now "Recordings and pictures on this device",
  with "Saved here so you can keep practising without an internet
  connection." under it. It counts the cards' pictures as well as their
  recordings, and the space both take. When nothing is kept it says
  "Nothing saved yet." instead of "0 recordings, —.".
- What is still to come is said in full: "12 recordings and 3 pictures
  aren't on this device yet. Until they are, you'll only hear those
  questions when you're online."
- The download button is "Download all recordings and pictures (about
  2 MB)", with the size worked out from the files themselves before you
  tap. It fetches pictures too now. While it runs it shows a percentage;
  when it finishes it says "Done. You can now practise everything
  offline."; if some files fail it says how many, and the button becomes
  "Try again (about …)".
- When everything is already here, there is no download button, just
  "Everything is on this device. You can practise offline."
- A new "Remove from this device" button clears every saved recording and
  picture, after asking: "This frees 3.4 MB. Recordings and pictures
  download again when you practise, so this number will grow back over
  time."
- In a browser that gives the app very little room, the section says so
  in plain words and suggests leaving a private window.
- Pictures the server doesn't hold are left out of what is still to
  download, the way recordings have been since 0.489.

To check by hand: on a phone, open Account settings, download, then remove,
and watch the figures change each time.

## 0.489 — 27 October 2026

**Recordings: the offline count is right, failed downloads are said, and
teachers are told about recordings the server has lost.**

- In Account settings, the line saying how many recordings are not on this
  device yet now updates as soon as one is saved, including the ones a
  session downloads before it starts and the ones played during it. It used
  to lag, so it could say "1 recording not on this device yet" while the
  Download button, finding nothing to fetch, said everything was already
  here.
- When downloading for offline fails for some recordings, usually because
  the connection dropped, the section now says "N recordings couldn't be
  downloaded. Check your connection, then try again." and the button
  becomes Try again. It used to say everything was already on the device.
- A recording a card names but the server doesn't hold (cards imported
  without their recordings, an older backup restored, an upload that went
  wrong) is no longer counted for students as "not on this device yet":
  no download could ever bring it.
- Teachers are told instead. Such a card shows a "Recording missing" pill
  in Teaching › Cards, its deck says how many of its cards are affected,
  the card editor says "This recording didn't reach the server. Record it
  again." beside the recording, and a red banner across the top of
  Teaching says "Some recordings didn't reach the server. Record them
  again so students can hear them." until every one is fixed. Its button
  opens Teaching › Cards showing just those cards, using a new
  "Missing from the server" choice under the Recordings filter.
- If the teacher's own device still has a lost recording, it sends it to
  the server again by itself, without anyone having to record it twice.
- On a card's tile, the status badges are now shown in full over two lines
  instead of being cut off ("Ready for re…").

Trade-off: a recording that is on the server but damaged still counts as
there; this only catches recordings that are missing.

To check by hand: open Teaching on a phone with a card whose recording is
missing (for example, one imported from a file exported without
recordings), tap the banner's button, and open the card; then, as a
student, check Account settings no longer counts that recording.

## 0.488 — 26 October 2026

**Course settings, deck settings, prep mode, clearing data and the number
screens are laid out like the card editor.**

- Course settings, Deck settings (and New deck), Prep mode, Clear data, and
  the teacher's number screens — Number system, Telling the time, Correct
  how a number is said, a number written out, and Check a number — now use
  the card editor's large section headings and its field-name style.
- Course settings and Deck settings gain a first heading, "This course" and
  "This deck", over the name and language, the way the editor heads a card
  with "This card".
- Wherever a line explains a section or a field, it now sits straight under
  the heading, before what it explains: the language of a course or deck,
  the join codes, who is in a course, locking a deck, the courses using a
  deck, the day and target of a prep, and the admin key.
- Lines that react to what was just chosen — "A deck needs a title", "Pick a
  day from tomorrow on", how many courses are about to change — still come
  after, next to the thing they are about.
- The student join code on a teacher's own course page now has its
  explanation above the code too, since the code box is shared with Course
  settings.

To check by hand: on a phone, open each of these screens and compare them
with a card's edit screen — in particular Course settings with its two join
codes, and a deck's settings with Lock and Courses using it.

## 0.487 — 26 October 2026

**App preferences is laid out like the card editor too.**

- Language, Appearance and Feedback now have the same large heading as the
  sections of the card editor and Account settings, and Theme, On-screen
  keys and Sounds use the same field-name style.
- The line explaining On-screen keys and Sounds now sits straight under the
  field's name, before the choices, instead of after them.

To check by hand: open App preferences on a phone and compare it with
Account settings.

## 0.486 — 26 October 2026

**Account settings is laid out like the card editor.**

- Each part of Account settings — Your account, Storage, Sign out and the
  Danger zone — now has the same large heading as the sections of the card
  editor, and each field inside has the same name style.
- The line explaining a section or a field now sits straight under its
  heading, before the box or button it explains, instead of after it.
- The Danger zone is still shut until opened; its heading is now the thing
  you tap, the way a folded form opens in the editor.

To check by hand: open Account settings on a phone, open the Danger zone,
and compare it with a card's edit screen.

## 0.485 — 26 October 2026

**A Vietnamese card says nothing that belongs to Arabic.**

- The list of subtypes describes each kind of word in Vietnamese terms. It
  gave Arabic examples (Abu Khaled, Nablus) and promised forms no
  Vietnamese word has: a verb's persons, an adjective's forms beside a
  noun. Now a noun mentions its classifier, a verb the đã, đang and sẽ in
  its table, and a pronoun the family words used as one (anh, chị, em).
- On the Forms tab, the line under the heading no longer says a form is
  "such as its plural or its feminine". In Vietnamese a form is one way of
  saying the word, such as to someone younger or to an elder. Arabic and
  Hebrew keep their line.
- The Classifier box is only on nouns, and on a word whose subtype is not
  chosen yet. It was on every card, verbs, names and sentences included. A
  box that already has something in it stays, whatever the card is.
- The Exercises tab no longer lists "Example → choose" on cards that can
  never be asked it. It asked for "an example on the verb card", which a
  Vietnamese card has nowhere to write. The same in Arabic and Hebrew: it
  is listed only on a verb's subjunctive forms, the only ones it asks.
- A student opening a Vietnamese card no longer reads "Person, animal or
  thing: a thing" and "Number: N/A". Every card is saved with those
  whatever its language; they are now left out where the language does not
  use them and nobody chose them.
- Choosing a noun blank in a sentence, the note that said "The Arabic is
  the same in all three" names the card's own language.

To check by hand: on a phone, start a Vietnamese card and read the subtype
list; make it a verb and see no Classifier box; open a saved Vietnamese
noun's Exercises tab.
## 0.484 — 26 October 2026

**A card's buttons are icons on its top line, and Meanings moves to
Settings.**

- The card's buttons are back on the same line as its name, on the right,
  as icons: the status, Edit, and while editing Delete, Cancel, Save and
  Save and exit. Each says what it does when you hover over it. The name
  is cut short to one line to make room, rather than wrapping.
- The status shows as an icon in its colour: a tick for published, a
  pencil for a draft, an eye for ready for review, and arrows for changes
  not yet published. The menu it opens still says it in words.
- Export is now by the "This card" heading, on the right.
- The summary at the top of Overview — the card's words, the forms
  written, its status and how many exercises are ready — is gone.
  Overview starts with "This card".
- Meanings, with the clue now back inside it, and the buttons for another
  meaning or another word, are on the Settings tab.

To check by hand: a card with a long name on a phone, read and while
editing; hover over each icon; export a card you are only reading.

## 0.483 — 26 October 2026

**A course's teacher code goes only to its teachers.**

- One of the server's answers about a course, which any student of the
  course could ask for, still carried the teacher code — the code that
  makes whoever holds it a teacher of the course. No screen showed it, but
  it was there to be read. That answer now carries neither code. Teachers
  still see both codes on their course screen, and the administrator in
  Administration, as before.
- Because it could have been read, it is worth replacing every course's
  teacher code: in Administration, open each course and press New beside
  its teacher code. Teachers already in a course stay in it; only someone
  joining afterwards needs the new code.

To check by hand: as a teacher, a course still shows its student and
teacher codes; in Administration, both codes show and New replaces the
teacher code.

## 0.482 — 26 October 2026

**A card opens on what it is, in four tabs.**

- A card's screen is now four tabs: Overview, its words, Exercises and
  Settings. It always opens on Overview.
- Overview starts with the card as a student meets it — the word large,
  how it is said, what it means, its picture and a play button for its
  recording — and one line saying whether it is published, how many of
  its exercises are ready, and the one thing that would open the most of
  the rest. Tapping that line opens Exercises. Under it: the type of
  card, its subtype, its decks, and the buttons for another meaning or
  another word.
- The second tab is named for the card: Forms on a word, Table on a verb,
  Sentence on a sentence, Lines on a conversation, Text on a text.
- Exercises starts with a short list of the card's forms, each with its
  two ticks — on its own, in sentences — in place of the ticks that used
  to sit under every form. The exercises to try come after it.
- Settings holds what most cards never need: capital letters, the clue,
  and the card's ID and tags. A conversation or a text has no Settings
  tab.
- While editing, a tab with an unsaved change or something stopping the
  save gets a small dot, so nothing is missed on a tab you are not looking
  at. One Save still saves everything.

To check by hand: open a word, a verb and a conversation, read and then
edit, on a phone as well; change something on two tabs and look for the
dots; save and see them go.

## 0.481 — 25 October 2026

**A card's screen is tidier: Delete at the top, and its exercises in a
section of their own.**

- Delete this card has moved from the foot of the form to the top of the
  screen, as a red bin beside Cancel and Save. As before, it is only there
  while the card is being edited.
- "Try an exercise" is now a section called Exercises, headed like the
  others on the card. Its exercises are grouped under the level each one
  belongs to, using the level names Progress shows, two to a row.
- A conversation or a text no longer has the small lines of guidance under
  its heading ("What it is and who is in it.", "A name, and two lines or
  more." and the like). It opens with just the heading.

To check by hand: open a saved word card and a conversation, read and
then edit, and look at the top bar and the Exercises section, on a phone
as well.

## 0.480 — 24 October 2026

**"Found as" keeps its meanings apart too.**

- Under "Words this teaches" in the editor, a word found in the sentence
  in another of its forms (a plural, a verb's other person) says "found as"
  with that form's meaning in brackets. Where the form had more than one
  meaning, they ran together there, as the answers did before 0.479. They
  now have the dot between them.

To check by hand: a phrase holding the plural of a word whose plural has
two meanings.

## 0.479 — 24 October 2026

**The words a phrase teaches keep their answers apart.**

- Under "Words this teaches", a word card with more than one accepted
  answer showed them run together, as if they were one word: كتابسفر. They
  now have a dot between them, كتاب · سفر, both in the editor's list and on
  the card's own screen. The same goes for a word with more than one
  meaning.
- Because the dot now sits between a card's answers, the cards themselves
  are set apart differently: one to a line on the card's screen, a comma
  between them under a sentence's lines, and a dash before "found as" in
  the editor.

To check by hand: a phrase that teaches a word with two accepted answers,
in the editor and on its screen.

## 0.478 — 24 October 2026

**A scene has no "Where it happens" any more.**

- Making or editing a conversation or a text no longer asks where it
  happens (or, for a text, what it is about). A scene is its name, the
  people in it and its lines.
- A scene that already had something written there loses it the next time
  it is saved. Until then it keeps it.

To check by hand: open a conversation and a text in the editor; neither has
the box, and saving one that had a setting clears it.

## 0.477 — 24 October 2026

**In Teaching, reading a card and editing it are the same screen.**

- Opening a card in Teaching now shows the card editor itself, with every
  field locked. Anything added to the editor shows up when you read a card
  too, because it is the same screen. Folds, recordings and links to
  other cards still work while it is locked.
- Edit unlocks the whole card in place. While editing, the top of the
  screen has the status, Cancel, Save and Save and exit. Cancel locks it
  again — asking first if anything was changed, and then putting the card
  back as it was saved. Save and exit saves and goes back to the list the
  card was opened from.
- The status menu is in the editor too, beside the saves. It is off while
  there are unsaved changes: save first, then publish.
- The line about sentences waiting for review sits over the card, and Try
  the exercises under it, while reading and while editing.
- The old reading screen's "Where it lives" is not repeated: the editor's
  own Decks section, ID and tags say the same.
- Students' card screens, and an administrator reading a reported card,
  are unchanged.

To check by hand: open a card, play a recording and open a fold while it
is locked; press Edit, change something, press Cancel and check the card
is back as it was.

## 0.476 — 24 October 2026

**"Words this teaches" finds every word, and one-word replies too.**

- On a long sentence or text, the list stopped at 24 words and kept
  whichever cards came first in your collection, not first in the text.
  The rest went missing with nothing to say so, which looked as if a word
  was not found because its harakat were different. Every word with a card
  is now offered, in the order it comes in the text. Harakat never were the
  cause: عَفْواً and عفواً find each other either way round.
- A conversation line of one word, like "عفواً", now shows "Words this
  teaches", so the reply can be ticked as teaching the word's card. Before,
  the box did not appear on a one-word line at all.

Trade-off: a long text now gives a long list to go through.

To check by hand: a long text card offers its later words; a one-word line
in a conversation offers its word.

## 0.475 — 24 October 2026

**"A new version is ready" is said in the band across the top.**

- The message that a new version of the app is ready, with its Later and
  Reload buttons, now shows in the coloured band at the top of the
  window, the one 0.474 added, instead of floating near the foot of the
  screen. It no longer waits for the Undo bar to go before showing.
- As before, it is not shown in the middle of an exercise, where a reload
  would lose the answer being typed, and Later puts it away.

To check by hand: after a new version is deployed, open the app and see
the band at the top with Later and Reload; press Later and see it go.

## 0.474 — 24 October 2026

**Work not yet sent is said in a band across the top of the screen.**

- When cards you wrote in Teaching are saved on this device and waiting
  for a connection, that is now said in a solid coloured band across the
  very top of the window, above the app's name, the space buttons and the
  menu, instead of as a line inside the space. Everything else moves down
  to make room, so the band covers nothing, and it goes as soon as the
  cards are sent.
- Problems you reported about a card without a connection are said the
  same way, in Learning too. Before, they were mentioned only inside the
  menu at the top right.

To check by hand: on a phone, turn off the connection, write a card in
Teaching, and see the band appear at the top with the menus below it;
turn the connection back on and see it go.

## 0.473 — 24 October 2026

**Save waits until there is something to save.**

- In the card editor, Save and Save and exit stay greyed out until
  something on the card changes. A new card waits for something to be
  written; a card you opened waits for an edit. After Save they are grey
  again until the next change.

To check by hand: open a card in the editor and see both saves greyed
out; change one letter and see them come on.

## 0.472 — 24 October 2026

**Save without closing a card, and a card's status where you look for it.**

- The card editor has two buttons: Save, which saves and keeps the card
  open to go on with it, and Save and exit, which saves and closes it.
- On a phone, the editor's two buttons, and Export, the status and Edit
  on a card's screen, sit on a line under the screen's title. On a wide
  screen they are back on the title's line, at the right.
- The status beside Edit is the app's own menu button now, the same
  height as Export and Edit, and it opens the app's own menu rather than
  the phone's list of choices.
- In list view, a draft, or a card with changes waiting, shows its status
  in a small pill before its word. In table view, Status is the first
  column. A card students simply have shows nothing there.

To check by hand: Save on a new card, then Save again — the second save
changes the same card rather than making another. And a card's screen
on a wide window and on a phone.

## 0.471 — 24 October 2026

**The subjunctive's examples say what they are for.**

- On a verb card, the heading over the subjunctive's examples now reads
  "How subjunctive is practised" instead of "How these forms are
  practised".

To check by hand: open a Palestinian Arabic verb card and look under the
subjunctive.

## 0.470 — 24 October 2026

**A text's sentences ask for the transliteration before the English.**

- Writing a sentence of a text, or a line of a conversation, the boxes now
  run Arabic, transliteration, English, the order they are shown in
  everywhere else in the app. The English used to come second.

To check by hand: open a text card's editor and see the three boxes in
that order.


## 0.469 — 24 October 2026

**A subjunctive example is written as a sentence you would say.**

- On a Palestinian Arabic verb card, the examples under the subjunctive
  are now three plain boxes. You write one ordinary sentence for any one
  person, with one of the forms above in it: لازم تاكلي, laazim taakli,
  "you must eat". There are no chips to tap and no gap to drop in, and
  "Whose wish is it?" is gone: "I want her to eat" already says whose it is.
- The app finds the verb and the person, and shows underneath how the
  example comes out for two other persons ("لازم آكل — I must eat"), so
  you can see it was understood before saving. Students are asked exactly
  as before.
- When the app can't understand an example, one line under it says
  what's missing, for example "The English says “I”, but تاكل is
  “she”." The verb can't be saved until it is fixed. As before, a verb
  with subjunctive forms needs at least one example.
- Examples written before keep working, and now show as a sentence.
- Trade-off: the Arabic has to use a form exactly as it is spelt in the
  table (harakat aside), and the English has to say who (I, she, her…) and
  use the verb as in its name ("eat" or "to eat"). English like "before
  she eats" or "let him eat" still can't be written, as before. An example
  you reopen shows its English the way students see it, so "you must eat"
  comes back as "You (f) must eat".
- Sentence cards are unchanged: a blank that takes the subjunctive still
  uses the person, verb and to + verb chips in its English.

To check by hand: on a verb card, fill in the subjunctive forms, write
"لازم تاكلي" and "you must eat", and check the two lines under it; then
change the English to "I must eat" and check the line saying what's wrong.

## 0.468 — 24 October 2026

**Words with more than one accepted answer are practised in sentences.**

- A word card that accepts more than one answer, such as تمام or منيح, or
  كيف حالَك؟ or كيفَك؟, was never put into a sentence for students to fill
  in, even when the teacher had linked the sentence to it. Now it is.
- In a sentence, the right answer is the one the sentence says. In "أنا
  تمام" the student is asked for تمام, and منيح is marked wrong there.
  Questions that aren't asked inside a sentence still accept every answer.
- A sentence card with two accepted answers is shown to students as the
  one that holds the word, rather than both run together.
- For teachers, "Words this teaches" in the card editor now offers these
  words, and the check under a sentence no longer says nothing teaches
  them. The In context tab and a deck's In context section find them too.
- Those same screens now go by the word type the teacher picked. A
  Vietnamese word of two syllables, such as cà phê, was treated there as a
  phrase, so it was never offered or counted.
- Deck quality: a word with two answers counts as recorded only once each
  answer has its own recording, and the same goes for pronunciation.
- The notes for 0.463 no longer mention switched-off conversations.
  Teachers can't switch a conversation off, so there was nothing to count.
- Trade-off: students meet more sentences. A sentence can wait a little
  longer before it comes up, until the student knows these words, as it
  already does for every other word. Some deck scores drop where a second
  answer has no recording.
- To check by hand: practise a word with two answers that has a linked
  sentence, and see that the gap asks for the answer the sentence says.


## 0.467 — 23 October 2026

**A card's buttons sit under its title.**

- On a card's screen in Teaching, Export, the status and Edit are now on
  a line of their own under the card's title. Beside it, on a phone, they
  squeezed a long title down to one word a line.

To check by hand: a card with a long title, on a phone.

## 0.466 — 23 October 2026

**A sentence with a feminine word asks the feminine.**

- In the exercise where a student fills a word into a sentence, a sentence
  like "آسفة، مش فاهمة." linked to فاهم / فاهمة used to ask for فاهم, with
  the ة left showing after the gap: "آسفة، مش ____ة.". It now asks for
  فاهمة, the word the sentence actually has. The same goes for every pair
  made with ة (تعبان / تعبانة, آسف / آسفة).
- A word with something glued on, such as كتابك or الوظيفة, is still asked
  as the plain word, as before.
- "Words this teaches" in the card editor names the same form the exercise
  will ask, as the deck quality score already does since 0.463.
- To check by hand: practise a deck with a feminine sentence linked to a
  masculine/feminine card, and see the gap asks the feminine.

## 0.465 — 23 October 2026

**A card is a draft until you publish it.**

- Every card is now Draft, Ready for review or Published, and only
  published cards reach students. A card you make starts as a draft.
- A card's screen in Teaching has a status menu beside Edit, where you
  mark a card ready for review or publish it.
- Changing a published card doesn't change what students have. Your
  changes wait, as a draft or ready for review, until you choose Publish
  changes, or Discard changes to drop them. Unpublish takes a card away
  from students and keeps it as a draft; their progress on it comes back
  if you publish it again.
- A card's decks, its ID and its tags are not part of the changes that
  wait: changing them applies straight away, for students too, because
  other cards find a card through them.
- Card lists show a badge on drafts and on cards with changes waiting,
  and the table view has a Status column.
- Every existing card is Published, so students lose nothing. Cards made
  by the Pronouns screen or by splitting a card's meanings are published
  straight away, as before, and so are changes made from the lists
  (tagging cards, adding them to decks).
- Cards brought in by Import are Ready for review, so nothing a file
  brings reaches students until someone publishes it. Importing over
  a card students already have keeps their version, and the import
  waits as its changes, Ready for review.
- If two teachers change the same card at once, the later save wins, as
  before.

To check by hand: the status menu beside Edit on a phone, where the
screen's header is narrow.

## 0.464 — 23 October 2026

**Teachers can import cards and decks.**

- In Teaching, the Cards tab and the Decks tab each have an Import button
  beside the search. It takes a file made with Export, by you or by another
  teacher, or a backup of the whole site, from which only the cards and
  decks are read.
- Before anything is changed, every card in the file is checked against
  yours and listed under one of three headings:
  - **New**: ticked, and imported.
  - **Already in your cards**: the same card, exported from here. Not
    ticked; tick one to replace yours with the file's version.
  - **Same word as a card you have**: a different card with a word you
    already have in that language, with your card's meaning beside it.
    Not ticked; tick one to import it as a card of its own.
- A deck you already have, with the same name in the same language or the
  very same deck, is added to, and nothing in it is taken out. Any other
  deck is made, in no course until you add it to one.
- Imported cards become yours, free to edit. Their recordings and pictures
  come with them when the file has them. A phrase linked to a word in the
  file stays linked to that word. If the word was left out because you
  already have it, the phrase links to your card instead.
- Every imported card is sent as "Ready for review". Card statuses are being
  built separately, and until they arrive nothing is stored. Once they
  arrive, imported cards wait for a teacher before reaching students.
- Trade-off: a card you already have is still added to an imported deck it
  is in, even when you leave the card itself as it is. A card whose ID is
  one a card of yours already answers to comes in without the ID, and the
  message says how many did.
- To check by hand: import a deck another teacher exported, and see that
  the three headings sort its cards the way you would.

## 0.463 — 23 October 2026

**A deck's quality score reads sentences the way students meet them
(teachers only).**

- A sentence with a feminine word now counts for the feminine. "آسفة، مش
  فاهمة." linked to فاهم / فاهمة used to count for فاهم and leave فاهمة at 0
  sentences; the same happened to every pair made with ة (تعبان / تعبانة,
  آسف / آسفة). A word with something glued on, such as كتابك or الوظيفة,
  still counts for the plain word.
- A card with more than one accepted answer is read answer by answer. A
  sentence written as "كلشي تمام" or "كله تمام" no longer says it uses a
  word no deck teaches, and a word card accepting كيف حالَك؟ or كيفَك؟ now
  teaches كيفك to the other sentences. It is still one sentence; it is too
  long, or uses an untaught word, if any of its answers does.
- Every version of a sentence card is read, not just the first, so a
  masculine and a feminine version both count for their words. One card is
  still one sentence: a word in both versions counts once.
- A conversation line picked from a sentence card in the same deck no
  longer counts as a second sentence. A line with no words in it, such as
  ".", is not counted as a sentence needing a link, a recording and a
  pronunciation.
- The suggestions are honest about sentences with two problems. "Link it"
  and "teach the word" each claim only what doing that alone would add;
  sentences that are both unlinked and use an untaught word get their own
  suggestion, "N sentences need both a link and their words taught".
- New rule: a conversation or text is always worth 5 of the 100 points.
  Before, a small deck with no conversation could lose up to 20 for it: one
  well-made, reviewed sentence on its own scored 80, and now scores 95. A
  deck where every check applies scores as before.
- The In context tab offers links for cards saved since 0.138 again, and
  the "already in N phrases" count after saving a card is right. Both
  were reading cards the way they were stored before, and found nothing.
- Trade-off: most decks with feminine pairs or cards with several answers
  score higher; a deck that leant on a picked line can score lower.
- To check by hand: open a deck with a feminine pair and a card with two
  answers and see its score and suggestions; open In context on a recently
  edited collection and see links offered.

## 0.462 — 23 October 2026

**Teachers can export a card, several cards, or whole decks.**

- In Teaching, a card now has an Export button beside Edit. Ticked cards
  have Export in the bar along the bottom, in the Cards tab and inside a
  deck. A deck has Export on its tile in the Decks tab and at the top of
  its own page, and ticked decks have it in the bar too.
- Each one opens a short Export screen with one choice: whether to include
  the recordings and pictures. They are ticked to start with. Download
  saves a single file named after the card or deck and the time.
- A deck comes with every card in it. Only your own cards and the decks you
  own or teach go in; anything else that was ticked is left out, and the
  message says so.
- The file is the same kind an administrator's Back up makes, so Admin ›
  App › Restore a backup accepts it and puts those cards and decks back.
  Putting it back no longer takes away your other cards: it adds to your
  list of cards instead of replacing it. A deck that was deleted and then
  put back has to be added to its courses again.
- With the recordings left out the file is small and easy to read, so you
  can give it to an LLM and ask what cards to make next. It starts with a
  short note saying what is in it.
- Trade-off: a teacher can't bring a file back in themselves; restoring
  still takes an administrator. Numbers and the clock are not part of a
  deck's export. They still come only with the whole-site backup.
- To check by hand: export a real deck with its recordings, and open the
  file in Restore to see that it says "Checked".

## 0.461 — 22 October 2026

**Every deck has a quality score (teachers only).**

- Under Teaching › Decks, each deck now shows "Deck quality" out of 100:
  green from 80, amber from 50, red below. The deck's own page shows it
  large, with "What would raise it" folded under it: the three changes
  that would add the most points, and about how many each adds.
- Most of the score (55 points) is whether the deck's words are practised
  inside sentences of the same deck. Every form a student is asked counts:
  the word itself wants two sentences, and each other form (a plural, a
  person of a verb) one. A sentence counts once you have confirmed the
  link, or when the word fills one of its blanks; a sentence card whose
  blank can take every form covers all of them at once, and one narrowed to
  some forms covers just those. A verb's own examples count too. Names,
  and cards there only to fill blanks, are not asked to be in sentences.
- 10 points are for sentences that are linked to at least one word card
  and use no word that no deck in the course teaches.
- 5 points each for: recordings, pictures, pronunciation written, sentences
  with blanks reviewed, no word on two cards, no sentence longer than
  about 12 words, and at least one conversation or text. A check that has
  nothing to measure is left out and its points shared among the others.
- Trade-off: a deck of words with no sentences scores low on purpose. Only
  sentences you have approved count, so a sentence card still waiting for
  review adds nothing until it is reviewed.
- To check by hand: open a couple of real decks and see whether the score
  and the suggested changes match your own sense of them.

## 0.460 — 22 October 2026

**The home screen says what is waiting.**

- One line above Start session now says what the next session holds. When
  reviews are due it reads "12 cards ready to review", followed by
  "· 3 new words waiting" if the session will also bring in new words.
- When nothing is due, it reads "Nothing to review — ready to learn 3 new
  words", or, if there are no new words to bring in today, "All caught
  up", with a nudge that practising now still helps.
- When a pile of overdue reviews is holding new words back, the line says
  so: "new words wait until you've caught up".
- The numbers count every language switched on, and match what Start
  session will actually deal.
- The button now always reads Start session. It used to change to
  "Practise anyway" when nothing was due. The old note at the bottom of
  the card that gave the time of the next review is gone, so the screen
  encourages practice instead of telling you to come back later.
- The line is left off while a prep is on the home screen, which keeps the
  top of the screen for the prep.

## 0.459 — 22 October 2026

**A deck's "In context" report shows every word again.**

- Opening a deck in the teaching space and showing the pairings listed
  some words as empty tiles under "Not in any phrase yet". Those were
  cards saved or edited since 0.138: the report was still reading cards
  the way they were stored before then, and found nothing on them. Every
  tile now shows its word and its meaning.
- The count above it is right again too. Phrases saved since 0.138 looked
  empty to the report as well, so the words inside them were wrongly
  counted as being in no phrase, and "0 of 15" could be well short of the
  truth.
- To check by hand: open a deck with recently edited cards, show the
  pairings, and confirm no tile is empty.

## 0.458 — 21 October 2026

**Searching finds a card by any of its forms.**

- Typing a plural, a feminine, a person of a verb, or any other form a
  card carries now finds the card, in the script, the pronunciation or the
  meaning. Before, most search boxes looked at the card's own word only,
  so a card could not be found by the form a learner or teacher
  remembered.
- The same rule now applies in every list with a search box: the
  learner's cards, deck and progress lists, the picker for choosing
  individual cards, the teacher's card and deck lists, and the sentence
  picker in the card editor. Each also matches the card's name, its tags,
  and the lines of a conversation.
- Trade-off: a search now turns up a few more cards than before, since a
  word typed may appear in a form or a tag rather than the card's own
  word.

## 0.457 — 19 October 2026

**A verb's tense is learnt as one thing (Arabic and Hebrew).**

- Each tense a teacher has filled in (present, past, command, and so on)
  now has one progress of its own and climbs the four levels as one card
  does. Before, every person of every tense was learnt as a separate word,
  about two dozen of them for a Palestinian verb.
- Each question about a tense is about one person, picked when the
  session is made. A different person comes up each time, and a person
  answered wrong comes back later in the same session.
- A level of a tense opens after two right answers in a row, and once
  every person has been answered right on it at least once. Two persons
  spelt the same (بتكتب is "you (m)" and "she") count as one. "I get it"
  on the table counts for nobody; reading the forms does.
- Persons a learner keeps getting wrong come up more often, are named on
  the verb's screen, and stay out of other cards' sentences until they are
  right again.
- The verb's own word (the past "he", like كتب) is no longer met first on
  its own: it is one person of the past tense.
- Tenses still open one after another: the next once the one before is
  cleared, every person included.
- The verb's screen shows a line for each tense: where it stands, who it
  is still waiting on, and who keeps going wrong.
- On the Progress tab and in the ring on the home screen, each filled
  tense counts as a card of its own ("to write · present").
- Progress already made carries over: each tense starts where most of its
  persons were. What was earned on each person is kept, too.
- In a simulation of one verb among sixty words, answered right every
  time at three sittings a day, its present was cleared on day 27 and its
  past on day 42. Under the old rules, no tense was fully cleared within
  90 days. At one sitting a day the present was cleared on day 88, against
  none before.
- **Weak skills is now called Weak spots.** It works as before.
- Unchanged: Vietnamese verbs; the pronouns on the end of a word; numbers
  and sentences with blanks. These now follow the same written-down rules
  as the tenses, with nothing different for learners.
- Trade-off: a tense can wait on one person it has not been asked yet, so
  a level may take a sitting or two longer to open than its own answers
  suggest. Card counts on Progress go up: twenty verbs read as forty to
  sixty cards.
- Trade-off: some verbs move up or down once as their progress carries
  over.
- To check by hand: open an Arabic verb with a present and a past. Its
  screen should show a line for each, the past saying it opens once the
  tense before it is cleared. In a session, questions about the present
  should each be about a different person. On Progress, under Cards, the
  verb should appear once per tense.

## 0.456 — 19 October 2026

**Palestinian Arabic verbs have one "I" unless the word really has two.**

- A verb's table now has one box for "I", called plain "I". Words like
  باكل and أكلت are the same whoever says them, and until now they had to
  be typed and recorded twice, under *I (m)* and *I (f)*. Learners also
  met them twice, as two separate things to learn, and the table suggested
  a woman says "I eat" differently from a man.
- For the few words where "I" does change, like رايح and رايحة, tick
  **'I' has two forms** above the table. The two boxes come back, labelled
  *I (m)* and *I (f)* as before. Unticking removes what was typed in the
  second box.
- **Verbs already written are sorted out by themselves.** Where both
  boxes hold the same word, the verb now has one "I". A recording made
  only under the second box is kept, and each learner keeps whichever of
  the two they had got further with. Verbs where the two boxes differ are
  left exactly as they were.
- A sentence about a woman speaker (with أنا from the Pronouns screen)
  uses the verb's one "I", and a describing word after it still takes
  its feminine form.
- The command row offers only the three boxes a command can have:
  *you (m)*, *you (f)* and *you (pl)*. A word already typed in any other
  box of that row stays visible.
- Unchanged: Hebrew, whose present tense really does change with gender.
- To check by hand: open a verb that had the same word under both "I"
  boxes. It should show one "I", with the tick off. Tick it, type a
  different word, save and reopen: both boxes should be there. On a
  learner's device, the verb's tense table should list "I" once.

## 0.455 — 19 October 2026

**A card's forms come up in different sessions, not together.**

- A session now takes one form of each card instead of two. A word with a
  masculine and a feminine no longer has both in every session it comes
  up in: each form comes round on its own, in its own session.
- Which form a session takes is the one most overdue, at random between
  forms equally due. A card met for the first time is met by its main
  form.
- The same goes for verbs and for words with pronouns on them: one of
  their forms per session, the most overdue.
- Trade-off: each form of a card comes up less often, so a word's
  feminine, or a verb's other persons, take longer to reach. A session
  fills the freed places with other cards instead.
- Unchanged: conversations still take up to two lines per session, and
  the rules for telling forms apart in a grid or a typed answer.
- To check by hand: a new word with a feminine, practised a few sessions
  running. Its masculine should come first, and the feminine in a later
  session, never both in the same one.

## 0.454 — 19 October 2026

**At most one new verb table a session, and it's practised straight
away.**

- A session now shows "See how this verb changes" for one tense at most.
  A known verb's next tense opening counts as new too. The other new
  tenses wait for later sessions, and their places go to other questions.
- A few questions after the table, the same session asks "Who is it?" on
  that tense, so the learner recalls what they've just read. It takes the
  place of the session's last question, so sessions stay the same length.
- "I don't get it" shows the table again later, as before, and "Who is
  it?" now waits until after that second showing.
- If the table would land too near the end to leave a few questions
  before "Who is it?", it is moved earlier. In a very short session the
  question comes sooner instead, so a small deck still opens its verbs.
- Trade-off: a deck with many new verbs takes more sessions to open them
  all, one tense at a time.
- Trade-off: a table moved earlier may come before the phrase that uses
  the verb, where 0.452 put it after.
- To check by hand: two verbs whose tenses haven't been seen yet, both
  due. A session should show only one table, then "Who is it?" on it about
  four questions later.

## 0.453 — 18 October 2026

**A card that has climbed every level is reviewed on its top level only.**

- Once a card has passed every level below its top, whether it's Learnt,
  Cleared, or back on its top level after a slip there, a session asks
  it only its top questions (writing the word from its meaning, from its
  picture, and so on). It no longer gets easy recognition questions.
- Such a card comes up for review when one of its top questions is due,
  not when an easy one is. Only the due ones are asked, two at most per
  session; the rest wait for the next session.
- Missing a top question twice running keeps the card on its top level
  until it is answered right again; the easier questions don't come back.
- These cards are no longer used as extra tiles in other words' "Match
  the pairs".
- Trade-off: a word with no recorded phrase is no longer asked to be
  heard once it is past its lower levels. Writing it is the check.
- Trade-off: "Get started" asks only easy recognition questions, so it
  now has nothing to ask of these cards. On a deck that is mostly past
  its lower levels it comes out short, or says there is nothing to
  practise.
- A card past its lower levels now takes one place in a session instead
  of two, so someone practising many times a day meets it in more
  sittings, one question each time. The total number of questions about
  it stays about the same.
- Nothing changes in what a card shows, the progress figures, or how
  Learnt is earned.
- To check by hand: a Learnt word, due, in a session. Only its writing
  questions should come up, never "choose the meaning".

## 0.452 — 14 October 2026

**A verb's tense now comes right after the verb is met in a phrase, and
without "Learn more".**

- When a session has a phrase or sentence that uses a verb (a phrase
  whose words include it, or a sentence where it fills a blank), the
  "See how this verb changes" table now comes straight after that
  question. The learner has just read the verb in use, and the table
  shows how it changes. If the session has no such phrase or sentence,
  the table comes where it did before.
- "See how this verb changes" no longer has a "Learn more" box under it.
  The table already shows everything about the tense.
- Nothing else changes: what is asked, and how it is marked, are as
  before.
- To check by hand: a verb whose tense hasn't been seen yet, and a phrase
  using that verb, both due. When the phrase comes up in a session, the
  verb's table should follow it, with no "Learn more" once answered.

## 0.451 — 14 October 2026

**Arabic and Hebrew verbs get five new practices that show a whole tense
at once.**

Until now, every form of a verb was learnt as if it were a separate word.
These practices show a tense laid out by person, so learners can see how
it changes and tell apart the forms that look almost the same. They come
on top of the questions a verb already had.

- **See the pattern.** When a tense opens, it's first shown on its own:
  every person, its form, how it's said and what it means. "I get it"
  counts as a right answer. "I don't get it" brings the table back later
  in the same session. Nothing else about that tense is asked until the
  learner has said "I get it" once.
- **Read the forms.** The same table with each pronunciation blurred.
  The learner reads a form, taps to uncover how it's said, then says
  whether they read it right. Each form is marked on its own, so the ones
  they misread come back. Only forms that have a pronunciation written are
  asked.
- **Who is it?** One form, read or heard if it has a recording: who is it
  about? The wrong choices are the persons whose forms look most like it.
  Where two persons are spelt the same (بتكتب is "you (m)" and "she"),
  either answer is right.
- **Fill the row.** The tense with every form taken out and the forms
  below as tiles, one per person. Two forms spelt the same are two tiles,
  and either goes in either place. Each person is marked on its own.
- **Change the person.** A form the learner has met ("بيكتب, he writes")
  and another person to write it for ("she"). It never asks between two
  persons spelt the same.
- Nothing is coloured. The table itself is the pattern.
- Vietnamese verbs are unchanged.
- The trade-off: every verb a student had already learnt in Arabic or
  Hebrew goes back to learning until they've answered the new questions.
  Each form also has more questions to climb, though the three that show
  the whole tense mark every form at once.
- To check by hand: open a verb with at least two persons written in a
  tense and start a session. The first question about that tense should be
  the table with "I get it". On a phone, check that a Hebrew tense of
  twelve persons fits and scrolls well in "Fill the row".

## 0.450 — 14 October 2026

**Ultimate takes every new card, and no longer brings reviews forward.**

- Ultimate now brings in every new card chosen. Before, it held new cards
  back like any other session: no more than 20 cards being learnt at
  once, and none at all while reviews were more than about three days
  behind.
- Ultimate now leaves out cleared and learnt cards that aren't due for
  review yet. Before, it asked every chosen card, so a learnt card due
  next week was practised today, ahead of its schedule. Those cards now
  wait for their review date. A card marked to practise next still comes
  in, due or not.
- Cards still being learnt are asked as before, due or not.
- If every chosen card is cleared or learnt and none is due, the Build
  screen says so instead of starting.
- The trade-off: Ultimate on a big unstarted deck now starts all of it at
  once, which makes a long session and a lot of cards to keep up with
  afterwards.
- The Ultimate description on the Build screen says the above.
- To check by hand: build an Ultimate session from a deck with some
  learnt cards not due. They shouldn't come up, and every new card should.

## 0.449 — 14 October 2026

**Four fixes from learners' reports: the gap in a phrase, a needless warning, a word with two meanings, and one hint at a time.**

- **The gap in a phrase leaves "ال" where it was.** In "which word is
  missing?" on a phrase, the gap used to swallow everything stuck to the
  word: البوليس became one gap, while the choices offered بوليس. The
  answer then didn't fit the sentence. Now only the word is taken out, so
  the sentence reads ال____ and بوليس fits it. The same goes for و, ب and
  the rest at the front, and for an ending such as نا at the back.
- **No "more than one word for this" where there isn't.** Asked to write
  "My birthday", a learner was warned off another card whose Arabic is
  the same words, differing only in vowel marks, which the marking
  ignores anyway. The warning now appears only where the other card's
  answer would really be marked wrong here.
- **بعتّ means "I sent" and "you sent", and both are right.** Asked what
  a word means, where the card has another form spelt exactly the same,
  either meaning is now accepted. A learner answering "I sent" was marked
  wrong for reading the word correctly. The question no longer names
  which person the card filed it under, since that would only give the
  English away; the answer screen still says it.
- **"Fill the gap" in a phrase has one hint, not two.** The hint button
  showed the pronunciation and the phrase's English together. Now it
  shows what the phrase means, the same as the "choose" version, and
  taking it no longer costs the mark, any more than the English does in
  "English → Arabic". The pronunciation is still under "Learn more" once
  answered. A phrase written without English keeps the pronunciation as
  its hint, which still costs the mark.
- Trade-offs: a word with a pronoun on the end now shows that ending
  beside the gap, which is a small clue. And with "I sent" accepted for
  بعتّ, the question no longer insists on the one the teacher filed.
- Already fixed and left alone: the wrong choices in "choose the meaning"
  have come from the decks being practised since 0.423.
- To check by hand: (1) a "which word is missing?" question on a phrase
  with البوليس should show ال____ and offer بوليس. (2) "My birthday"
  in English → Arabic should show no warning. (3) Asked what بعتّ means
  on the "to send" card, "I sent" and "You sent" should both be right.
  (4) In "fill the gap" on a phrase, the hint should show only the
  English.

## 0.448 — 14 October 2026

**On "which word is missing?" questions, the sentence's English comes with the answer.**

- Once a "which word is missing?" question is answered, what the whole
  sentence means is now shown below, with the verdict and the answer,
  rather than up by the sentence where the hint shows it.
- Before the answer nothing changes: the hint still gives the sentence's
  English where it did, and on the typed question about a conversation
  or text the English is still under the sentence as the clue. Once
  answered, that line moves down to the answer as well.
- Only where the teacher wrote the sentence's English.
- To check by hand: answer a "which word is missing?" question, with the
  hint open and without. The English should be under the verdict, and no
  longer above.

## 0.447 — 14 October 2026

**"Which word is missing?" questions show what the whole sentence means once answered.**

- After a "which word is missing?" question is answered, right or wrong,
  the missing word goes back into the sentence and the English of the
  whole sentence appears under it. This covers both kinds: a word missing
  from a phrase on a card, and a word missing from a sentence of a
  conversation or text, and both the choose and the type versions.
- Before, the phrase's English stayed hidden unless the student had opened
  the hint, and the "choose" question on a text never showed it at all.
  So a student could pick the right word without ever finding out what
  the sentence said.
- Before the answer nothing changes: the meaning stays behind the hint
  where it was, so it still doesn't give the word away.
- Only where the teacher wrote the sentence's English. Without it, the
  answer screen looks as it did.
- To check by hand: answer a "which word is missing?" question without
  opening the hint. The sentence should come back whole, with its English
  underneath.

## 0.446 — 14 October 2026

**A saved session built from whole decks keeps up with those decks.**

- A saved session used to remember the exact cards it was built from. If
  a teacher then added cards to one of its decks, the session never
  picked them up.
- Now a deck ticked as a whole on the Build screen is kept as the deck.
  Every time the session starts, it takes the deck as it is that day: new
  cards are in, and cards taken out of the deck are gone. "Everything"
  works the same way, taking in every card you have by then.
- Cards picked one at a time are still kept as just those cards.
- Sessions saved before this release still remember their cards. To make
  one follow its decks, open it under Saved sessions, edit it, make sure
  the deck's box is fully ticked, and save.
- Trade-off: a deck is recognised by its name, so if a deck is renamed, a
  saved session built from it loses it and needs editing again.
- To check by hand: save a session with one whole deck, add a card to
  that deck, then start the saved session (or look at its card count
  under Saved sessions). The new card should be in it.

## 0.445 — 14 October 2026

**"Where it turned up" moves to the bottom of Learn more.**

- After an answer, the phrase the word appeared in used to come first
  under "Learn more". It now comes last, below how it's pronounced, how it
  sounds, how it's written, the figures and the related words. It still
  takes the full width of the box.
- Nothing else in the box moves, and nothing is added or removed.
- To check by hand: answer a question on a word that has a phrase recorded
  for it. Under "Learn more", "Where it turned up" should be the last
  block, just above the teacher's note and Continue.

## 0.444 — 14 October 2026

**Example sentences with a blank in them are shown with the blank filled.**

- A sentence card with a blank in it, such as "I'm learning
  {{language}}", also counts as an example of the words it teaches. Where
  it was shown as an example, under "Where it turned up" on the answer
  screen or in "Which word is missing?", the blank came through as written,
  braces and all.
- Now the blank is filled the way the sentence card's own questions fill
  it: "عم بتعلّم عربي — I'm learning Arabic", in the script, the English
  and the transliteration alike. The word in the blank comes from the same
  cards, takes turns in the same way, and is only one the student has
  already learnt.
- Where nothing can fill the blank yet, that sentence is not used as an
  example. The word's other examples are shown instead, or none, and the
  sentence comes back once a word for the blank is learnt.
- To check by hand: answer a question about a word whose only example is a
  sentence card with a blank. "Where it turned up" should show that
  sentence with a real word in the blank, never braces.

## 0.443 — 14 October 2026

**A sentence already practised also waits for its words.**

- Since 0.435 a sentence of a text has waited until most of its words are
  known, but only if the student hadn't practised it yet. A sentence
  already practised kept coming even when its words were new, for example
  when cards for them were made after the text.
- Now every sentence follows the same rule. A practised sentence whose
  words the student doesn't know well enough stops coming up, and picks
  up where it left off once they are learnt. Its progress is kept.
- While any sentence of a text is waiting, reading the whole text waits
  too, as before.
- Trade-off: making word cards for a text that students have already
  practised can pause sentences they knew well, for every student, until
  the words are learnt. A sentence that comes back may be late for its
  review. And if a student starts getting a word wrong again, the
  sentences with that word wait until it is recovered.
- To check by hand: practise a sentence of a text, then make a card for
  two or three of its words. The sentence should stop coming up until
  most of those words are learnt, then come back with its progress.

## 0.442 — 13 October 2026

**Subjunctive examples are written with chips, like sentence cards, and explained plainly.**

- An example's Arabic, transliteration and English boxes now work like a
  sentence card's: you type the words, then tap a chip under the box to drop
  the verb's gap in. You can drag it to move it, or tap its cross to remove
  it. Nobody types braces any more.
- In the English, the chips are called **person**, **verb** and
  **to + verb** (they were {{verb-who}}, {{verb-plain}} and {{verb-to}}).
  A sentence card's English box offers the same three chips for a verb
  blank that has the subjunctive ticked.
- The explanation above the examples is rewritten, under a heading of its
  own: "How these forms are practised".
- The examples now sit inside the subjunctive's section: the explanation is
  a panel of that section, and each example is a panel inside it, headed
  the way other panels on the card are.
- Messages about an example that isn't finished talk about the gap and the
  chips rather than braces.
- Examples already written are unchanged: their gaps show as pills.

To check by hand: on a verb card, write an example by tapping "verb" under
the Arabic box and "person" and "verb" under the English one, and check the
two lines shown under it.

## 0.441 — 13 October 2026

**The subjunctive is practised in examples, and its English is put together for you.**

- The subjunctive boxes on a verb card no longer have an English box. English
  has no form that matches تاكل on its own, so there was nothing right to type.
- Instead, the subjunctive section has up to three examples. Each one is
  written once, with {{verb}} where the verb goes: لازم {{verb}}. Its English
  uses three words that change with the person:
  - {{verb-who}} is the person: I, you (f), she…
  - {{verb-plain}} is the verb: eat, taken from the verb's name.
  - {{verb-to}} is "to eat" or "her to eat", for wanting. You choose whose
    wish it is: بدي is "I".
  So "{{verb-who}} must {{verb-plain}}" becomes لازم آكل "I must eat",
  لازم تاكلي "you (f) must eat", and so on for every form written. Under each
  example you can see what two of its persons will read as.
- A verb with any subjunctive form written can't be saved until it has at
  least one example, and an example whose English would come out the same
  for every person is refused, with a line saying why.
- Students practise each subjunctive form only inside the examples, never on
  its own: first choosing what an example means (the wrong answers are the
  same example in other persons), then picking the missing form, then
  writing it. The example's English is shown from the start, since it is
  what says which person is wanted.
- Sentence cards use the same three words in their English for a verb blank
  with the subjunctive ticked. Where the sentence has no subject blank, you
  choose whose wish it is.
- Trade-off: English typed into the subjunctive boxes since 0.432 is kept
  but no longer used. Verbs saved with subjunctive forms and no examples
  aren't practised on those forms until an example is added.

To check by hand: on a verb card, write two subjunctive forms and an
example, and check the two lines under it; then start a session and answer
the "Choose the meaning" question for one of the forms.

## 0.440 — 13 October 2026

**A verb with its past "he" left empty is found in sentences again.**

- A verb's own word is its past-tense "he" box. A verb saved without it,
  with only its present or subjunctive written, was treated as having no
  word at all: "Words this teaches" never offered it, and its words in a
  text were listed as having no card. "To keep", with only بخلّي, بتخلّي
  and تخلي written, was not offered for "لو ممكن تخلي بس 3 تطبيقات…".
- Such a verb is now looked for by every form it has, is offered as usual,
  and is listed by the first form written, under the name you gave it.
- Trade-off: a sentence of a text waits until most of its words are known
  (since 0.434). These verbs' words now count among them, so a sentence
  using a verb a student has not learnt yet may wait a little longer.

To check by hand: open a text whose sentence uses a verb with an empty
past "he" box; the verb is offered under "Words this teaches".

## 0.439 — 13 October 2026

**A slash is just a slash: each accepted answer has its own box.**

- Until now, a slash (and a semicolon) typed in a card split it into two
  accepted answers. That is how the "Homework instructions" sentence was
  cut in half. Now nothing typed inside a box ever splits it: not a slash,
  a semicolon or a comma. Two accepted answers means two boxes, added with
  the + button, and nothing else.
- When a card shows several answers together, they now have a dot between
  them ("Office · Desk") instead of a slash, so a slash that is part of an
  answer can't be mistaken for the break between two.
- Pasting a table into the app (only possible when making your own cards,
  which is switched off for now): a second answer goes in a column of its
  own, "English 2", "Arabic 2", "Transliteration 2", and so on.
- Trade-off, as chosen: every slash already on a card is now part of that
  answer. This includes cards whose second answer was added with the +
  button, because those were saved with a slash too. Until a teacher
  splits such a card back into separate boxes, students must type the
  whole thing, such as "office / desk", to be marked right, and progress
  on the second answer is set aside.
- To check by hand: open a card that accepts two answers, such as two
  spellings or two meanings. It should show one box holding both with the
  slash; split it into two boxes and save, and each should be accepted on
  its own. A meaning such as "If it were possible / you could" should stay
  one meaning.

## 0.438 — 13 October 2026

**No more questions with nothing to choose from.**

- A student reported a "what does it mean?" question about a sentence of a
  text that showed no answers at all, only "I don't know". The sentence had
  a slash in it, the app read it as two separate answers, and the question
  asked about the second one never got its list of answers to choose from.
- Now every question about one sentence of a text or conversation is asked
  of the whole sentence, as written, so a slash in it no longer splits it.
- And a safety net for every question where the answer is chosen: if it
  ever ends up with fewer than two answers on screen, it is quietly
  swapped for another question, or left out. Nothing is marked, right or
  wrong, for a question that was never really asked.
- Trade-off: where a student had progress on the "second half" of such a
  sentence, that is dropped; their progress on the sentence itself is kept.
- To check by hand: a text with a sentence containing a slash, such as
  the "Homework instructions" card in TINAU Beginner Plus, Class 1. Its
  "What does it mean?" question should show the whole sentence and four
  meanings to choose from.

## 0.437 — 13 October 2026

**Texts started before 0.434 now wait for their words too.**

- Since 0.435 a sentence of a text has waited until most of its words are
  known, but any text a student had already opened, even just to read it
  through once, was left out of that rule entirely. Those texts kept
  showing long sentences full of unknown words.
- Now the rule applies to them as well. A sentence the student hasn't yet
  practised on its own waits until most of its words are known, even if
  the text had progress from before.
- While any sentence of a text is waiting, reading the whole text waits
  too.
- A sentence already practised on its own since 0.434 keeps coming, as
  before.
- Trade-off: some texts a student had partly got through will show fewer
  sentences for a while, until the words are learnt.
- To check by hand: open a text you had practised before 0.434 whose
  words you don't yet know. Its sentences, and "Read the whole text",
  should stop coming up until most of the words in each sentence are
  learnt.

## 0.436 — 13 October 2026

**Writing a text warns about long sentences and words with no card.**

- Under each sentence of a text, the editor now lists the words that no
  card teaches. Students meet those words without having learnt them, and
  since 0.435 they don't count when the app decides whether a student is
  ready for the sentence.
- It also warns when a sentence is over 12 words, or over 20 in
  Vietnamese, which writes each syllable as a separate word. Each sentence
  is asked as one question, so a long one is easier to learn split in two.
- These are only warnings: the text still saves.
- Trade-off: none for students. The list of words with no card uses the
  same matching as "Words this teaches", so now and then it may miss a
  word or count one wrongly.
- To check by hand: in a new text, write a sentence with one word you
  have a card for and one you don't. Only the second should be listed.
  Then write a sentence of more than 12 words and see the length warning.

## 0.435 — 13 October 2026

**A sentence of a text waits until most of its words are known.**

- A student now meets a sentence of a text only once they can say what
  most of its words mean: 8 in 10 of the words in it that have a card, or
  every one of them in a sentence with three or fewer. A word counts once
  the first step of its own card is cleared.
- Words with no card are not counted, since nothing could ever make them
  known. A sentence made only of such words comes up straight away.
- Easier sentences of a text therefore tend to come first, and the rest
  follow as their words are learnt.
- Nobody is held back mid-way: a sentence already asked keeps coming, and
  so does every sentence of a text a student had already started.
- Trade-off: texts arrive later than before, by as long as it takes to
  learn their words.
- To check by hand: make a text with a sentence built from word cards a
  student has not started, and a second sentence of words with no cards.
  The second should be asked straight away; the first only once the
  student has learnt most of its words.

## 0.434 — 12 October 2026

**A text is learnt one sentence at a time.**

- Each sentence of a text is now its own exercise with its own progress:
  what it means, which sentence an English line means, and its missing
  word, chosen and then typed. A sentence answered wrong is the one that
  comes back. Before, the next question about a text was always about the
  next sentence along, whether the last answer was right or wrong.
- The first time a sentence comes up it is shown on its own, with its
  meaning and pronunciation, under "Read the sentence".
- Reading the whole text through ("Could you follow all of it?") now comes
  last, once every sentence is cleared, when it should read easily. It no
  longer opens a text.
- Nobody goes backwards: the progress a text had made is copied onto each
  of its sentences. A sentence added to the text afterwards starts from
  the beginning.
- Conversations are unchanged.
- Trade-off: a long text takes longer to learn, because each sentence has
  to be learnt. Sentences of a text a student had already cleared count
  as cleared even if that student never practised them, and come up at
  their next review.
- To check by hand: practise a new text that has English for its
  sentences. Each sentence should be introduced on its own before its
  first question, a sentence you get wrong should come back, and "Read
  the whole text" should not appear until every sentence is cleared.

## 0.433 — 12 October 2026

**Another meaning of an adjective can be a noun.**

- "Add another meaning" on an adjective used to open the new card stuck as
  an adjective, because it arrived with the adjective's forms already in
  it. Until the new card is first saved, its subtype can now be anything:
  صغير, "small", can have a second card for "a child" that is a noun.
- Trade-off: changing the subtype puts the adjective's feminine and plural
  aside, and the line under the subtype says how many will be dropped. The
  noun's own forms are typed and recorded again.
- A card that has been saved is held to its table exactly as before.

To check by hand: on a saved adjective, "Add another meaning", choose Noun,
and save; the original adjective is unchanged.

## 0.432 — 12 October 2026

**Palestinian Arabic verbs have a subjunctive: the present without its b-.**

- A verb card now has a fourth set of boxes, after the command: the
  subjunctive, one per person — تاكل، آكل، ناكل — the form used after
  بدي، لازم، ممكن، رح. Like the other tenses it is optional, so a verb
  saves without it, and you type each form and its English yourself.
- A sentence card lists the subjunctive among the tenses a verb blank can
  ask for. Unlike the other tenses it is used **only where it is ticked**:
  a blank with nothing ticked goes on taking the present, the past and
  the command, so every sentence already written is filled exactly as
  before. "بدها {{verb}}" with the subjunctive ticked is met as بدها تاكل.
- Students meet it last, once the command is known, so nobody part of the
  way through a verb is held back by it.
- Trade-off: a verb a student has already learnt goes back to learning
  once you add its subjunctive, until they have practised the new forms.
- Hebrew and Vietnamese verbs are unchanged.

To check by hand: on a verb card, the English you give the subjunctive
boxes, so that "English → Arabic" can tell them from the present — for
example "(she wants to) eat".

## 0.431 — 12 October 2026

**The score at the end of a session counts questions, the way the count at
the top does.**

- Since 0.420 a missed question coming back at the end no longer counts as
  a question more at the top of the session. The screen at the end still
  counted it: twenty questions with one miss ended on "20 / 21".
- Now that screen shows how many of the session's questions were right
  first time, out of the same total as the top: "19 / 20" for that
  session. A question missed twice is still one question missed.
- The line under it counts the same way: "1 lapsed and will come back
  shortly" counts questions, not wrong answers.
- To check by hand: in a ten-question session, answer one wrong, finish,
  and see "9 / 10" with "1 lapsed".

## 0.430 — 12 October 2026

**"Words this teaches" finds every form of a word.**

- When writing a phrase, a sentence or a line of a conversation, the list
  of words it teaches used to offer a card only if the word on the front
  of that card was in the text. Now every form written on the card is
  looked for: a verb's conjugations, a noun's plural, an adjective's
  feminine. A sentence with "she wrote" now offers the card for "he
  wrote".
- Where a card is offered because of one of its other forms, the list
  says which, for example "he wrote · found as كتبت (she wrote)".
- Nothing is ticked for you: the teacher still chooses, as before. Once
  ticked, the word is practised in the sentence in the form it appears
  in there.
- Trade-off: with more forms to look for, the list will now and then offer
  a card whose form only looks like a word in the sentence. Leave it
  unticked.
- To check by hand: write a sentence using a conjugated form of a verb
  that has its own card (not the form on the front), and confirm the verb
  is offered with "found as" and the form you wrote.

## 0.429 — 11 October 2026

**A scene can ask a short word that has its own card.**

- Choosing or typing a scene's missing word used to leave out every word
  shorter than three letters. Now a short word is left out only if no card
  teaches it: a word like بس, with a card of its own, takes its turn as a
  missing word in the scenes it appears in, as it already does in its own
  phrases.
- Longer words are asked exactly as before, whether or not they have a
  card.
- Trade-off: scenes now ask a few more short words, but only ones the
  teacher chose to teach. Because a scene has a few more words to walk
  through, the word a scene asks next may be a different one from what it
  would have been.
- To check by hand: in a text or conversation containing بس, with a بس
  card in the course, practise its missing word a few times and confirm
  بس comes up as the gap.

## 0.428 — 11 October 2026

**A phrase's English waits until it is asked for.**

- In "choose the missing word in a phrase" and "fill the gap in a phrase",
  the English of the whole phrase is no longer on the screen from the
  start. It is behind the hint button, because it often all but names the
  missing word: "I want to understand the news in Arabic" over a gap for
  الأخبار.
- In "choose the missing word", opening the hint costs nothing: a right
  answer is still marked right.
- In "fill the gap", the hint now shows the pronunciation and the phrase's
  English together, and opening it costs the mark as the pronunciation
  always has.
- Unchanged: the version where the phrase is heard rather than read still
  shows the word's meaning, since there is no gap to point at; and a phrase
  written without English still shows the word's meaning as before.
- Trade-off: a beginner who cannot yet read the Arabic around the gap has
  only the choices to go on until they ask for the hint.
- To check by hand: on a word with a phrase, try both phrase questions and
  confirm the English line appears only after pressing the hint button.

## 0.427 — 11 October 2026

**Matching exercises lose a repeated hint.**

- The "Pair them all, then check." line under a matching grid is gone: the
  instruction at the top of the exercise already says the same thing.

## 0.426 — 11 October 2026

**A text can be a single sentence.**

- A text no longer has to have two sentences before it can be saved. A
  name and one sentence are enough, and the second empty sentence box a
  new text starts with can now be removed.
- Everything a text is practised with works on one sentence: reading it
  through, choosing and typing the missing word, and its meaning both
  ways where it has English.
- Conversations are unchanged: they still need two lines, because a
  conversation of one line has no reply to practise.
- To check by hand: make a new text, give it a name and write only the
  first sentence. It should save, and practising it should ask for its
  missing word.

## 0.425 — 11 October 2026

**Practise what a text's sentences mean, where they have a translation.**

- Two new exercises for every text and conversation whose sentences have
  their English written in. Both take one sentence at a time, a
  different one each time the scene comes round:
  - **Sentence → choose its meaning:** a sentence is shown and you pick
    its English out of four. This is the first step, next to reading the
    scene through.
  - **Meaning → choose the sentence:** the English is shown and you pick
    the right sentence out of four. This is the step above, next to
    choosing the missing word.
- The wrong choices are the scene's other sentences, and come from your
  other scenes only when it has too few. Two that differ only in a
  capital or a full stop are never both offered.
- **Typing the missing word now shows the sentence's English underneath**
  as a clue, where the sentence has it. Scenes without a translation
  work exactly as before.
- Sentences without English are simply left out of the two new
  exercises, and a scene with no English at all is not asked them.
- The trade-off: in scenes that already have translations, these new
  steps come first. Choosing the missing word, the reply and the order
  will wait until you have chosen a sentence's meaning right twice in a
  row, and typing the missing word waits on choosing the sentence too.
  Each can happen in one sitting.
- To check by hand: practise a text that has English for its
  sentences. You should be asked what a sentence means, then later which
  sentence an English line means, and on the typing question see the
  English under the sentence.

## 0.424 — 11 October 2026

**Practise texts and conversations by filling in a missing word.**

- Two new exercises for every scene, text or conversation. One sentence
  of it is shown with a word missing. First you **choose the missing
  word** out of four. Once you have that right twice in a row (and, in a
  conversation, choosing the reply and putting it in order too), you
  **type it** instead.
- They need only the text in the language you are learning: no meaning,
  pronunciation or recording. A text of a single sentence is enough.
- The app chooses which word is missing and works through the words in
  order, a different one each time the scene comes round. Words of one
  or two letters are never hidden.
- The wrong choices come from the same text where it has enough words,
  and from your other scenes in the same language when it has too few.
- Typing is marked like every other typed answer in that language: one
  letter out asks you again, and wrong letters are highlighted. Whether
  missing accents, tone marks or vowel marks count follows the
  language's existing rule.
- A scene now counts as learnt once you have typed its missing words
  correctly on two separate reviews.
- The trade-off: conversations you have already practised will first ask
  you to choose a missing word a couple of times before choosing the
  reply and putting the scene in order come back, and a scene shown as
  learnt stops being learnt until you have typed its missing words on
  two reviews.
- To check by hand: open a text with a few sentences, practise it, and
  see one sentence with a gap and four words to choose from; after two
  right answers, see the same kind of question asking you to type the
  word.

## 0.423 — 11 October 2026

**Wrong answers come from the decks being practised.**

- When a question asks you to choose the right meaning, word or picture,
  the three wrong answers now come from the decks this session is
  practising. Before, they could come from any deck you hold. In a Foods
  session, "apple" could stand beside words from other topics, and you
  could choose it just because it was the only food, without knowing the
  Arabic. A learner reported exactly that.
- The matching grids take their spare meanings the same way.
- Where the decks being practised hold too few words of the right kind,
  words from other decks still make up the four, as before.
- A session over everything you hold works as it did.
- The trade-off: in a small deck the same few wrong answers come round
  more often.
- To check by hand: practise one deck from the home screen, or a
  catching-up session, and see that the wrong answers are from that deck.

## 0.422 — 11 October 2026

**The buttons for another meaning say which word, and which language.**

- In a card's Meanings section, the two buttons now name the word on the
  card rather than "this word": "Add another meaning of صَبِر" and "Add
  another Arabic word for “cactus”". Before, it was not clear which
  language "this word" meant.
- The language is named in its short form — Arabic, Vietnamese, Hebrew —
  the same short name the app already uses for the field headings.
- A card with several meanings written on it ("book / notebook") is named
  by the first. A long phrase is cut short with "…", so the button stays
  on one line.
- Before anything is written, the buttons say "this word" and "this
  meaning", as before.
- To check by hand: open a Hebrew or Vietnamese word, and see the second
  button name that language.

## 0.421 — 11 October 2026

**Tags can be put on, or taken off, many cards at once.**

- Selecting cards — on the Cards tab or inside a deck — now offers "Add
  tags" and "Remove tags" beside the deck actions. Before, a tag could
  only be put on a card from inside that card, one card at a time.
- "Add tags" lists the tags already in use, each saying how many of the
  selected cards have it already. A new tag can be made right there and
  is ticked straight away.
- "Remove tags" lists only the tags the selected cards carry. Sentences
  that have a blank for a tag keep the blank, as when a tag is taken off
  from inside a card.
- The same rules as inside a card: a sentence takes no tags, a card holds
  at most twelve, and a new tag cannot have a card's ID or a kind of
  word's name. Cards left out for either of the first two are counted in
  the message that says what was done.
- This works inside a locked deck too: the lock is on which cards are in
  the deck, not on what the cards say.
- To check by hand: select a few words, choose "Add tags", make a tag
  and press Add; open one of the words and see the tag under Custom tags.
  Then select them again, choose "Remove tags", tick it and press Take
  off.

## 0.420 — 11 October 2026

**The number of questions at the top of a session stays the same.**

- Getting a question wrong used to add one to the total at the top of the
  session ("4 / 11" after a miss on the third of ten). The missed question
  still comes back at the end, but it no longer counts as a question more:
  it counts as not yet answered. The total stays at ten, and the first
  number and the bar under it move only when a question is got right.
- A question missed twice still counts once, whenever it is finally got
  right.
- Pressing "can't listen right now", or losing the connection, used to
  drop questions that could only be heard and make the session shorter.
  Each session now has a few backup questions to hand, from words already
  met, and these stand in quietly. The note saying listening is off for
  15 minutes still shows.
- Only if the backups run out, which should be rare (a small deck that is
  almost all listening), does the session get shorter, as before.
- To check by hand: in a ten-question session, answer one wrong and see
  the count stay on the same number and the total stay at 10; then press
  "can't listen right now" during a session with listening questions and
  see the total stay the same.

## 0.419 — 10 October 2026

**The language picker shows just the number of cards under each language.**

- Each language in the picker now says only how many cards it has. The
  extra notes — how many are ready, or "the only one on" when it is the
  last language switched on — are gone.
- The last language switched on still can't be switched off; tapping it
  simply leaves it on.
- To check by hand: open the language picker with two or more languages and
  switch all but one off; every language shows only its card count.

## 0.418 — 10 October 2026

**Questions say less twice, and the card editor flags forms nobody can tell apart.**

From eleven reports sent in from the answer screen.

- **Said once, not twice.** Where the question already says which form it
  wants — "feminine" under "Tired" — the answer no longer repeats it
  underneath. The tag under the question is still on screen. Where the
  question doesn't say, the answer still does, as before.
- **No repeated "you".** Under "you work", the tag now says only
  "feminine" or "plural" rather than "you (feminine)", since the question
  already says "you". A person the English doesn't mention is still named
  in full.
- **The gap question doesn't show its phrase again.** After "Which word is
  missing?", "Learn more" no longer repeats the phrase under "Where it
  turned up". The phrase and its meaning are still at the top of the
  screen. Every other question still shows the phrase.
- **Words with more than one meaning say so.** Where another of the
  learner's cards shares the word, the hint under the question used to
  read "not girl". It now reads "More than one meaning — not girl" (or
  "More than one word for this — not …" the other way round). A clue the
  teacher writes on the card still replaces it. A clue such as "the family
  member" gives exactly the wording one learner asked for.
- **Numbers asked in Arabic figures show the everyday digits too.** After
  a question asked from ١٦, "Learn more" also shows "In Arabic numerals:
  16".
- **The card editor warns about forms it can't tell apart.** When two
  forms of a card share a meaning ("Not good", "And you?") and nothing
  marks them masculine, feminine or plural, a note under the forms says
  so. Until they're marked, a question can't say which form it wants and
  accepts any of them. Marking them makes the question ask for one by
  name.
- To check by hand: open the "Not good" (مِش منيح) card and the "And
  you?" card in the editor and look for the note under the forms. Then
  answer a "Tired" question in the script and confirm "feminine" appears
  once, under the question.

## 0.417 — 10 October 2026

**Reports from students are read in the admin space only.**

- An admin who also teaches no longer sees "reports from students" at the
  top of their cards, and the flag button beside the card search is gone.
  The teaching space now says nothing about reports, for anyone.
- Reports are still all there, unchanged, under Flags in the admin space,
  where they can be opened, copied and deleted as before.
- Trade-off: the reports screen in the teaching space was the one place a
  reported sentence could be struck in a single tap. That shortcut went
  with it; a sentence is now struck from the card's own review instead.
- To check by hand: sign in as an admin who teaches, with a report waiting.
  The teaching space shows no notice and no flag button; the admin space's
  Flags tab lists the report.

## 0.416 — 10 October 2026

**Higher numbers open once most of the numbers below are known, not all of them.**

- Until now, 10 to 19 (and everything above it) stayed closed until every
  word for 0 to 9 was fully mastered on every exercise. A learner who knew
  nine of the ten digits had nothing higher to practise, sometimes for days.
  Now the next stretch opens once most of the words below are known: eight
  of the ten digits, and the same share for every stretch after.
- A number is still only asked once every word in it is known. A learner
  who hasn't got *seven* yet can be asked 12, but not 17, until *seven*
  is known.
- One word slipping back no longer closes everything above it again. The
  word itself comes back for practice, and the numbers built on it wait for
  it, but the rest of the stretch stays open.
- Stretches with three words or fewer still want all of them.
- To check by hand: a learner who has cleared eight of the ten digits sees
  10 to 19 questions, using only the digits they know.

## 0.415 — 10 October 2026

**Arabic words in a matching grid all line up on the right.**

- In "Match each word to its meaning", an Arabic word that fit on one line
  sat on the left of its card, beside the circle, while one long enough to
  wrap onto two lines sat on the right. Every Arabic word now starts from
  the right edge of its card, as Arabic is read, whether it wraps or not,
  so the column reads as one straight edge.
- The small print under an Arabic word — which form it is, or what it
  should have been once the grid is checked — sits under the word on the
  right too, rather than across the card from it.
- The English column is unchanged.
- To check by hand: a grid on a phone with a mix of short words and
  phrases long enough to wrap.

## 0.414 — 10 October 2026

**Every session follows one rule for which cards it practises: the session mix.**

- Every kind of session now works the same way: the home screen, a prep,
  and every mode on the Build screen. A session draws from its *pool* —
  all your cards, a prep's decks, or the cards you picked — and splits
  itself into three shares: 40% cards you're learning, 30% Cleared cards
  due for review, 30% Learnt cards due for review. When a share can't be
  filled, its places go to overdue Cleared cards, then overdue Learnt
  cards, then cards you're learning, then cards not yet due.
- New cards come in only to fill a gap in the learning share. Cards
  practised in the last three hours sit out, so somebody who comes back
  soon gets new cards and somebody who practises once a day works through
  what they have first. Never more than 20 cards in learning at once, and
  no new cards while overdue reviews add up to more than three days'
  practice — the app says "Catching up first" when that happens.
- This replaces the old limits (ten new words "at the front door", sixty to
  four hundred "in hand"), both of the rules that grew them with practice,
  the separate ordering for people who practise a lot, and the different
  counting in custom sessions.
- Sessions are 20 questions instead of 18 — ten cards, which the three
  shares divide exactly. Timed sessions are unchanged at about six a minute.
- The order of questions: still easiest first, with the three shares
  mixed together; never the same card twice in a row; a missed question
  comes back later, not straight after; and, new, no more than two cards
  of the same kind (word, sentence, number) in a row where the order allows.
- Matching grids are filled only from the session's own pool, so a grid in
  a session on one deck uses that deck's cards. A small deck gets fewer
  grids.
- The Build screen's modes are the same rule over a narrower pool: Fix
  mistakes, Not seen lately and Weak skills narrow which cards; Get started
  asks recognition questions only; Ultimate asks every question each card
  has, of every card the mix lets in.
- The number of cards ready on the home screen and a prep's forecast date
  follow the new rule.
- **Trade-offs:** in the practice simulation (two runs each, 90 days), a
  learner practising three times a day meets fewer new cards than before
  (74–80 against 95) and keeps a few fewer a month later (67–75 against
  79); once a day keeps about the same (24 against 22); a struggling
  learner's result moved a lot between runs (22–36 kept against 24), so
  it is not yet a clear gain. A keen learner sees each card about three
  times a day. Weak skills no
  longer always opens on the worst-going card. A custom session on a fresh
  deck now always starts, even with cards in learning elsewhere.
- **Worth checking by hand:** a session from a deck you haven't started; a
  prep session; one session of each Build-screen mode; and, after a few
  days away with reviews piling up, the "Catching up first" message.

## 0.413 — 9 October 2026

**The answers to choose from all look alike, so none gives itself away.**

- On every question that offers four answers (choose the meaning, choose
  the word, which word is missing, picture → choose), the three wrong
  answers are now the same kind as the right one: numbers beside numbers,
  single words beside single words, phrases beside phrases, and sentences
  beside sentences of about the same length. Until now they were drawn
  from anything the learner had met, so a number among three words, or a
  sentence among three single words, could be picked without knowing it.
- A number's wrong answers are made up rather than borrowed: numbers that
  are easy to mix up with it, as the number-range questions already did.
  Asked what خمسة means, the choices are things like 5, 15, 50 and 4, not
  5, book, house and water. Asked for the word for 40, the choices are
  other number words of one word each.
- Matching grids follow the same rule: a grid holds one kind only, and its
  spare meanings match. Words, phrases and sentences that are due together
  are put in separate grids.
- "Which word is missing" now needs other cards like the answer, as the
  other choice questions already did, and the teacher's list of what a
  card is waiting for says "a few more cards like it in this language".
- The trade-off: a card with fewer than four others of its kind (a
  learner's only two sentences, say) is not asked these questions, nor
  put in a grid, until more arrive; it is asked the other ways instead.
  A made-up number may be one the learner hasn't been taught yet.
- Worth checking by hand: a session with numbers, words and phrases in
  it, looking at the choices and grids; and a number question's choices.

## 0.412 — 9 October 2026

**Reports from students are for the administrator only.**

- Teachers no longer see what students report about questions. The flag
  button and the "reports from students" banner are gone from the Cards
  tab for anyone who isn't an administrator, and a teacher can no longer
  dismiss a report.
- The administrator sees every report as before, in Admin → Flags, and
  in the teaching space if they also teach.
- Students report exactly as before; nothing changes for them.
- The trade-off: a teacher no longer hears directly that one of their
  cards is wrong, nor can strike a reported sentence from the report. The
  administrator has to pass that on.
- Teachers on an older copy of the app see an empty reports list until it
  updates, rather than the reports.
- Worth checking by hand: sign in as a teacher who is not an administrator
  and see there is no flag button on the Cards tab.

## 0.411 — 9 October 2026

**Teachers decide which words keep their capital letters.**

- A word or phrase card now has a tick, "Keeps its capital letters", for
  words English always writes with a capital: Monday, English, TV, on
  Monday. Ticked, the card's English is left exactly as it was typed when
  it is dropped into the middle of a sentence ("See you on Monday"). It
  still gets a capital when it opens a sentence.
- The app no longer keeps its own list of such words (days, months, a few
  language names). A word that isn't ticked is written the usual way: a
  capital at the start of a sentence, none in the middle.
- The tick is offered on nouns, adjectives, pronouns and "Something
  else". It isn't offered on people and places, which always keep their
  capital, nor on verbs, prepositions and demonstratives.
- "I" keeps its capital with no tick: in the "I" columns of a verb table
  ("Yesterday I ate"), on the pronoun "I" written on the Pronouns screen,
  and in sentences like "Today I am tired".
- Cards the old list used to catch were ticked once, automatically, so
  nothing that read "Monday" yesterday reads "monday" today. A teacher can
  untick any of them, and an untick stays.
- Abbreviations such as TV still keep their capitals with no tick.
- The trade-off: a new card for a day, a month or a language (or any
  word English capitalises) needs its tick, or it will appear in small
  letters mid-sentence. And a ticked word typed in small letters stays
  small.
- Worth checking by hand: open a card for a day or a language and see the
  tick is on; and look at a few sentences with "I" in the middle.

## 0.410 — 9 October 2026

**The digit cards and the number groups keep step with the number words.**

- A digit card (٠ to ٩) now opens together with its word: ٣ comes in the
  same session as تلاتة, straight after it, and does not wait for a place
  of its own among the new words. A digit whose word the teacher has not
  written yet still comes in on its own, as before.
- For a learner who has already cleared a word, its digit card skips the
  reading step and starts at writing the digit. A digit card that has
  already been practised is left exactly where it is.
- A group card such as "Numbers 0 to 9" is never shown at a higher level
  than its weakest number. If 8 is still being learnt at level 1, the group
  shows level 1, and it is not asked anything higher until 8 catches up.
  Nothing it earned is lost: as its numbers climb, it goes back to where
  its own answers had put it.
- Once every number in a group (and every digit it is written in) is
  cleared, the group jumps straight to its top level. It still has to be
  answered right twice there, and still needs its reviews, before it counts
  as learnt.
- The trade-off: digits arrive in the same sessions as their words, so the
  first sessions of numbers carry a few more new cards. And a group can
  appear to drop a level when one of its numbers slips.
- These take effect after the learner's next answer, so a learner who
  already cleared the words sees the change one question into their next
  session.
- Worth checking by hand: on a learner part-way through 0 to 9 and 10 to
  19, that the group cards now read sensibly, and that the digit cards
  start moving in the next session.

## 0.409 — 8 October 2026

**A card's meaning starts with a capital letter when it stands on its own.**

- Wherever a card's English is shown by itself — on card tiles and in
  card lists, at the top of a card's own screen, in the question, in the
  choices and the matching grid, in the answer shown afterwards, and in
  the example sentences under a card — it now starts with a capital
  letter: "book" reads "Book", and "to eat" reads "To eat". A card that
  means two things gets a capital on each ("Office / Desk").
- Only how it looks changes. The card keeps what the teacher typed, and
  answers typed in English are marked exactly as before.
- Left as written: a meaning whose second letter is also a capital
  (iPhone, TV), and one that opens with a number or a blank.
- In the middle of a sentence, words still follow 0.408: no capital
  unless the card is a person or a place.
- Worth checking by hand: the card lists and a few questions on a phone,
  to see nothing reads oddly with its new capital.

## 0.408 — 8 October 2026

**Capital letters in the right places in English sentences.**

- When a sentence has a word filled into a blank — in practice questions,
  in conversations, and in the examples a teacher sees under a card — the
  English now follows the usual rule: a capital letter at the start of a
  sentence, and none in the middle. Before, a word kept whatever capital
  its card was written with, so a question could read "I like Coffee".
- People and places always keep their capital, wherever they stand, even
  if the card was written in small letters ("I live in Hue").
- A few words English always capitalises are left that way: "I" (and
  "I'm", "I'll" and so on), the days of the week, the months, and the
  names of languages such as Arabic and English. Abbreviations such as TV
  are left as written.
- Worth checking by hand: a name only keeps its capital if its card is
  marked as a person or a place. A name card saved with another subtype
  will now appear in small letters mid-sentence.

## 0.407 — 8 October 2026

**A card's name no longer looks oversized in the card list.**

- A card with a name of its own, such as a verb named "to eat", used to
  show that name on top in large bold type, above the Arabic. Those tiles
  came out taller and louder than every other tile in the list.
- Now the Arabic leads on every tile, and the name sits underneath it in
  the same small grey text as an ordinary card's meaning. Every tile in
  the list has the same shape.
- The trade-off: a named card is no longer headed by its name, so a list
  of verbs reads by the Arabic first, like everything else.
- Worth checking by hand: open a space with named verbs and look at the
  card list on a phone.

## 0.406 — 7 October 2026

**"This" agrees with "my sister" on real cards too.**

- 0.404 meant to fix هاد أختي, but on cards made in the editor it didn't.
  The editor saves each "my …" form with "doesn't apply" as its number
  and "a thing" as whether it is people. 0.404 only filled in what a form
  left empty, so those settings won and *this* stayed masculine.
- A form with a pronoun on the end now always takes its gender, number
  and whether it is people from the word it is built on: هاي أختي,
  هديك امي, هاي زوجتي, and هاد أخوي for the men. Where the word itself
  says nothing, the form's own settings still count.
- Nothing stored changes. Sentence cards using these forms list the
  corrected sentences as new ones waiting for approval.
- Worth checking by hand: open "This is my [relative]" and see each
  relative take هاي/هاد and هديك/هداك by its gender.

## 0.405 — 7 October 2026

**Numbers in sentences have a transliteration, and a missing one no longer
shows as a blank's name.**

- A number in a sentence card is now transliterated, put together from the
  transliterations written on the number screen and, for the thing
  counted, on the noun card. Before, it never was: "I have {{count-0-9}}
  {{animal}}" read "3indi {{count-0-9}}" in every example.
- A number is transliterated only where every word in it has one. If one
  word is missing, that version of the sentence has no transliteration.
- This is true of every blank, not only numbers. If the word in a blank
  has no transliteration, that version of the sentence is shown without
  its transliteration. If it has no English, it is shown without its
  English. The sentence is still made, in the examples, in your review
  list and in practice.
- In practice, a version with no English is not asked as a question
  about the English (translating to or from it), and a version with no
  transliteration is not asked as a question about the transliteration.
  It is asked in the other questions, and the next version is asked in
  its place.
- Sentences you already approved whose transliteration or English
  changed (a number that now has one, or a blank's name that is now
  gone) wait for you to review them again.
- Worth checking by hand: a sentence card with a counting tag and a noun
  tag, after writing transliterations for the numbers and the noun.

## 0.404 — 7 October 2026

**"This" agrees with "my sister".**

- A word like *this* in a sentence now takes the right form beside a
  noun with a pronoun on the end: هاي أختي, not هاد أختي. The noun's
  gender is set once, on its own word, and the forms with a pronoun on
  the end did not pass it on, so *this* fell back to its masculine form.
- The same for a noun's other forms: a plural of people such as خوات
  now takes هدول. Whether a noun is people is set on its own word, and
  the plural did not pass that on either.
- Adjectives and verbs beside these forms agree the same way.
- Nothing stored changes. A sentence card already reviewed lists the
  corrected sentences as new ones waiting to be approved; the old wrong
  ones drop away.

## 0.403 — 7 October 2026

**Counting tags bring the number only, never a noun.**

- In a sentence card, `{{count-0-9}}`, `{{count}}` and the other counting
  tags are now filled with just the number, in the form it takes before a
  noun: تلات, not تلاتة, and no noun beside it. Before, they also brought
  one of your nouns: "I have {{count-0-9}}" came out as "I have 3 books".
  The noun is yours to write.
- Write a noun tag straight after the counting tag, as in "I have
  {{count-0-9}} {{animal}}", and the number counts that noun, as 0.402
  added: "I have 3 dogs", with the noun in the form the number calls for.
- In Hebrew, where the number before a noun changes with the noun's
  gender, the tag offers both forms. If you write the noun yourself, strike
  the sentences whose number doesn't match it. With a noun tag, the app
  picks the right one.
- In Palestinian Arabic, "two" is said with the noun's dual form and no
  number word, so a counting tag only fills in 2 when a noun tag follows
  it.
- The counting questions the app makes to teach counting, like "3 books",
  are unchanged.
- Sentences you approved with a counting tag now read differently, so they
  wait for you to review them again.
- Worth checking by hand: a sentence card with a counting tag and a noun
  you wrote yourself, and one with a counting tag and a noun tag.

## 0.402 — 7 October 2026

**A number in a sentence counts the noun you put after it.**

- In a sentence card, a counting tag followed straight away by a noun
  tag — "I have {{count-0-9}} {{animal}}" — now makes "I have 3 dogs".
  Before, the counting tag brought a noun of its own, and the sentence
  came out as "I have 3 books dogs".
- The noun takes the form the number calls for: the plural, the pair, or
  the singular after eleven in Palestinian Arabic. A word after it that
  agrees, like an adjective, agrees with the counted noun.
- A noun card that can't be counted with that number (because it is
  missing a form the number needs) is left out of that sentence, rather
  than shown wrongly.
- It only works when nothing but a space stands between the two tags, in
  every field of the sentence.
- A part's "Filling blanks" section on the number screen now says this.
- Worth checking by hand: write a sentence card like "I have
  {{count-0-9}} {{animal}}", open its review, and see that each sentence
  counts the animal once.

## 0.401 — 7 October 2026

**A noun's forms go one, two, many.**

- On a noun card the boxes are now in the order **singular, dual,
  plural, special plural after 3–10**. Before, the dual came last. A
  person or an animal has that order on each side.
- The same order is used wherever a word's number is picked, for every
  kind of word, so it reads the same everywhere.
- Nothing stored changes. Every form stays in the box it was in, only
  the boxes have moved.

## 0.400 — 7 October 2026

**Three fixes from learners' reports: counting says what is counted, match
boards stop marking right pairs wrong, and reports on number questions are
clearer.**

- **A counting question now names the thing being counted.** It used to
  show only the number, "1", then expect "one dog" in Arabic, leaving the
  learner to guess the dog. It now shows "1 dog".
- **Match the pairs never puts two words that share a meaning on one
  board.** A board could show مبسوط as "Content" beside another word
  shown as "happy". Pairing مبسوط with "happy" was marked wrong, though
  the card accepts "happy" too. Words that share any meaning, and two
  forms of the same card, now go on different boards.
- **Reports on number, time and counting questions say the app made the
  question.** They used to say the card was "not on the site any more",
  which read as though it had been deleted. The app builds these
  questions itself and never stores them as cards.
- **Every report now records the answer the app expected**, and what was
  asked is now the question as it was shown ("عشرة كتب", not "عشرة").
  This only applies to reports sent from this release on.
- Worth checking by hand: practise counting and see that the noun is
  shown beside the number.

## 0.399 — 7 October 2026

**A noun's "special plural" box says what it is for.**

- On a noun card, the box that used to be called "Plural after 3 to 10" is
  now **"Special plural after 3–10 (days, months)"**. Next to "Plural" the
  old name made it look like there was one plural for 3 to 10 and another
  for counts above 10. There isn't: 3 to 10 take the plural, and 11 up take
  the singular. This box is only for the few nouns whose plural changes
  after 3 to 10, like خمس تيام. Every other noun leaves it empty.
- Its short tag, shown on narrow screens and in the card list, is now
  "special pl." instead of "pl. 3–10".
- The line under the box now also says what every other noun does: 3 to
  10 take the plural, and 11 up the singular.
- Nothing about existing cards changes. Only the names are different.

## 0.398 — 8 October 2026

**The English of a counted noun comes only from its card.**

- When a number is practised with a noun ("10 books"), the English of the
  plural is now always the one written in the noun card's plural box.
  The app no longer makes a plural up by putting an "s" on the singular.
- A noun whose plural box has no English is left out of counting until it
  has one. On the numbers screen it is listed with what it is missing:
  "no English for the plural".
- A plural's English is used exactly as written, even when it is the same
  as the singular's.
- One thing is still the app's own choice: English uses the singular's
  English for one and the plural's for every other number, though Arabic
  counts eleven and up with its singular noun.
- Worth checking by hand: on the numbers screen, under counting, see
  whether any of your nouns now say "no English for the plural", and fill
  those in.

## 0.397 — 8 October 2026

**"10 books", not "10 bookses".**

- When a number is practised with a noun, the English could come out as
  "10 Bookses". That happened when the English on the noun's singular
  already ended in "s" ("Books") and the plural box was empty or said the
  same thing. The app added "es" to a word that was already plural. It
  no longer adds an ending to a word that already ends in a single "s".
- From eleven up, the English said "11 book", because Arabic counts with
  the singular there. The English now says "11 books": singular for one,
  plural for every other number.
- Worth checking by hand: a noun whose singular's English says "Books" is
  worth correcting to "Book". It still says "1 Books" for one, which the
  app can't tell is wrong.

## 0.396 — 7 October 2026

**Palestinian "in" and "at": بالشغل is taught, and every everyday spelling counts.**

- Questions now show **بالشغل** where a card says في الشغل and means a
  place ("at work", "in the house"), because that is what people say.
  The transliteration follows: "bish-shughl" instead of "fish-shughl".
  Cards that have a recording keep their own wording, so the text matches
  the voice. So do listening questions.
- Typed answers accept **بالشغل, في الشغل and فالشغل** (the joined spelling
  used in texting) for each other. Before, فالشغل came back "Very close"
  and بالشغل "Not quite". In transliteration, "bish-shughl" and
  "fish-shughl" both count. "fil-shughl" is still wrong, because ش is a
  sun letter.
- Writing في where people say بـ is still marked right, with a line
  underneath: "People usually say أنا بالشغل."
- Not swapped where the two mean different things: بـ as "by" or "with"
  (بالسيارة, by car), في as "there is" (في ناس), or a question where you
  write down a recording.
- The card's **Examples** and the **sentence review** show each sentence the
  way students will see it, with an "Also accepted" line underneath listing
  the other versions that are marked right.
- **Check by hand:** the app judges "a place" from the card's English
  ("in", "at", "on"). A card whose English doesn't say so keeps في as
  written. Look over a few sentence cards that use في in the review.
## 0.395 — 7 October 2026

**One card for each meaning, learnt on its own.**

A word with two meanings, like صَبِر (cactus, and patience), or two words
for one English word, like صح and يمين (both "right"), can now be one card
per meaning. Each card has its own progress and schedule and goes in its
own decks.

For students:

- If two of your cards show the same thing, a question says which one it
  means, in the small line under the word: the teacher's clue (such as
  "the plant"), or the other card ruled out ("not patience"). This works
  both ways: "right" can say "not صح".
- Giving the other card's answer isn't marked wrong. The app says so ("Yes,
  it also means 'patience'. Now the other meaning.") and asks again, with
  nothing recorded.
- In multiple choice, the other card is never one of the wrong options.
- Reading or spelling a word you have on two cards (from its
  transliteration, or from a recording) is only asked on one of them, so
  you don't practise it twice.
- If you only have one of the cards, nothing changes.

For teachers, in the card editor's new **Meanings** section:

- It lists your other cards with the same word ("Same word: patience") or
  the same English ("Same English: صح"), as you type. Tap one to open it.
- An optional **Clue** says which meaning this card is. Without one,
  questions name the other card instead.
- **Another meaning of this word** saves the card and opens a new one with
  the word, its other forms and its recordings already filled in, the
  English empty, no pictures, and no decks yet.
- **Another word for this meaning** saves the card and opens a new one
  with just the English filled in.
- If you change the spelling or recordings of a word another card shares,
  you're asked whether to change it there too.
- The Cards tab lists cards with more than one meaning written on them
  ("book / notebook"). **Split** makes one card per meaning in the same
  decks, and students keep the progress they had. **Keep as one card**
  says the meanings are learnt together, and the card isn't listed again.

Worth checking by hand: split a card a student is already learning, and
see that both new cards show the progress the original had on their
device.

## 0.394 — 7 October 2026

**In the matching grid of recordings, the play button is a button of its own.**

- The play button on each recording is now wider — a long rounded button
  rather than a small circle — so it is easier to hit.
- Tapping the play button only plays the recording. Tapping anywhere else
  on the card picks it up to be matched, as with any other card. Before,
  every tap on the card both played it and picked it up (or undid its
  pair), so listening through the column to find the right one kept
  disturbing pairs already made.
- Pressing the play button again while it is playing stops it.
- To check by hand: on a phone, that the play button is comfortable to
  tap and the rest of the card still selects it.

## 0.393 — 7 October 2026

**Counting forms of numbers are practised with something to count.**

- The form a number takes when it counts things — Arabic three to
  nineteen before a noun, one with a masculine or a feminine word, the
  Hebrew masculine and feminine forms of one to nineteen and two's paired
  forms — is no longer asked on its own. Each time it comes round it is
  asked as a short phrase: the number with one of your noun cards beside
  it, in the shape that number needs, such as "3 books". A different noun
  each time.
- Only nouns the student has already learnt in that shape are used. Until
  there is one, that counting form simply waits and isn't asked at all; it
  doesn't take up a place among the new words meanwhile.
- Arabic two and Hebrew two's plain masculine and feminine forms never
  stand straight in front of a noun, so they are practised inside
  "22 books"-style phrases, once twenty is learnt.
- Hebrew's form for three to nine before "thousands" counts thousands, not
  things, and is practised as before.
- What students had already earned on these forms carries over. A right
  answer also counts as practice on the noun.
- The forms are still shown on each number's card for reading, and the
  "3 books" question each stretch of numbers asks is unchanged.
- Worth checking by hand: a student who has learnt a few nouns should see
  phrases like "3 books" where they used to see "three · before a noun".

## 0.392 — 7 October 2026

**Play buttons sit in the middle of their cards.**

- In "Match each recording to its word", the play button on each card
  on the left now sits in the middle of the space beside the pairing
  number, instead of pressed up against the number with the rest of the
  card empty. The correction shown under a wrongly paired card after
  checking is centred with it. The same goes for the grids that match
  number recordings to their figures.

## 0.391 — 7 October 2026

**Numbers up to eleven digits, in Check a number and in practice.**

- Check a number now says every number up to 99,999,999,999 as typed.
  Before, it kept only the first seven digits without saying so:
  800,413,901 came back as 8,004,139. A number longer than eleven digits
  now gets a message saying so, instead of an answer for part of it.
- A language's numbers have a new part, **Numbers 1,000,000,000 and
  over**, with boxes for the word for a billion (one, two, and the
  plural where the language has one). It opens for students once the
  teacher has written those words, like any other part.
- The part that was "Numbers 1,000 and over" is now **Numbers 1,000 to
  999,999,999** and asks numbers up to nine digits. It needs no new
  words, so it stays open wherever it was open. Most of its questions are
  now nine-digit numbers, where most were seven. Any question a student
  already had from it comes back once as a different number.
- Number blanks in sentences have the new range to tick too. A sentence
  already written with the 1,000-and-over blank keeps meaning 1,000 and
  up, so it is now filled from the billions as well. Ticking only 1,000
  to 999,999,999 gives a blank of its own, called 1000-999999999.

## 0.390 — 7 October 2026

**Two new matching grids for numbers you can hear.**

- Beside "Match each recording to its word", sessions can now ask
  "Match each recording to its Arabic numeral": a play button for each
  number down one side, and figures like 40 down the other.
- And, in Arabic, "Match each recording to its Eastern Arabic numeral":
  the same, with ٤٠ on the other side. Like the other questions that use
  these figures, it only starts once the ten figures ٠ to ٩ have been
  learnt.
- Only numbers your teacher has recorded are used, and only ones that
  are a single number — "forty" can be in the grid, "hundred" or "and"
  cannot. A grid needs at least three recorded numbers, and everything
  on the right-hand side is a number, never an ordinary word.
- Both sit on the second level of the ladder, next to the other
  matching grids.

## 0.389 — 7 October 2026

**Number blanks: pick Numbers or Counting things, then tick the ranges.**

- In the list of blanks for a sentence, numbers are now two entries at
  the top: **Numbers** and **Counting things**. The separate ranges are
  no longer listed one by one.
- Choosing either one shows the ranges with tick boxes: 0 to 9, 10 to
  19, 20 to 99, 100 to 999, and 1,000 and over. Tick as many as you
  like and they make one blank. Ticking 0 to 9, 10 to 19 and 20 to 99
  gives a blank called 0-99, and counting things gives count-0-99.
- The ranges you tick must touch, so a blank always covers one unbroken
  stretch of numbers. If you tick two ranges with a gap between them,
  the ranges in between are ticked for you.
- In a blank that covers several ranges, the ranges take turns, so each
  comes up about as often as the others. A 0-99 blank gives a number
  from 0 to 9 a third of the time, not one time in ten.
- Tap a number blank that is already in a sentence to change its
  ranges. Its ticks open as they are.
- Ticking all five is the same blank as "any number" (or "any number of
  things") was before.
- Sentences you already wrote keep working as they were, including ones
  using the old names such as 11-99.
- **Trade-off:** a blank can't skip ranges. For example, 0 to 9 together
  with 100 to 999 isn't possible.

## 0.388 — 7 October 2026

**A lone block under "Learn more" sits in the middle.**

- After you answer, the things under "Learn more" sit two to a row. When
  one is left over on a row of its own, it used to sit in the left half
  with an empty gap beside it. It now sits centred in the row, so the box
  looks finished rather than as if something were missing.

## 0.387 — 7 October 2026

**"My house is" and "my houses are" from one noun blank.**

- A noun blank can now read three ways in English, like a pronoun blank
  or *this*: the noun on its own (*my house*), with "to be" after it
  (*my house is*), or as a question (*is my house*). The Arabic stays as
  it is.
- The app chooses between *is* and *are*, so a sentence comes out right
  for every form in the blank: "my house is big" with بيتي and "my
  houses are big" with بيوتي. Before, a teacher had to type "is" into the
  English, and it read "houses is big" whenever a plural came up.
- Plurals and pairs take *are*. The singular, and a word marked as having
  no number (*water*), take *is*.
- You are only asked about this when some noun in the blank has a
  plural. For a singular noun, typing "is" yourself still works.
- *With or without a pronoun on the end* is still its own question. It
  is asked next, after you choose how the noun reads.
- This works for a group tag and a card's ID with nouns in it too. In a
  tag that also has adjectives, "with to be" still means "I am tired"
  with no one named, and the nouns stay out of it, as before.
- To check by hand: give a noun a plural, put a {{noun-is}} blank in
  "{{noun-is}} big", and see that the examples read "… is big" for the
  singular and "… are big" for the plural.

## 0.386 — 7 October 2026

**Finding a custom tag by typing its name.**

- In the sheet where you add custom tags to a card, the box at the top
  now also searches. As you type, the list underneath narrows to the tags
  whose names contain what you typed, so with a long list you can find
  the tag you want instead of scrolling for it — and see that a tag
  already exists before making a second one like it.
- If nothing matches, the sheet says so, and Add still creates a new tag
  with that name. Clearing the box brings the whole list back.

## 0.385 — 7 October 2026

**A shorter, clearer list of number blanks.**

- When you add a number blank to a sentence, the list now offers only
  the current number ranges: 0 to 9, 10 to 19, 20 to 99, 100 to 999 and
  1,000 and over, and the same five with "count" in front for counting
  things. The old names (0 to 10, 11 to 99, and the old counting ranges
  1 to 2, 3 to 10 and 11 to 20) were showing up next to them, which
  made it look like there were overlapping choices.
- Sentences you already wrote with one of the old names still work and
  still get filled with numbers as before. You don't need to change
  them.

## 0.384 — 7 October 2026

**"I am tired" sentences show the other persons too.**

- Practising a sentence like تعبان اليوم from English, the person shown
  is now picked at random each time: *I am tired today*, *you are tired
  today* or *he is tired today*. Before, a new sentence always showed
  *I am* until you had got it right, so it looked as if that was all it
  meant. Any of them is still accepted when turning it into English.
- In a card's examples, and in the list of sentences to approve, each
  meaning now has its own line instead of being joined by slashes on one
  line, which read like a single sentence starting with "I am".
- Trade-off: other generated sentences with more than one meaning also
  show one picked at random, rather than repeating the one you missed.
- To check by hand: open a sentence card with an "I am tired" blank,
  look at its examples and its review list, then practise it a few times
  from English.
## 0.383 — 7 October 2026

**Every card list has a view button: small grid, large grid, list or table. Teachers can filter cards by kind and subtype.**

- The card-size button over a card list is now a view button. Each press
  moves to the next view: small grid, large grid, list, then table, and
  back to the start. Its icon is a picture of the view the list is in.
- The large grid is the size that used to be called Medium. The old
  Large size has gone.
- The list shows one line per card: the word and its meaning, or how it
  sounds where it has no meaning written.
- The table shows the word, transliteration, meaning, kind, subtype,
  decks, whether it has a recording, its review status, and when it was
  created and last modified. On a phone it scrolls sideways inside its
  own frame.
- Students get the view button on all three of their card lists: their
  cards, a deck's cards, and the cards on Progress. Their table shows the
  word, meaning, kind, subtype and level.
- Each list remembers its own view on the device, so the Cards tab can
  stay a table while decks stay a grid. A device that had chosen Medium
  or Large starts on the large grid.
- On the teacher's Cards tab and in a deck, Filter starts with *Kind*:
  tick any of Word or phrase, Sentence and Scene. Ticking Word or phrase
  offers its subtypes (Noun, Verb and so on, plus *No subtype*). Ticking
  Scene offers Text and Conversation. Several can be ticked at once, and
  a kind's subtypes narrow only that kind, so "nouns and every sentence"
  works.
- To check by hand: on a phone, press the view button through all four
  views on the Cards tab, open a deck and see that it kept its own view,
  and select a few cards in the table view.
## 0.382 — 7 October 2026

**A new version no longer restarts the app while you are using it.**

- When a new version was put out, the app restarted itself onto it — at
  the end of a session, when you switched away from the app, or straight
  away if you were not in a session. Anything typed and not yet saved,
  such as a card half written in the editor, was lost.
- Now a bar at the bottom says a new version is ready, with Reload and
  Later. Save what you are doing, then press Reload. Later hides the bar;
  the version line in the top-right menu still offers Reload.
- If you open or refresh the app and the new version arrives before you
  have tapped or typed anything, the app still switches to it by itself,
  so you do not have to refresh twice. Nothing can be lost at that point.
- Until you reload, you keep using the version you had open. Your answers
  are saved as before.

## 0.381 — 6 October 2026

**"What is this?" and "what are these?" from one sentence card.**

- A blank for *this* can now read three ways in English, the same as a
  pronoun blank: *this*, *this is*, or *is this*. The Arabic stays as it
  is. With *Every form in turn* (0.379), شو {{is-this}}؟ comes out as
  "what is this?" with هاد and هاي and "what are these?" with هدول,
  where the plain {{this}} gave "what is these?".
- The *is* or *are* follows whichever form the sentence shows, including
  when the form is picked to match a noun beside it: "this is my friend",
  "these are my friends".
- When you choose a demonstrative blank in the editor, it asks how it
  should read, as choosing a pronoun does. The same goes for a group
  tag or a card ID with demonstratives behind it.
- The English is worked out automatically: *this* and *that* take *is*,
  *these* and *those* take *are*. Unlike pronouns, there is no place yet
  to type a different wording for a demonstrative.
- To check by hand: change the blank in "شو {{this}}؟" to the question
  reading (*is this*), keep *Every form in turn*, and see that the
  preview reads "what is this?" twice and "what are these?" once.

## 0.380 — 6 October 2026

**The examples of a sentence say when a word is shown in its main form only.**

- On a sentence whose only blank is filled by "this" or an adjective,
  the *Examples of this card with filled blanks* list now says, under
  the sentences, which words it is showing in their main form only —
  for example "Only the main form of هاد is used here" — and where to
  change that: *Every form in turn* under *Which forms … uses*.
- The line goes away once *Every form in turn* is chosen, and it never
  shows for a word that has only one form or for a blank that takes its
  form from another blank.

## 0.379 — 6 October 2026

**A sentence with "this" or an adjective as its only blank can go through every form.**

- "What is {{this}}?" used to be asked with هاد only, never هاي or هدول,
  because words like *this* and adjectives take their form from the
  word beside them, and with only one blank there was nothing beside
  them to pick a form.
- A sentence whose only blank is filled by such a word now asks
  **Which forms it uses**: *Main form* (as before) or *Every form in
  turn*. With the second, each form is its own sentence — "what is
  this?" with هاد, with هاي, and "what is these?" with هدول — and the
  question says which form it is (masculine, feminine, plural).
- The same answer already offered in sentences with more than one
  blank, *Nothing — every form in turn*, now works for these words too.
  Until now it only did for verbs.
- Nothing changes until a teacher picks it. Main form stays the default
  so that a sentence that writes the word out, like "the weather is
  {{adjective}}", is not met with the feminine beside a masculine word.
- To check by hand: open the sentence, choose *Every form in turn*, and
  see that the preview lists three sentences.

## 0.378 — 6 October 2026

**A person's forms open folded.**

- On a word card for a noun that is a person, every form — masculine and
  feminine, singular, plural and the rest — now opens folded under its
  name, even the ones already written in. Tap a name to open that form.
  Before, every written form opened at once, which filled the screen with
  fields and pronoun tables before anything else on the card.
- Animals and things are unchanged: a form opens where something is
  written in it.

## 0.377 — 6 October 2026

**Learn more: shorter labels, a centred play button, and related words like the rest.**

- "This is how it's pronounced" is now "How it's pronounced", "This is
  how it sounds" is now "How it sounds", and "This is how it's written"
  is now "How it's written".
- The play button sits in the middle of its half of the row instead of
  against the left edge.
- "Built on the same root" (and, for Vietnamese, "Also spelt this way,
  with a different tone") now has the same small heading as the other
  items and takes half a row like them, instead of a larger heading
  across the full width. It shares a row with another item where there
  is one; on its own it keeps to its half.
- How it's pronounced and how it sounds are always the pair on one row.
  Other items now come after that row instead of before it.

## 0.376 — 6 October 2026

**A new matching exercise with recordings, and no "Learn more" after matching.**

- **Match the recordings**: five play buttons down the left, five words
  in Arabic script (plus two spare) down the right. Tap a recording to
  hear it, then tap the word it says. There is no English on the screen.
  The tiles look and work exactly like *Match the pairs*: the same
  numbered circles, and tapping a paired tile takes it apart again, so
  listening to one again un-pairs it. After checking, a recording paired
  wrong shows the word it should have been, and the tiles still play.
- It sits on the second level, next to *Match the pairs*. It is offered
  on a card with a recording once at least two other cards have one too,
  and it steps aside for "Can't listen right now" and offline like the
  other listening exercises.
- **Trade-off:** a card with a recording now has this one more question
  to pass before the writing exercises open. That includes cards already
  past that point: until a learner gets it right, those cards stop
  counting as cleared or learnt, and Prep mode dates move a little
  later. Cards without a recording are not affected.
- After either matching exercise, the "Learn more" section and the
  teacher's note are gone. Both only ever described the first word in
  the round, without saying which.

## 0.375 — 6 October 2026

**"Learn more" under an answer is more compact: two things to a row.**

- The short items in the Learn more box now sit side by side, two to a
  row: how a word is pronounced on the left, how it sounds (the play
  button) on the right. Written form and the number in the language's own
  figures pair up the same way. The box is about half as tall, so
  Continue is closer to the answer.
- The phrase a word turned up in, and the related words, still take the
  full width: they are too long to share a row.
- When there is an odd number of short items, the first one gets a row
  to itself, so the pronunciation and the recording stay together.
- The play buttons inside the box are a size smaller to fit half a row,
  and where a word has a regular and a slow recording the two sit one
  above the other. To check by hand: a long transliteration on a small
  phone wraps onto a second line rather than squeezing the play button.

## 0.374 — 6 October 2026

**Progress follows numbers through their decks, and a deck counts every number in it.**

- The "Numbers" section is gone from Progress. To follow how the numbers
  are going, open a deck that holds them under Decks.
- A deck's own screen now lists every number card in it. Before, it
  listed only the ones being worked on, and left out numbers whose part
  hasn't opened yet (10 to 19 while 0 to 9 is still being learnt, for
  example). Those now appear at the end under "Opens later", and the
  "x of y cards fully learnt" line and the bar count them too, so they
  match the deck's tile on Progress.
- How much is left on a deck, and when it could be done, now includes
  those numbers as well, so the dates under a deck, and Prep mode's
  sessions a day for a deck with numbers in it, come out a bit later
  and closer to the truth.

## 0.373 — 6 October 2026

**Progress gives Prep mode a heading of its own, and the prep's delete button matches the rest.**

- On Progress, Prep mode now sits under its own "Prep mode" heading, with
  one line saying what it is for. Its button says "Start prep mode" while
  there is no prep, and "Edit prep mode" once there is one.
- The headings on Progress ("Prep mode", "The ladder", "Decks") are now
  drawn like the ones on the Courses tab ("My courses", "Join a course"),
  instead of small grey capitals.
- The delete button at the bottom of the prep screen is now a square
  outlined icon the height of Save, drawn like the icons beside New card
  under Teaching › Cards. Before, it was a short, wide box.

## 0.372 — 6 October 2026

**"Learn more" under an answer is open from the start.**

- Everything else worth knowing about a card — what it means, how it
  sounds and is written, the phrase it turned up in — is now shown straight
  away under the answer, beneath a plain "Learn more" heading. It used to
  open on a tap.
- The arrow beside "Learn more" is gone, and the box can no longer be
  folded away. The trade-off: on a card with a lot to say, the Continue
  button sits further down the page.

## 0.371 — 6 October 2026

**Prep mode can aim at Cleared, and its screen works like the rest of the app.**

- A new "Target level" choice, Cleared or Learnt, under the decks. Cleared
  means every card answered right all the way up its levels; Learnt adds
  the two reviews a few days apart that keep it. Aiming at Cleared, the
  home screen's prep tile counts cards cleared rather than learnt, its
  percentage and sessions a day are worked out to Cleared, the earliest
  date comes sooner, and the prep counts as done once every card is
  cleared. A prep set up before this aims at Learnt, as it did.
- "Decks to have fully learnt by then" is now "Decks to target", and the
  decks are chosen the way a card's decks are: the chosen ones as pills
  you can take off, and a button opening the list to add more.
- Save sits in the bar pinned to the bottom of the screen, as on the
  other forms. "Stop prepping" is now a delete icon at the left of that
  same bar.

## 0.370 — 6 October 2026

**A meaning with a comma in it is marked as one answer.**

- An answer like "He is cold, he wants a jacket" was marked wrong even
  when typed exactly as the card has it, with or without the comma, and
  "He is cold" on its own was marked right. The app read every comma in a
  meaning as a break between two separate answers. Now only a slash (or a
  semicolon) separates answers; a comma is part of the phrase, and
  whether you type it does not matter.
- Trade-off: a card that used a comma to list two meanings ("big, large")
  now needs the whole thing typed. Write such a card with a slash
  ("big / large") to accept either.

## 0.369 — 6 October 2026

**On a number system, the counting examples wait for the word they show.**

- Under each number, the read-only line that shows it counting something
  is now called "Examples of counting things" (it was "Counting a
  thing").
- On a number with a "before a noun" box, such as 3 to 19 in Arabic, the
  examples appear only once that box is filled. Before, they showed as
  soon as the counting word was typed, made from a word you hadn't given
  yet. Numbers without that box show their examples as before.

## 0.368 — 6 October 2026

**Practising a lot moves you forward instead of holding you in place.**

- One wrong answer no longer cancels a card's reviews. A cleared card
  becomes learnt after two reviews on later days, and before this a single
  slip, even while practising the same day, cancelled both and the wait
  started again. Now only two wrong in a row does, the same rule that
  moves a card down a level.
- A number group such as 0–9 counts as learnt once its own reviews are
  done and you know every number in it (each one cleared). Before, every
  number and all ten numerals ٠ to ٩ had to be fully learnt at the same
  moment, so 0–9 could sit on "Cleared" for weeks.
- The next group of numbers, such as 10–19, opens as soon as you've
  cleared every number in the group before it, or finished that group's
  own questions, whichever comes first. Before, only the group's own
  questions counted, and they come up rarely.
- A verb's next tense opens once you've cleared the tense before it.
  Before, it waited until the earlier tense had been remembered for four
  days, which practising more couldn't speed up.
- Trade-off: "learnt" is a little easier to reach, since a card with one
  slip still gets there.
- To check by hand: in a custom session of numbers only, 0–9 should move
  past "Cleared" within about two weeks of steady practice.

## 0.367 — 6 October 2026

**The Arabic numeral keys are shuffled, so you have to know each numeral.**

- On questions where you write a number in Eastern Arabic numerals
  (١٢٣), the keypad keeps its shape, but which numeral sits on which key
  changes with every question. Before, they were always in counting
  order, so you could find ٤ just by counting along the keys, without
  recognising it. The keys stay put while you answer a question.
- Trade-off: you can no longer rely on knowing where a numeral is from
  your phone's dialler; you have to read the keys.
- Questions asking you to write a number as 123 now just say "Write in
  Arabic numerals (123)", whether you read or hear it. The play button
  already tells you to listen.

## 0.366 — 6 October 2026

**Bigger keys for writing numbers in Arabic numerals.**

- When a question asks you to write a number in Eastern Arabic numerals
  (١٢٣), the keys are now laid out like a phone's keypad: three across,
  ١ ٢ ٣ on top and ٠ at the bottom, the same layout as phone diallers
  and number keyboards in the Arab world. Before, all ten were squeezed
  into one row and were hard to hit.
- Delete and Clear sit in the keypad's bottom row, on either side of ٠.
  On time questions the bottom row has a colon key instead, and Clear
  moves to its own row underneath.
- These questions no longer bring up your phone's keyboard. It only
  offered 4 for ٤, and some phones raised it anyway when you tapped the
  answer box. On a computer, you can still type the answer if your
  keyboard has Arabic numerals.

## 0.365 — 6 October 2026

**Easier on your phone: less heat, less battery, less data.**

- Your answers are no longer sent to the server one by one. Before, a few
  seconds after almost every answer, the app uploaded your whole card
  collection and downloaded it again. That kept your phone's Wi‑Fi or
  mobile data busy for the entire session and could make the phone warm.
- Each answer is still saved on your phone the moment you give it. Your
  progress now goes up when the session ends, when you switch away from
  the app, and every few minutes during a long session.
- If you use two devices, the other one sees your latest answers once
  you finish the session or leave the app. During a long session it can
  be up to a few minutes behind.
- Timed sessions: the countdown now updates once a second, and stops
  completely while the session is paused. Before, it redrew the whole
  question screen twice a second, even while paused.
- Sound effects: the phone's sound system now switches off after ten
  quiet seconds and back on for the next sound. Before, it stayed on from
  the first sound until you closed the app.

## 0.364 — 6 October 2026

**Every question asking for a number in figures is worded the same way.**

- Typing a number as 123 is now always asked as "Write the number in
  Arabic numerals (123)", or "Listen, then write the number in Arabic
  numerals (123)" when you hear it. Before, the same thing was asked
  three different ways.
- A number word such as ثلاثة, whose meaning is 3, no longer says
  "Write in English": it asks for the number, as the other number
  questions do. Which questions you get and how answers are marked are
  unchanged.

## 0.363 — 5 October 2026

**Learn to read and write numbers in Eastern Arabic numerals (١٢٣).**

- The ten Eastern Arabic numerals, ٠ to ٩, now come with your numbers as
  ten cards of their own. Each is asked two ways: see ٤ and write 4, then
  see 4 and write ٤.
- Once you have all ten, every range of numbers and the clock ask two
  more questions: write 47 as ٤٧, and read the number in Arabic words and
  write it as ٤٧ (or ٠٧:١٥ for a time).
- Those questions come with an on-screen pad of the ten numerals, so you
  don't need a keyboard that has them. Typing the right number in Arabic
  numerals (47) gives you a second go, with a reminder of which numerals
  are wanted.
- A range of numbers now counts as learnt only once all ten numerals are
  learnt too. Progress shows the ten as their own tile in Numbers, and a
  range that is waiting on them says how many numerals are left.
- The first time all ten are done, the ranges take a short step back to
  pick up the two new questions before moving on.
- The app now uses the proper names throughout: Eastern Arabic numerals
  for ١٢٣, and Arabic numerals for 123. The numeral cards also mention
  that Arabic speakers often call ١٢٣ "Indian numerals" (أرقام هندية).
- Hebrew and Huế Vietnamese use Arabic numerals, so nothing changes there.

## 0.362 — 5 October 2026

**"Learn more" on a number no longer spells it out in English.**

- The English words for a number ("forty-seven") added in 0.354 are gone
  from "Learn more". English is not what is being learnt; the Arabic
  figures, the transliteration and the recording stay.

## 0.361 — 5 October 2026

**A closed form shows only its name.**

- In the Forms section of a card, the line of advice under a form's name —
  such as "Only for the few nouns whose plural changes after three to ten,
  like days or months…" or "Empty — never asked." — now shows only while
  that form is open. A closed form shows its name and what is written in
  it, and nothing else.

## 0.360 — 5 October 2026

**The cursor in the number box is the size of the numbers.**

- Before you type, the blinking cursor in the number answer box was the
  height of the small "Type the number" prompt and then jumped to the
  size of the digits. It is now the height of the digits from the start.
  The prompt stays small and centred.

## 0.359 — 5 October 2026

**Each form on a card opens and closes under its name.**

- When creating or editing a card, every form in the Forms section — Form 1,
  Form 2, a noun's singular, plural and dual, an adjective's feminine and
  plural — now has a heading you tap to open or close it, the same as the
  attached pronouns and the practice choices.
- A form starts closed when nothing is written in it, and open when
  anything at all is: a word, a meaning, a transliteration, a recording, a
  picture, or any of its attached pronouns.
- A closed form shows what is written in it under its name, or "none yet",
  so a card can be read without opening every form.
- A form you add with "Add a form" opens straight away, ready to write in.
- The plural after three to ten, which had a fold of its own, now works
  the same way as every other form.

## 0.358 — 5 October 2026

**Learn more is easier to read.**

- The "Learn more" link under an answer, and the arrow beside it, are a
  little bigger, so they are easier to spot and to tap.
- Inside Learn more, the words themselves — the meaning, how it's
  pronounced, how it's written, the phrase it turned up in — are a size
  larger.
- The play button under "This is how it sounds" is smaller there, so it
  no longer outweighs the words around it. The play button on a listening
  question is unchanged.

## 0.357 — 5 October 2026

**The number box asks for "the number", centred.**

- The prompt inside the number answer box now says "Type the number"
  and sits in the middle of the box. It used to sit too low, and on a
  word whose meaning is a number it said "Type the English".

## 0.356 — 5 October 2026

**A bigger, number-sized box for answers typed on the number pad.**

- On the questions that bring up the phone's number pad — writing a
  number in figures, and "what does this mean?" on a word whose meaning
  is a number — the answer box is now taller and narrower, sits in the
  middle of the screen, and shows the digits in large type.
- These questions have no button for the on-screen letter keys.
- Writing a number out in Arabic or Hebrew is unchanged: it keeps the
  normal answer box, the letter keyboard and the on-screen keys button.
  Times like 7:15 also keep the normal box and keyboard.

## 0.355 — 5 October 2026

**"How this form can be practiced" opens the same way as "Its attached pronouns".**

- When creating or editing a card, the practice choices under each form
  now sit in their own panel, folded under a heading you tap to open —
  exactly like the attached pronouns beside them. The heading still says
  what is chosen, so there is no need to open it just to check.

## 0.354 — 5 October 2026

**"Learn more" on a number question shows everything worth knowing about the number.**

- After any question about a number — a number card like "seven" or
  "forty", or a made-up number like 47 — "Learn more" now shows the
  number in English words ("forty-seven"), and for Arabic the number in
  Arabic figures (٤٧) unless the question already showed them.
- It shows how the number is pronounced whenever the teacher wrote a
  transliteration for each word in it. A built-up number like 47 is put
  together from the words it is made of, so writing a transliteration for
  "seven", "forty" and "and" once covers every number that uses them.
  Times are covered the same way.
- It plays the recording when the teacher recorded that number, either as
  a word of its own or as a whole number. Before, a made-up number could
  show a player with nothing to play.
- A listening question about numbers now asks a number that was actually
  recorded, where there is one the learner can be asked.
- Anything the question already showed is left out, as before.

## 0.353 — 5 October 2026

**The recording screen says which word it is recording.**

- The bar across the top of the recording screen now reads "Recording
  for" and the word itself — "Recording for شمس" — instead of a general
  "Recordings". The same holds wherever a recording is made: a card's
  answers, a line of a scene, a box in a verb or pronoun table, the
  pronouns list and the number system. Where the word has not been
  written yet, it names the place instead, as before.

## 0.352 — 5 October 2026

**Drop recordings onto a card instead of uploading them one by one.**

- When adding recordings to a card or to a word in a number system, each
  speed now has its own box to drop files on: one for regular speed and
  one for slow. Drag in as many audio files as you like at once and they
  are all added, in the order they were dropped, under the speed whose
  box they landed in.
- On a phone, or anywhere without dragging, press the box to choose files
  instead — you can pick several at once there too.
- Anything dropped that is not audio is left out, and the screen says how
  many files were skipped.

## 0.351 — 5 October 2026

**A word goes inside a sentence or a number only once you've cleared it.**

- A "building block" is any card used inside another card: a word that
  fills a blank in a sentence or a conversation, the words a number or a
  time is made of, and the noun a number counts.
- A building block now has to be cleared (every level of it done) before
  it appears inside anything. Before, a word answered once, even wrongly,
  could appear in a sentence, and a number like 47 could be asked once
  *forty* and *seven* were only recognised.
- It must be cleared in the form that is shown: the feminine of an
  adjective, the right person of a verb, the form a number word takes
  inside a bigger number, the plural after three.
- Where one combination isn't ready yet, a sentence uses the next one
  that is, rather than waiting.
- Names, and anything else never asked on its own, are still introduced
  by the sentence itself.
- Fixed: a form ticked "inside sentence cards" but not "on its own", on a
  card that is otherwise practised, never appeared in any sentence. It
  now does.
- Sentences and number practice that are waiting for their words don't
  take up places for new words.
- Sentences and numbers built on new words now come a little later: about
  a day for someone who practises several times a day, a few days for
  once a day. A deck's earliest possible date allows for this on
  sentences.
- If you were already being asked sentences or numbers whose words aren't
  cleared yet, they pause until the words catch up. Nothing is lost.

## 0.350 — 5 October 2026

**Progress on numbers counts every number, not just the ones reached so
far.**

- Fixed: a percentage on a deck of numbers counted only the parts a
  learner had reached. Someone who knew the words for 0 to 9 saw 90% on a
  deck of all the numbers, when they had learnt 10 of its 49 cards. The
  figure then dropped to 50% once they finished 0 to 9 and 10 to 19
  opened, so learning more made the number go down.
- Numbers still waiting for their part now count as not learnt yet, so
  that learner sees 20%, and the percentage only goes up as they learn.
  This applies everywhere a percentage is shown: the ring on the home
  screen, the saved-session tiles, the prep tile and the decks on the
  Progress tab.
- If a part slips back, the numbers above it wait again but keep what
  they had learnt, so the percentage dips by the part that slipped and no
  more.

## 0.349 — 4 October 2026

**Backups keep your numbers, and a deck says when its number parts are
empty.**

- Fixed: a backup left out every teacher's numbers and clock, even with
  everything ticked, and restoring "Cards" didn't put them back. They are
  now part of "Cards", both when a backup is made and when one is
  restored. A backup made before this version has no numbers in it, so
  make a new backup to keep them.
- A deck that holds number parts now says when students get nothing from
  them: "5 number parts · none ready yet", or "3 not ready yet" when only
  some are. A part is ready once every word it needs is written on the
  Numbers screen. Until then students get nothing from it, not even the
  words already written, and a missing word in one part also holds back
  the parts after it.

## 0.348 — 4 October 2026

**Numbers saved before Save started publishing now reach students.**

- Fixed: a course whose deck holds only numbers could leave its students
  with "Nothing to practice yet". This happened when the teacher's numbers
  were last saved before 0.325, when students only got numbers after the
  Publish button was pressed. If they were never published, students
  got nothing. The Publish button is gone, so nothing on the teacher's
  screen showed this and there was no way to send them.
- Students now always get the numbers as the teacher last saved them,
  whenever that was. Numbers that were published and then changed and
  saved before 0.325 now reach students as changed too.

## 0.347 — 4 October 2026

**A course's page shows the decks its students actually get.**

- Fixed: a course could show one deck on the teacher's page while its
  students were given seven. This happened when changes to the same
  course landed together, for example several decks being added or taken
  out at once, or someone joining the course while a deck was taken out.
  One change could quietly undo another, so the course and its decks
  stopped agreeing. Every change now applies on top of what is already
  saved, so nothing undoes anything else.
- Everywhere that lists a course's decks now reads the list the students
  are sent: the course page, Manage decks, a deck's settings, the Decks
  tab and the administrator's deck list. A course that had already got
  mixed up now shows every deck its students have, and Manage decks can
  take out the ones that shouldn't be there. Removing a deck now works
  for the students too.
- A co-teacher can now work on every deck their course gives students,
  including one that had lost track of the course.

## 0.346 — 4 October 2026

**A session of 20 is 20 screens again.**

- A session's length is counted the way its counter reads: a matching
  grid is one screen, however many words are in it. A session of 20 with
  a grid in it shows "1 / 20", not "1 / 16".
- It still fills to the length chosen. Where grids take several words
  onto one screen, more is added until there are 20 screens, so a session
  with grids in it asks a few more words than one without.
- The automatic check on session lengths now counts screens, and still
  fails on any short session that isn't agreed.

## 0.345 — 4 October 2026

**A number is learnt only once you know it in Arabic figures.**

- The last question on every number now shows the number in Arabic
  figures alone: ٣ to write the word for three, ٤٧ to write forty-seven
  out, ٠٧:١٥ to say the time. A number only counts as learnt once you
  have got that question right on later visits, as with every card.
- Earlier questions that show a number in figures now show both, ٤٧ · 47,
  so the Arabic figures are learnt on the way up.
- Numbers you had already learnt need proving again on the Arabic
  figures. Until you have, their last step shows as not started, and
  getting back to learnt takes a few days. Nothing else you had earned on
  them is lost.
- Times written out by hand, like noon, are asked from the Arabic clock
  figures too.
- Hebrew and Huế Vietnamese write numbers with the same figures as
  English, so nothing changes there.

## 0.344 — 4 October 2026

**Every practice session is the length you chose.**

- Everyday sessions and custom Regular sessions were often a few
  questions short, such as 8 of 10 or 17 of 20, even with plenty to
  practise. They now fill to the length chosen.
- A beginner with only their 10 new words is no longer handed half a
  session. Each word is asked more ways, and then a second time later in
  the session, up to four times per word. Answering right twice in a row
  is what opens a word's next level, so the repeats move it along.
- Get started, Not seen lately, Fix mistakes and Weak skills fill to their
  length the same way, from the words that belong in them. Fix mistakes
  and Weak skills still only ask what is going wrong.
- A session's length counted a matching grid as the five words in it, so
  a session of 20 with a grid showed fewer than 20 on its counter. (Changed
  in 0.346: a grid now counts as one.)
- A session is still shorter than chosen when there aren't enough words
  for it, every word asked four times: a deck of 3 words gives 12
  questions. That is the one agreed exception, and a new automatic check
  now runs every kind of session to make sure nothing else comes out
  short.

## 0.343 — 4 October 2026

**A number is typed on the number pad, and marked as a number.**

- When the answer is a number in figures, tapping the answer box brings
  up the phone's number pad instead of the full keyboard. That is the
  "write the number in figures" questions, and "what does this mean?" on
  a word whose meaning is a number — the word for 5, 40 or 1,000, or a
  number a teacher wrote out by hand.
- A word that can also be answered in letters ("five / 5") keeps the
  full keyboard, and so do times like 7:15, since a number pad has no
  colon.
- Those "what does this mean?" questions were marking a number as if it
  were an English word. Typing 1 was right for the word for 1,000, one
  figure out on a long number counted as a typo and was marked right
  (3000 for 2,000), and 7 for 8 was "very close". Now a number there is
  right or wrong, as it already was when writing a number in figures —
  with commas, spaces and Arabic digits still not held against you.

## 0.342 — 4 October 2026

**Your saved sessions are on the home screen, and can be changed.**

- Under the Saved sessions button, each session you kept is now a small
  tile, two or three to a row. Tap one to start it.
- Each tile shows how much of its cards you have learnt, as a percentage
  with a bar under it, counted the same way as the ring at the top.
- In Saved sessions, each one has an Edit button. It opens the Build
  screen with everything already filled in — the mode, the cards, the
  length and the name — and the last step saves your changes in place of
  starting.
- Changing a session keeps any of its cards you can't see right now,
  such as cards in another language while the switch is on one.

## 0.341 — 4 October 2026

**A session of numbers is full again for a beginner.**

- Since 0.340, a beginner's session of numbers could be just 2 or 4
  questions on one or two words, in a custom session or an everyday one.
  The words still waiting for their part (the teens, the tens, the
  hundreds and up) were taking up the places for new words, then had
  nothing to ask.
- They no longer take a place, so a session is the length you chose,
  made of the words you can be asked now (0 to 9 at the start).

## 0.340 — 4 October 2026

**The words of the numbers come in bottom up, like the numbers.**

- A beginner is no longer handed words from every part of the numbers at
  once. The words for 10 to 19 wait until 0 to 9 is cleared, the tens
  and "and" until 10 to 19 is, and the hundreds, thousands and millions
  after that, in the same order the numbers themselves already opened.
  Before, words like 900, two thousand and a million turned up in a
  first session, in custom sessions and everyday ones alike.
- Numbers you wrote out by hand, like 300, wait with their part too.
- The clock's words are unchanged and come in from the start.
- If a deck has a part without the parts below it, that part's words come
  straight away, as the part itself does.
- Nothing is lost: words a student had already started pause until their
  part opens, and pick up where they were.

## 0.339 — 4 October 2026

**Counting things is part of each stretch of numbers, and each number has its own panel.**

- The three "Counting things" parts are gone. Each part of the numbers —
  0 to 9, 10 to 19, 20 to 99, 100 to 999, 1,000 and over — now also asks
  "How would you say this? · 3 books" with its own numbers, in Palestinian
  Arabic and Hebrew. Counting now goes past 20.
- Students get counting questions in a part once they can read and choose
  its numbers, next to writing the number out. Counting never holds back
  the next part: 10 to 19 opens once 0 to 9 is cleared on its numbers,
  whether or not its counting is.
- A part's other questions never wait for noun cards. Its counting
  questions start once one of your noun cards can be counted across the
  whole part. In Palestinian Arabic, 0 to 9 needs a noun card with its
  singular, plural and pair form written; 10 to 19 its singular and
  plural; from 20 up, only its singular.
- Students keep what they learnt on counting: progress on "3 to 10" (or
  "1 and 2") moves to 0 to 9, and on "11 to 20" to 10 to 19.
- A deck that held a counting part now holds the part of the numbers it
  went into — 0 to 9, or 10 to 19 — which brings that part's plain number
  questions too.
- Sentences: each part also fills `{{count-0-9}}`, `{{count-10-19}}` and so
  on, and `{{count}}` can now be any number of things. Sentences written
  with `{{count-1-2}}`, `{{count-3-10}}` or `{{count-11-20}}` are still
  filled.
- On a part's screen, each number is now a panel of its own, laid out like
  the panels on the card editor, with the number across the top and its
  boxes under it. At the foot of each is how that number counts a thing,
  like "تلات كتب · 3 books" — read only, made from the boxes above and your
  noun cards.
- A part's screen has a "Counting things" section listing which noun cards
  it counts and what the others are missing. On the main number screen,
  each part says where its counting stands.

## 0.338 — 4 October 2026

**Numbers are learnt from the bottom up.**

- Each stretch of numbers now waits for the one before it: 10 to 19 is
  not asked until 0 to 9 is cleared, 20 to 99 not until 10 to 19 is,
  and so on up to the thousands. Bigger numbers are built out of the
  smaller ones, so they now arrive once those are in hand rather than
  all on the first day.
- If a stretch you had cleared slips back, the ones above it pause until
  it is recovered. Nothing earned on them is lost; it is waiting when
  they open again.
- A stretch only waits on one you actually have. If your course teaches
  10 to 19 without 0 to 9, it is asked straight away. Counting things
  and telling the time are unchanged.

## 0.337 — 4 October 2026

**Numbers are found under your teacher's decks, and nowhere else.**

- Students no longer see a deck called "Palestinian Arabic numbers" (or
  the same for any other language). It was a leftover from when numbers
  went to every student outside any deck. Since 0.305 numbers come only
  through a deck your teacher puts them in, so that extra entry only
  listed the same cards a second time, and lumped every part together
  whatever week the teacher had put it in.
- The number and time cards are where they already were, under the decks
  your teacher put them in, and keep every bit of progress you had on
  them.
- If you had chosen that entry to practise or to prep for, choose your
  teacher's deck instead. A prep that named only that entry will say it
  has nothing left in it.

## 0.336 — 4 October 2026

**A deck with numbers in it no longer says "0 cards".**

- In Teaching, a deck's size now counts its number parts as well as its
  cards: "5 cards · 2 number parts", or just "2 number parts" for a deck
  that holds only numbers. Before, number parts were left out, so a deck
  you had just filled with numbers still said "0 cards".
- The same count shows wherever a deck is listed: the deck list, an open
  deck, the deck choices when adding cards or filtering them, and Admin.
- Nothing changes for students: their decks already counted numbers.

## 0.335 — 4 October 2026

**Saving in the number system sticks.**

- After pressing Save on a part of the numbers, leaving it no longer asks
  whether to save your changes. It did whenever a word had a space after
  it, or a box had been filled in and emptied again, and for anyone whose
  *Telling the time* had never been saved it did after every save.
- The main number system screen no longer says "Some changes are not
  saved yet. Open the part you changed and press Save."
- If a save does not go through — no connection, say — you stay on the
  screen you were on, with its Save button, and it says why. Before, you
  were taken back to the main screen with the changes still unsaved.
- A number written out from *Check a number* now takes you to *Correct
  how a number is said*, where it can be saved, instead of back to the
  main screen, which has no Save.

## 0.334 — 4 October 2026

**300 to 900 have word boxes of their own.**

- On the *Numbers 100 to 999* screen for Palestinian Arabic, 300, 400 and
  so on up to 900 now each have a box under *Words*, beside 100 and 200,
  with room for how it sounds and a recording. Before, the only place to
  give them was by tapping each one under *How the app says them*.
- Anything you had already written for them there is moved into their
  boxes the next time you open the screen, with its recording. Students
  keep the progress they had on those words.
- The "hundred" box is now only for a dialect that says three hundred as
  two words. If yours says each as one word, fill in the boxes above it
  and leave it empty.

## 0.333 — 4 October 2026

**The app is quick again.**

- Moving on to the next question, starting a session, opening the app
  and opening Progress are about three times quicker. They had slowed
  down since 0.262, when a verb in a sentence began agreeing with the
  word beside it, and they slowed down more the more verbs and sentences
  a collection held. They are now as quick as they were before that, or
  a little quicker.
- The lists of the sentences a card makes, in the card editor and in
  Review sentences, are quicker too.
- Nothing about what is asked, how an answer is marked or how progress is
  saved has changed.
## 0.332 — 4 October 2026

**No more "Not asked yet" on the number system's parts.**

- A part of a number system that is not ready no longer opens with a
  "Not asked yet — waiting on …" line, or the button under it to another
  part. It confused more than it helped. A ready part still says so.

## 0.331 — 4 October 2026

**Every round hundred can be written out, and a part is not ready without them.**

- On the *Numbers 100 to 999* screen, *How the app says them* now lists
  100, 200, 300 and so on up to 900. Before, it showed numbers spread
  across the range and skipped 300 to 800, so there was nothing to tap to
  write them out. In Palestinian Arabic each is one word with no box of
  its own, so this list is where you give them. *Numbers over a thousand*
  likewise lists every thousand from 1,000 to 10,000.
- A part only shows as ready once the app can say all of those. Until
  now, *Numbers 100 to 999* could show ready with 300 to 800 still blank.
- The notes beside the "hundred" and "thousands" boxes now say where to
  write those numbers out.

## 0.330 — 4 October 2026

**Numbers are learnt word by word, and a numbers deck asks only numbers.**

- A number made of several words, like 47, is asked only once you
  recognise each word in it (*forty* and *seven*). Recognising a word
  means getting its meaning right twice in a row. Until then a numbers
  session asks the words on their own. Each combination opens on its own:
  47 can come up as soon as *forty* and *seven* are known, even if
  *ninety* is still new. Times work the same way.
- Among the numbers that can be asked, practice still leans towards ones
  containing a word you have not fully learnt yet.
- If you were already practising combinations whose words you have not
  learnt yet, those combinations pause until you catch up on the words.
  Nothing you earned on them is lost.
- A session of numbers alone, whether a numbers deck or one you put
  together yourself, now keeps to numbers. The wrong answers to choose
  from and the words in a matching grid are other number words, so you
  tell *forty* from *fourteen* rather than from *house*. No sentence from
  another deck is shown. Decks that mix numbers with other words are
  unchanged.
- The count of cards ready on the home screen no longer includes number
  practice that is waiting on its words.

## 0.329 — 4 October 2026

**The words that join a number have a screen of their own.**

- On a language's number system, the small words that go between the
  pieces of a number — "and" in Palestinian Arabic and in Hebrew — are now
  under their own **Connecting words** button beside the parts, instead
  of sitting among the tens on Numbers 20 to 99.
- The screen shows a few numbers that use the word, so you can see what it
  does as soon as it is typed, and tap one to correct it.
- A part that cannot be asked until the word is written says so and
  offers the way to it.
- Vietnamese has no such word, so it has no such screen.

## 0.328 — 4 October 2026

**Custom practice on numbers and times shows the number again.**

- A practice session built by hand — every mode except Regular — and the
  session of what is going wrong could ask "Read the number, then write
  it in figures" with nothing to read underneath: the number was never
  picked. Every number and time question in those sessions now has one,
  just as in an everyday session, and a question that cannot be given one
  is left out rather than shown empty.

## 0.327 — 4 October 2026

**A custom practice on a deck you haven't started now starts.**

- When you build a custom practice on particular decks in the everyday
  style, the limit on new words now looks only at the cards in those
  decks. Before, a deck where everything was new could come up empty with
  "Nothing new to bring in yet" because you were already learning new
  words from other decks.
- New cards from those decks still come in a few at a time.
- The session from the home screen is unchanged: it still counts new
  words across all your decks.

## 0.326 — 4 October 2026

**Every word in a number or a time now counts towards a student's
progress.**

- Answering a time question now counts as practice for the clock's own
  words: "hour", "past" and "to", "quarter past", "half past" and the rest,
  and the parts of the day like "in the evening". Before, only the numbers
  inside a time were counted, so these words never moved however often a
  student read them.
- Where a number takes a different form, such as the feminine "one" in
  "one o'clock" or the word used before a noun, the practice now goes to
  that form. Before, it always went to the plain counting form.
- Counting things now counts as practice for the noun as well, on the form
  the number used: "three books" counts towards the plural of "book".
- A time you have written out by hand, like noon, is now something
  students learn and are tracked on, as a number written out by hand
  already was.

## 0.325 — 4 October 2026

**Smaller number parts, one Save, and nothing to save on the main number
screen.**

- Numbers now come in five parts: 0 to 9, 10 to 19, 20 to 99, 100 to 999,
  and 1,000 and over. Students keep their progress: what they had on 0 to
  10 carries into 0 to 9, and what they had on 11 to 99 carries into both
  10 to 19 and 20 to 99. A deck that held one of the old parts now holds
  the parts it was split into, and sentences with a {{0-10}} or {{11-99}}
  blank still work.
- The Publish button is gone. Saving now sends your numbers to students
  straight away.
- The list called "What a student will be asked" is now its own screen,
  "Correct how a number is said". It shows the numbers you have written out
  yourself, then a spread of numbers as the app says them. Tap one that is
  wrong to write it the way it should be said.
- Telling the time has moved from a tab to its own screen.
- The main number screen now only lists the parts, the time and
  corrections, so it has no Save button. Each of those screens has Save in
  the top right. If you leave one without saving, the app asks whether to
  save your changes.

## 0.324 — 4 October 2026

**Progress on numbers, word by word.**

- Progress has a new Numbers section. Each stretch of numbers a student is
  studying (0 to 10, 11 to 99 and so on) shows how many of the words it is
  built from they have learnt. Tapping a stretch shows every word in it
  (each unit, teen, ten and hundred, and the word for "and") marked
  Learnt, Learning or Not started. Tapping a word opens that word's card.
- A stretch now counts as learnt only once every one of its words is
  learnt. Until then it stays at Cleared and says how many words it is
  waiting on.
- The numbers a student is asked now lean towards the words they have not
  learnt yet. Someone who has never been asked a number in the seventies
  will get one, instead of waiting for it to come up by chance. Once every
  word in a stretch is learnt, numbers are picked at random again.

## 0.323 — 4 October 2026

**Save is in the top corner on the number screens.**

- On the number system screen, and on the screen for each stretch of
  numbers, Save now sits in the top right of the bar, where it is on a
  card, instead of at the bottom of a long page. It
  shows "Saving…" while it works and is greyed out when there is nothing
  new to save.
- On the screen where one number is written out by hand, "Keep it" (or
  "Put it back") has moved to the same corner.

## 0.322 — 3 October 2026

**Noun properties are toggles, and more of a card folds away.**

- On a noun card, "Person, animal or thing" and "Gender" are now the same
  toggle used for the theme in App preferences, instead of rows of round
  buttons. Gender still starts with "Not set", so it can be left blank.
- "How this form can be practiced" under each form now starts folded,
  like "Its attached pronouns". Its heading says what is on — "on its
  own · in sentences", or "not practised" — and tapping it opens the
  ticks.
- The "Plural after 3 to 10" box on Arabic noun cards is folded the same
  way, since almost every noun leaves it empty. Its heading shows the word
  written in it, or "none yet".
- Every folded heading in the app now shows its summary ("none yet",
  "3 of 8 written", "12 examples") on a line under its name, with a larger
  arrow beside them.
- "Add custom tags" on a card now looks exactly like "Add this card to a
  deck": the same dotted outline, size and lettering.

## 0.321 — 3 October 2026

**Palestinian numbers from three to nineteen have one word before a noun,
and nouns like "days" have a box for the plural they take after a number.**

- In Palestinian Arabic, three to nineteen say the same word before a
  masculine and a feminine noun: five boys and five girls both start with
  خمس. The number screen used to ask for two words, one for each gender,
  and picked between them. It now asks for one, labelled "before a noun".
  One and two still have a masculine and a feminine box, because they do
  change.
- If you wrote two different words for a number before, the number screen
  tells you, shows both, and lets you tap the one you say. Until you do,
  your students are asked exactly what they were asked before. If you
  wrote the same word twice, or only filled one box, nothing changes and
  you are not asked.
- Arabic noun cards have a new box under the plural: "Plural after 3 to
  10". It is for the few nouns whose plural changes after three to ten,
  like days (تيام rather than أيام) or months. Leave it empty for every
  other noun. When it is filled, counting from three to ten uses it, so
  five days comes out as خمس تيام. Eleven and up are unaffected.
- What you write in that box is not asked on its own or used in sentences,
  only in counting. You can switch that on with its ticks if you want.
- The "Counting things: 3 to 10" screen mentions the new box, and the
  hint on the thousands box now says to write it the way it is said after
  three to ten.
- A counting question still expects the first spelling written in a box.
  A second spelling you add is not yet accepted in counting questions.

## 0.320 — 3 October 2026

**Noun cards come with a box for each form, and people and animals have a
masculine and a feminine side.**

- A noun card now asks whether the word is a person, an animal or a
  thing. Hebrew nouns are asked this too; before, only Arabic ones were.
- A thing (book, hour) has a box for the word, one for its plural and one
  for its pair form. Its gender is chosen once, for the whole word.
- A person or an animal (teacher, cat) has the same three boxes twice:
  once masculine and once feminine. Either side alone is enough to save
  the card, so a word you only know in the feminine can be written on
  its own.
- The boxes are already marked, so there is no need to mark each form
  as plural or pair by hand any more. An empty box is never asked.
- "Add a form" is gone from noun cards. A second spelling of the same
  form goes in that form's box as another accepted answer.
- Cards you already have open with their forms in the right boxes. A
  form that fits no empty box is still shown underneath, and nothing is
  lost.
- In sentences, animals agree the way things do.
- A thing's gender can be left unset when you don't know it. Sentences
  and counting questions that would need it then leave the word out
  until it is set. Before, an adjective next to such a word was always
  given its masculine form, which was wrong for feminine words. The same
  now applies to a person's name with no gender set.
- Counting uses the plural and pair form from the same side as the word
  it counts, so a card holding both masculine and feminine plurals is
  counted correctly.

## 0.319 — 3 October 2026

**On a noun card, each form's attached pronouns now sit inside that form's
panel and fold away.**

- The table of pronouns on the end of a word (my book, your book …) used
  to stand as a separate panel under each form. It is now inside the
  form's own panel, under its fields and its practice ticks, so it reads as
  part of that form.
- The table starts folded. Its heading says how many of its boxes are
  written, for example "3 of 8 written", or "none yet". Tap the heading to
  open it and again to fold it.

## 0.318 — 3 October 2026

**"Sign off" is now "Publish".**

- On the number screen, the button that sends your numbers to students is
  called Publish. Save keeps your changes for you; Publish is what
  students get. Once published, the button reads "Published".
- When students don't have your latest numbers yet, a line under the
  button says so: "Unpublished changes", or "Not published yet" for
  numbers that have never been published. If you have changes that aren't
  saved yet, the line tells you to save them first.

## 0.317 — 3 October 2026

**A part's screen looks and works like a card's, and every part has
ready-made blank tags.**

- On each part of the number screen, Decks is now the first section, and
  it works exactly as it does on a card: the decks holding the part are
  pills, and "Add this part to a deck" opens the same list of decks. It
  still saves straight away and stays in step with the deck's own screen.
- The sections on a part's screen are headed the way a card's are.
- Each part now has fixed tags for blanks in sentence cards, shown under
  "Filling blanks" the way a card's default tags are: {{0-10}},
  {{11-99}}, {{100-999}} and {{1000-plus}}, plus {{number}} for a number
  from any of them. The counting parts have {{count-1-2}}, {{count-3-10}}
  and {{count-11-20}}, plus {{count}} for any of them; these fill the blank
  with a number and a noun together, in the right form and order. The tags
  can't be changed, and nothing needs setting up: write one into a sentence
  card and it works. The names you could type in yourself in 0.316 are
  gone.

## 0.316 — 3 October 2026

**The number screen is organised by part, counting uses your noun cards,
and numbers can fill blanks in sentences.**

- The number screen now opens on one button per part: Numbers 0 to 10,
  11 to 99, 100 to 999, over a thousand, and the three counting parts.
  Each button says whether that part is ready or what it is still waiting
  for. When the gap is a word from an earlier part, it names that part, for
  example "waiting on Numbers 0 to 10: 7".
- Tapping a part opens its own screen with only the words it is the first
  to need: one to ten under 0 to 10, the teens, the tens and "and" under
  11 to 99, and so on. The screen also shows what a student will be asked
  in that part and the numbers you wrote out by hand within it. In Huế
  Vietnamese, 11 to 99 has nothing new to write, and its screen says so.
- Each part's screen lists the decks in that language with a tick for the
  ones that hold the part. This is the same setting as the deck's own
  Numbers and pronouns screen: tick it in either place and the other shows
  it. It saves straight away.
- Each part can name blanks it fills. A sentence card with that blank, for
  example "I am {{age}}", is then asked with a number from that part
  written out. A counting part fills its blank with a number and a noun
  that agree, such as "I have 3 books", and an adjective after it agrees
  too. Students get this once you save and sign off the numbers. Numbers
  in sentences are met the way names are: first in the easiest questions,
  then further up as the sentence is learnt.
- "Try a number" is now "Check a number". It sits on the main number
  screen, just above "What a student will be asked", which stays at the
  bottom.
- The "Things to count" list is gone. Counting now uses your noun cards:
  any noun with its singular, plural and gender, plus its pair form in
  Arabic for the number two. A student is only asked to count nouns from
  their own courses. Each counting part lists the nouns it will count, and
  says what the others are missing, such as "no plural" or "no pair form".
  Nouns that were only on the old list are no longer counted.

## 0.315 — 3 October 2026

**Number cards show the number in the language's own figures.**

- A card for a number out of a teacher's number system now also shows
  that number the way the language writes it in figures. In Palestinian
  Arabic the card for three shows ٣, forty shows ٤٠, and a thousand
  shows ١٬٠٠٠. It is listed as "In figures" when you open the card, for
  teachers and students alike.
- The number system screen shows the same figure under each number a
  teacher fills in.
- Which figures a language uses is part of that language's settings, so
  a language added later can have its own. Huế Vietnamese and Hebrew
  write numbers with the same figures as English, so their cards are
  unchanged.

## 0.314 — 2 October 2026

**A missing "s" is not a typo, and punctuation never costs you an answer.**

- Answering in English, leaving off or adding an "s" (or "es", or "ies")
  at the end of a word is no longer forgiven as a typo. "Photo" for
  "photos" is the singular for the plural, and "live" for "she lives" is
  the wrong person, so both are now a near miss: the card comes back
  later in the session, and the answer screen says the ending changes the
  meaning. Every other one-letter slip is still counted as right.
- Punctuation is ignored when marking, in every language: commas, full
  stops, question marks, quotes and dashes. That already held for the
  plain ones; it now also holds for the curly quotes and apostrophes
  phones type on their own, so "it’s", “yes” and "don’t" are marked
  exactly as if they had been typed plainly.

## 0.313 — 2 October 2026

**A timed session can be paused.**

- A session with a time limit has a small pause button at the end of the
  bar at the top. Pressing it stops the clock and hides the question, so
  stepping away does not cost you minutes, and the pause is not extra
  time to think about the answer.
- Press play, or "Carry on", to pick up with the same time left. Anything
  you had typed is still there.
- A session with a number of questions has no pause button, because it
  already waits for as long as you take.

## 0.312 — 2 October 2026

**Bigger numbers when choosing a session's length.**

- On the last step of building a session, the number of questions and
  the number of minutes are shown larger, on taller buttons. The time
  choices are now headed "Minutes" and show just the number, so all five
  still fit on one row of a phone.

## 0.311 — 2 October 2026

**A session you build in Regular now picks cards the way the home screen does, and there is a new mode for cards you have not seen lately.**

- Regular, on Build a session, now works like the everyday session and
  Prep mode, just limited to the cards you picked. Cards that are due come
  first, words you are partway through learning come before the rest, and
  new words come in only as fast as you clear the ones you have. Until now
  it shuffled every card you picked, so the same decks gave a much wider
  and less focused spread than the home screen did. With a time limit,
  it plans about six questions a minute.
- New mode on Build a session: **Not seen lately**. It asks about the
  cards you picked that you have not practised in the last three days,
  so new cards and older ones you have left alone come up together. Cards
  that are already Cleared or Learnt are left out, so everything it asks
  about can still move up a level. If you have practised all the cards you
  picked in the last three days, it says so instead of starting.
- Fix mistakes, Get started and Ultimate are unchanged.

## 0.310 — 2 October 2026

**Longer custom sessions.**

- A session you build yourself can now run for 2, 5, 10, 15 or 30
  minutes. The 3-minute choice is gone; sessions already saved with 3
  minutes still run for 3.

## 0.309 — 2 October 2026

**Each language's grammar comes from that language, and exercises say it in words.**

- Hebrew verbs now have a feminine for every person: "I", "we", plural
  "you" and "they" each have a box for women beside the one for men, as
  Arabic's "I" already does. Women learning Hebrew are no longer taught
  the masculine form about themselves. Boxes already filled stay where
  they were, under the masculine.
- "I am tired" sentences no longer put "(m)" or "(f)" in the middle of
  the sentence. The English reads "I am tired today", and the word
  "masculine", "feminine" or "plural" is shown beside it. Teachers see
  the same word when reviewing sentences. Typing the note is still
  accepted.
- In Vietnamese, phrases and sentences can say who a form is said to:
  someone younger (em), a peer (anh / chị) or an elder (bác). A question
  then says which one it wants. Nouns and other words are not asked.
- Arabic and Hebrew teachers are no longer offered a "neutral" gender,
  which neither language has. Cards that already carry one keep it.
- The first screen shows the app's name, Taleb33, instead of an Arabic
  word, whatever language you are learning.
- Behind the scenes: the check that keeps one language's words out of the
  rest of the app now covers every part of it, including Vietnamese.

## 0.308 — 2 October 2026

**"I am tired" works with any adjective blank, not only "any adjective".**

- When a blank in a sentence uses one of your own tags, or one card's ID,
  and there are adjectives behind it, you now get the same choice as with
  "Adjective": "Tired" or "I am tired".
- With "I am tired", only the adjectives under that tag are used. Other
  words with the same tag (a noun, say) are left out of that blank, and
  the count beside it says how many adjectives there are.
- Pronouns work the same way: a tag or an ID with pronouns behind it now
  offers "I", "I am" and "am I", just as "Pronoun" does.
- Sentences you have already written are unchanged.

## 0.307 — 2 October 2026

**A question no longer names the person when that gives the answer away.**

- Where a card has two forms written the same way that also mean the same
  thing — "I understand" filed once for a man and once for a woman — the
  question used to say "I" above the word, which told the learner part of
  the English and nothing about which form was wanted. It now says nothing
  there. The answer screen still names the form as before.
- Where two forms are written the same but mean different things — "you
  understand" and "she understands" — the question still says which one
  it wants.

## 0.306 — 2 October 2026

**The prep tile counts only practice on your prep decks.**

- "Today's sessions" on the prep tile now counts the exercises you answer
  on cards in your prep decks, in any kind of session — the prep button,
  Start session, Weak skills or a session you build yourself — shown as
  sessions of 18. Practice on other decks no longer fills it.
- "On track" is judged the same way: from your recent practice on the
  prep decks, not all your practice.
- The goal itself is unchanged: it was always worked out from what your
  prep cards still need.
- Counting starts with this release, so on the day it arrives "Today's
  sessions" starts again from zero, and "On track" reads only from then.

## 0.305 — 2 October 2026

**Numbers and pronouns go in decks, a part at a time.**

- An open deck in Teaching has a new line, "Numbers and pronouns", with
  an "Add numbers or pronouns" button. It lists the parts of the
  language's numbers (Numbers 0 to 10, 11 to 99, 100 to 999, over a
  thousand, the three parts of counting things, and the parts of telling
  the time) and its pronouns one by one. Tick the ones the deck teaches.
- A number part brings the words it is built from: "Numbers 11 to 99"
  brings the words for the tens and the units it needs. A part can be in
  several decks.
- Students now get numbers only through a deck. **Numbers in no deck no
  longer reach anybody**, so a teacher needs to add them to a deck for
  students to keep practising them. Nothing a student had learnt is lost:
  it comes back as soon as the part is in one of their decks.
- Number parts count like any other card in a deck: on the home screen's
  deck choice, on Progress, and in prep.
- "Counting things" is now three parts — 1 and 2, 3 to 10, and 11 to 20
  — because the counted word changes shape at those points. A teacher who
  has not written the plurals yet can already hand out "1 and 2". What a
  student had learnt on counting things carries into all three.
- A locked deck's numbers and pronouns can't be changed, like its cards.

## 0.304 — 2 October 2026

**If you practise a lot, you see the same few cards less often, and new cards come in as a mix.**

- Practising ten or more sessions a day, you can now be learning up to
  20 new cards at once instead of 10, so your sessions spread over more
  cards. The card you see most comes up about 10 times on a busy day
  instead of 13 or 14. New cards take a day or two to clear instead of
  under a day. At up to about five sessions a day, nothing changes.
- New cards no longer come in as whatever your decks hold most of. Each
  new card is taken from whichever kind you are learning least of right
  now: nouns, verbs, adjectives and other kinds of word, phrases,
  sentences, conversations. A deck of mostly nouns no longer opens with
  nothing but nouns. A kind you have only a few cards of comes in sooner
  than before.
- Cards you mark high priority still come first, whatever their kind.

## 0.303 — 2 October 2026

**The card search has a line of its own.**

- In Teaching → Cards, the search box now sits on its own line under the
  New card button, full width, instead of squeezed between New card and
  the Reports, Numbers and Pronouns buttons.
- Other lists, a deck's cards among them, are unchanged.

## 0.302 — 1 October 2026

**Adjectives and verbs agree with a Person card that leaves its number blank.**

- A Person card with only its gender answered — Layla, feminine — now
  counts as one person, so sentences read ليلى تعبانة and ليلى بتحكي.
  Before, the adjective came out masculine and the verb was left out.
- A Person card marked plural — a family, a group — now takes the plural
  adjective (تعبانين), as people do. Before, it took the masculine.
- A Person card with no gender is still not guessed at.

## 0.301 — 1 October 2026

**An adjective can say who is tired, with no pronoun.**

- When you add an adjective blank to a sentence, you now choose between
  "Tired" — the adjective itself, as before — and "I am tired".
- "I am tired" goes through every person, with the adjective in the form
  each one calls for: "{adjective-is} اليوم" is met as تعبان اليوم,
  تعبانة اليوم and تعبانين اليوم — *I am tired today*, *you are tired
  today*, *she is tired today*, *we are tired today* and the rest. Nothing
  needs adding to your adjective cards.
- Since تعبان could be *I*, *you* or *he*, turning it into English accepts
  any person it fits. Writing it in Arabic, the English shows one person
  at a time, with (m), (f) or (pl) where that decides the form.
- Typing English, "you are tired" now counts for "you are (m) tired": a
  note saying which person or number never has to be typed.

## 0.300 — 1 October 2026

**The card list can show the cards in no deck, and its filters clear in one press.**

- Teaching → Cards → Filter → Decks has a fourth choice, "In no deck":
  the cards no deck holds, so no student sees them. Nothing needs ticking.
  Inside a deck it is set aside, since every card there is in a deck.
- "Clear all filters" appears at the top of the Filter panel whenever
  anything is filtered, and beside "No cards match the filter" when a
  filter has hidden everything.

## 0.299 — 1 October 2026

**A blank in a sentence can be told which other blank to agree with.**

- Under each blank whose words change form — verbs, adjectives, "this" and
  "that" — the Blanks section now asks what it agrees with: the first other
  blank (as before, and still the default), any other blank in the
  sentence, or nothing, which goes through every form in turn.
- So a sentence with no pronoun works: link the adjective in
  "{adjective}، {verb} مي" to the verb, and it is met as عطشان، بدي مي,
  عطشانة، بدها مي, عطشانين، بدنا مي and so on. Before, it only ever came
  out in the verb's dictionary form.
- An adjective beside a pronoun now agrees with every pronoun, not only
  "she": إنتِ عطشانة, إحنا عطشانين, هم عطشانين.
- Sentences already written are met exactly as before until a blank in
  them is linked.

## 0.298 — 1 October 2026

**The prep tile's practice line is shorter.**

- It now says only what gets you ready — "About 14 sessions a day will
  get you ready" — without "you're doing about 9 sessions a day" after it.

## 0.297 — 1 October 2026

**The prep tile's two numbers agree.**

- "Today's sessions 13/14" sat above "About 13 sessions a day will get
  you ready". Both were right — one was this morning's goal, the other
  updated as you practised — but together they read as a contradiction.
  The line now uses the same morning figure as the goal, so both say 14,
  and it updates overnight.

## 0.296 — 1 October 2026

**The prep tile's two panels are a label and a number each.**

- The left panel is now headed "Today's sessions", with the count and
  its dots under it, and no word underneath.
- The "Needs more" badge under the days left is gone: the line under
  both panels already says how much practice it takes. "On track" and
  "Too soon" still show when they apply.
- The note at the top of Progress that says what you're prepping for
  is back to its own look — the home screen's styling had leaked onto it.

## 0.295 — 1 October 2026

**In Arabic, ة and ه are marked as two different letters.**

- Writing "عندة" for "عندُه" (*he has*) was marked right. The app forgave
  ه written for ة, and by accident forgave ة written for ه as well.
- Neither is forgiven now. Writing one for the other, either way round,
  is marked "nearly right — not quite spelt", like any other one-letter
  slip. So "شوبانه" for "شَوْبانة" is nearly right too, where it used to be
  right.
- The other allowances for beginners are unchanged: plain ا for أ إ آ,
  و for ؤ, ي for ى and ئ, and a missing ء are still accepted. The marking
  rules shown for Arabic say so.

## 0.294 — 1 October 2026

**The prep tile's Today panel says "Sessions" under the count.**

- "0/13" with "13 more to go" under it said the same thing twice. It now
  reads "0/13 Sessions", turning green once today's goal is met.

## 0.293 — 1 October 2026

**The prep tile shows your day at a glance instead of two long sentences.**

- Under the "Prep for …" button there are now two small panels. **Today**
  shows the sessions you've done against today's goal, with a dot for
  each session that fills as you go, and "2 more to go" or "on track for
  today" underneath.
- **Days left** shows the number big, with a coloured word under it:
  green "On track" when your pace gets you there, gold "Needs more" when
  it takes more practice, red "Too soon" when the date can't be made.
- Where it needs more, one short line underneath says how much — "About
  3 sessions a day will get you ready" — or the earliest you could be
  ready.

## 0.292 — 1 October 2026

**While you're prepping, the prep has the top of the home screen.**

- The prep gets a tile of its own at the top: how much of the prep's
  decks you've learnt, as a percentage and a count of cards, then the
  "Prep for …" button — now the main button — and today's sessions and
  days left underneath.
- The percentage and count over all your cards are hidden while you
  prep, so the one number on the screen is the one you're working to.
- Start session, Weak skills, Build a session and Saved sessions sit
  in their own tile underneath. When you stop prepping, the home
  screen goes back to how it was.

## 0.291 — 1 October 2026

**A question says "masculine" or "feminine" whenever both forms would answer it.**

- Asked to write "I am hot / I feel hot" in Arabic, nothing said whether
  the masculine or the feminine was wanted — the feminine is "I am hot"
  too, but because the two meanings weren't written identically the app
  thought the question was clear. Forms now count as answering the same
  question when they share any one meaning, so the label appears.
- Where a card has no label to show, writing either of two such forms
  is marked right.

## 0.290 — 1 October 2026

**Questions no longer give away which form is wanted; the answer says it instead.**

- When the question already shows the word — in Arabic, in letters, or
  as a recording — it no longer adds "feminine", "you · masculine" and
  the like underneath. The word on the screen already says it, so the
  label was handing over half the answer.
- The question still names the form where you couldn't know otherwise:
  writing "You have" in Arabic, for example, where three different words
  all mean "You have" in English.
- The answer now always says which form it was, whenever a card has more
  than one — whether you got it right or wrong.
- In sentences with a word dropped in, "Your name: plural" no longer
  appears under the Arabic sentence, where it gave away the English
  answer. It still appears when you're writing the sentence from English,
  and always with the answer.

## 0.289 — 1 October 2026

**A daily counter under Prep for ….**

- Under the **Prep for …** button, a new line counts today's sessions
  against what today needs to stay on track for your date — for example
  "Today: 2 of 3 sessions done · 1 more to stay on track", and "on track
  for today" once you've done enough.
- Today's goal holds steady through the day rather than shrinking as you
  practise. It counts all of today's practice, measured the same way as
  "you're doing about 2 sessions a day".
- If there isn't enough time left to learn everything, it just says how
  many sessions you've done today.

## 0.288 — 1 October 2026

**The home screen says how much practice your prep needs.**

- Under **Prep for …**, the line used to say you'd need more practice and
  send you to Prep mode to find out how much. It now says it — for example
  "12 days left · about 6 sessions a day will get you ready — you're doing
  about 2 sessions a day".
- If there isn't enough time left to learn everything, it says the earliest
  you could be ready instead. When your usual pace is enough, it still
  says you're on track.

## 0.287 — 1 October 2026

**Prep mode and deck dates now appear instantly.**

- The advice in **Prep mode** ("About 6 sessions a day will get you ready
  before …") and the two dates on a deck's screen used to take anywhere
  from several seconds to over a minute on a phone, while the screen said
  "Working it out…". They now appear straight away.
- They are now worked out with simple arithmetic: how many right answers
  your cards still need, how many sessions that takes, and the days
  available — with a minimum for the days a word needs between its
  reviews, and for new words arriving ten at a time.
- They are estimates, usually within about a fifth of what you'll
  actually need, and a little on the hopeful side. Allow some extra.

## 0.286 — 30 September 2026

**Prep mode: get a set of decks learnt by a date.**

- Under **Progress**, tap **Prep mode**. Say what you're preparing for
  (for example "Start of class"), pick the date, and tick the decks you
  need fully learnt by then.
- As you choose, it tells you how much practice that takes — for example
  "About 6 sessions a day will get you ready before Tue, 14 Oct" — or, if
  the date is too soon, the earliest you could be ready.
- The home screen then shows **Prep for Start of class**. It starts a
  session drawn only from those decks, which is the quickest way to learn
  them. Underneath, it says how many days are left and whether your usual
  pace gets you there.
- Open Prep mode again to change the name, the date or the decks, or to
  stop prepping. Once the day arrives, or every card is learnt, the home
  button goes away.
- Your prep follows you to your other devices, like your settings.

## 0.285 — 30 September 2026

**A deck's "Earliest possible" now says how much practice it takes.**

- It used to say "No amount of practice gets it learnt sooner" above the
  date, which read as though nothing could be done. It now says how many
  sessions a day would get the deck learnt by that date — for example
  "About 16 sessions a day would get it learnt by Mon, 5 Oct" — and that
  practising more than that won't bring it sooner.
- The dates no longer shift slightly each time you open a deck: the same
  cards at the same pace now always give the same answer.

## 0.284 — 30 September 2026

**A deck's "At your pace" always says your sessions per day.**

- It used to switch to sessions a week when you averaged fewer than one a
  day. It now always says how many sessions a day you average over the
  past week — for example "about 0.4 sessions a day".

## 0.283 — 30 September 2026

**Each deck now has its own screen, with when it could all be learnt.**

- Under **Progress**, tap a deck to open it. It shows how many of its
  cards are learnt, and every card in the deck grouped by where it stands,
  from not started to learnt. Tap a card to open it.
- It also gives two dates for when the whole deck could be learnt:
  - **At your pace** — how many sessions a day you have been doing on
    average over the past week, and when the deck would be learnt if you
    kept that up.
  - **Earliest possible** — the date no amount of practice could beat,
    because the rest is waiting for reviews on later days.
- Both assume you practise only that deck and get every answer right, so
  the real date will be a little later.
- The dates are worked out by running the app's own learning rules
  forward on your actual cards, so they stay right whenever those rules
  change. They take a moment to appear.

## 0.282 — 30 September 2026

**Sentences with a word dropped in now say which "you" they mean.**

- English uses "your" for one man, one woman and several people, where
  Arabic uses a different word for each. A sentence like "Your name is
  Shams" gave no way to tell which was meant. Now, when the word dropped
  into a sentence reads the same in English as another form of it, the
  question and the answer both say which one it is — for example "Your
  name: plural". This needs the teacher to have marked the forms as
  singular, plural, masculine or feminine; most sentences show nothing
  extra.
- Writing a different word in English is no longer marked "nearly right".
  "Their name is Shams" for "Your name is Shams" used to be called the
  right word, not quite spelt, because the rest of the sentence was right.
  It is now marked wrong. A misspelt word, like "tried" for "tired", is
  still nearly right, and one letter out is still counted as right.

## 0.281 — 30 September 2026

**If you practise several times a day, new words now arrive much faster.**

- Words you are still getting to know now come first in each session, for
  anyone who practises more than about two sessions' worth a day. Before,
  they were shuffled in with every review that was waiting, so a new word
  came up in only about a third of your sessions, took about six days to
  clear, and blocked a new one from coming in behind it. Now it usually
  clears in about a day.
- For the same learners, the limit on words not yet fully learnt is
  doubled, so the faster pace is not simply stopped by it.
- In our simulation of fifteen sessions a day, words met in the first two
  months went from about 110 to about 255, nearly all of them learnt, and
  the same card comes round less often.
- After about a month at that pace the larger limit fills up too, and new
  words slow down until your earliest words are fully settled.
- If you practise once or twice a day, nothing changes.

## 0.280 — 29 September 2026

**If you practise a lot, you can now hold more words at once.**

- The app used to let you work on at most 60 words that were not yet fully
  learnt, however much you practised. That suits one session a day. At ten
  or twenty sessions a day it meant the same 60 words came round two or
  three times a day, and once you reached 60, new words stopped for about
  two weeks.
- That limit now grows with how much you actually practise, averaged over
  the last week — about one word in hand for every word a day of yours
  reaches, up to 200. Practise less and it shrinks back on its own.
- For someone doing fifteen sessions a day, new words now keep arriving
  (the longest gap with nothing new went from about eleven days to two),
  and about a fifth more words are met in the first two months.
- If you practise once or twice a day, nothing changes: your limit stays
  at 60.

## 0.279 — 29 September 2026

**No more of the same card, or the same exercise, twice in a row.**

- A session is now put in order as a whole, so two questions in a row are
  never about the same card — including two different forms of one word, or
  a word you just matched in a grid. Before, a card with more questions than
  the rest often ended up with two of them back to back near the end.
- New rule: two questions in a row are never the same kind of exercise.
- Both rules also hold when a missed question comes back, and when questions
  are swapped out mid-session (for example after switching sound off).
- The only exception is when a session's material makes it impossible — say,
  a single card, or weak-skills practice on just one kind of exercise. Then
  the order bends as little as it can, keeping cards apart first. No question
  is ever dropped to keep a rule.

## 0.278 — 28 September 2026

**Approve or strike many sentences at once.**

- In **Review sentences**, each sentence now has a tick box, and above the
  list is **Select all** for every sentence on the tab you're looking at.
  With some ticked, **Approve** and **Strike** mark them all in one go —
  untick the few you want to read more carefully first.
- This replaces the button that could only approve the waiting ones.
  Nothing is sent until you tap **Save review**, as before.

## 0.277 — 28 September 2026

**Lock and unlock several decks at once.**

- Select decks in Teaching > Decks, or in Admin's list of decks, and the
  bulk actions now include **Lock** and **Unlock** beside **Delete**. The
  message says how many decks actually changed, since any already locked
  (or unlocked) are left as they are.

## 0.276 — 28 September 2026

**Only the Check button checks an answer.**

- Pressing Enter in an answer box — or Go / Return on a phone's keyboard —
  no longer checks the answer. It was too easy to hit by accident while
  typing and send a half-written answer to be marked. Tap **Check** when
  you're ready.

## 0.275 — 28 September 2026

**Exercises name a form's grammar one way, whatever the card.**

- The note under a question saying which form is wanted used to read
  "sg. f." on a noun, "feminine" on an adjective and "you (f)" on a verb.
  It is now always whole words: "feminine", "plural", "feminine plural",
  "you (feminine)".
- It names only what tells the form apart from the card's others. A
  plural beside a singular says "plural"; "singular" or "masculine" appear
  only where another form of the card is plural or feminine; a lone word
  says nothing.
- A verb's form names its tense too, where two forms read the same in
  English and differ only in tense: "past", or "past · you (feminine)"
  where it takes both.
- After an answer, "You wrote the sg. f. one." now reads "You wrote the
  feminine one."
- The card editor keeps its short forms ("sg. f."), where space is tight.
  Vietnamese cards are unchanged: they have no grammar to name.

## 0.274 — 28 September 2026

**Deck tiles say less twice.**

- A locked deck is marked by its padlock alone: deck tiles and the lists
  for choosing decks no longer spell out "Locked" beside it. The padlock
  still says "Locked" when you point at it or use a screen reader.
- The green or grey dot at the foot of each deck tile is gone. The line
  beside it already says whether students can see the deck.

## 0.273 — 28 September 2026

**A one-letter slip in English counts as right, and a verb's "you" says
who it is.** Both from learners' reports.

- Answering in English, one letter added, missing or wrong — "Tiref" for
  "Tired" — is now marked right. The answer screen says "One letter out —
  counted as right" and shows the spelling. Words shorter than four
  letters still need to be exact, since one letter there is often a
  different word, and two letters swapped ("tried" for "tired") still
  counts as a near miss.
- Asked for one of a verb's forms, where the card gives two forms the same
  English — "You understand" for both the masculine and the feminine — the
  question now says which one it wants, with a tag such as "you (f)".
  Because the question says so, writing the other form is now marked
  wrong, with the right one shown. Where a form's English already says who
  it is about, nothing changes.

## 0.272 — 28 September 2026

**Fewer of the same cards over and over, and new words sooner for anyone who puts the work in.**

- A card you were asked in the last half hour now waits its turn behind
  the rest of what you are learning, even when it is due for a quick
  retest. Three sittings in an hour are no longer the same nine words
  three times. It still comes up if there is nothing else to ask, and
  anything genuinely overdue still comes first.
- A new word now arrives as soon as you clear one: once a word is up
  every level, it stops holding a place among the ten you are still
  getting to know. It used to wait four days whatever you did. The
  four-day route still works too, so a word frees its place by whichever
  comes first, and nobody gets new words more slowly than before.

## 0.271 — 28 September 2026

**In matching, a tapped tile's circle fills straight away.**

- Tapping a word or a meaning now fills its empty circle in the same
  colour as the tile's highlight, so it is clear which tile is waiting for
  its match. Once the pair is made, the circle shows their number, as
  before. Tapping the tile again empties it.

## 0.270 — 28 September 2026

**Matching no longer shifts the words when you pair them.**

- In the matching exercise, every word and every meaning now shows an
  empty dashed circle where its number will go. Pairing two tiles fills
  the circle with the number, so nothing in the tile moves to make room.

## 0.269 — 27 September 2026

**Card tiles show one answer, not all of them.**

- In every list of cards, a card that accepts more than one answer —
  كتاب or سفر, "office" or "desk" — now shows only the first of each on
  its tile: one word in the language, its transliteration where shown,
  and one meaning. A list reads as a list of cards again, not of slashes.
- Every accepted answer is still on the card itself when you open it, and
  still accepted in practice.

## 0.268 — 27 September 2026

**A deck can be locked, so its cards stay exactly the ones it has.**

- In Teaching > Decks, open a deck's **Deck settings** and tick **Lock this
  deck**. Any teacher who can change the deck can lock or unlock it there.
- A locked deck shows a padlock and "Locked" on its tile. Inside it, **New
  card** and **Remove from this deck** are gone.
- In the card editor's deck list and on the screens for adding selected
  cards to decks or taking them out, a locked deck is shown greyed out
  with a padlock and can't be ticked.
- The cards in a locked deck can still be edited, and the deck can still be
  renamed and added to courses or taken out of them.
- Deleting a card that sits in a locked deck is still allowed. The
  confirmation warns that it will leave the locked deck too.
- A locked deck can't be deleted. Unlock it first.
- If a change can't be made because a deck is locked — for instance one
  saved while offline and sent later — the rest of the change is kept and
  a message says which deck stayed as it was.
- Deleting an account now also takes its older cards out of other
  teachers' decks, instead of leaving gaps where they were.

## 0.267 — 27 September 2026

**Selecting cards is tidier, and forgets what it was doing when you leave.**

- While you are selecting in a list — cards in Teaching > Cards, decks,
  people — each card's own edit and delete buttons are hidden, so a tap
  only ever ticks or unticks it.
- Selecting cards, going to another screen and coming back used to show
  those cards still ticked. The list now comes back with nothing selected,
  and pressing **Select** always starts from a clean slate.

## 0.266 — 27 September 2026

**Reviewing a card's sentences starts with the ones waiting.**

- In Teaching > Cards, **Review sentences** now opens on **Waiting**, which
  lists only the sentences you have not approved or struck yet. A card
  reviewed before no longer makes you read past everything you have
  already answered to find the new ones.
- Three more tabs go back over earlier answers: **Struck**, **Approved**
  and **All**. Each tab shows how many sentences it holds.
- A sentence you approve or strike stays where it is, showing its new
  mark, until you change tab. That way a mis-tap can be undone on the spot
  and the list does not jump under your finger.

## 0.265 — 27 September 2026

**Cards opened from a tile on Progress now show everything.**

- The line under each card saying when it comes back — "Second review in
  3d", "Next review in 12 days" — used to be cut short with "…" on a phone.
  It is now shown in full, over two lines where it needs them.
- A card's word and its meaning are no longer cut off after two lines
  either, so a long phrase can be read without opening it.
- Cards in the same row still line up: the row takes the height of its
  tallest card, and the dates and bars sit at the bottom of each one.

## 0.264 — 27 September 2026

**A wrong word is no longer highlighted as if it were a typo.**

- When a typed answer is wrong, the letters that went astray are
  highlighted only if the answer is recognisably the right word misspelt:
  more than half of its letters have to line up with the answer.
- Writing a different word that happens to share a letter or two with the
  answer — مدرسة for سيارة, which share only their last letter — used to
  highlight almost every letter as a slip. It now shows as plainly wrong,
  with the right answer underneath and nothing highlighted.
- Real misspellings are highlighted as before, including a letter left out,
  one too many, or two letters the wrong way round.

## 0.263 — 27 September 2026

**A new word subtype: Demonstrative.**

- *This* and *that* (هاد, هاي, هدول) change with the noun beside them the
  way an adjective does, so they can now be a subtype of their own. Choose
  **Demonstrative**, write the masculine as the word, and fill in the
  feminine and plural (and the dual, if you want one) underneath.
- A sentence with a `{{demonstrative}}` blank next to a noun takes the form
  that matches the noun: هاد بيت, هاي سيارة, هدول الولاد. Give each form
  the English it needs, such as *these* for the plural.
- In a longer sentence such as هاي السيارة كبيرة or هاي البنت راحت, the
  adjective and the verb take their form from the noun, not from هاي. This
  also holds for an adjective written before the noun it describes.
- A demonstrative only fills demonstrative blanks. Filed as an adjective,
  هاد turned up in sentences like "the house is ___".
- A plural of things takes the feminine, as it does for adjectives. For
  هدول beside a plural of things, mark that noun as a person.
- A card already saved as an adjective can be switched to Demonstrative
  in the editor without losing its forms.

## 0.262 — 26 September 2026

**A verb in a sentence card now agrees with the pronoun or name beside
it.**

- A sentence card such as "{{pronoun}} {{verb}} Arabic" used to be met as
  every person of the verb beside every pronoun — *she* with the *I* form,
  *they* with the *he* form — because only a verb card's own sentence knew
  to read its subject. A verb standing in any sentence's blank now takes
  the form the first other blank calls for: a pronoun names the person, a
  name or noun picks it by its number and gender. The tense is still the
  blank's to narrow, as before.
- Where the word beside the verb says nothing about who it is, or the
  form it calls for is not written on the verb card, that sentence is not
  asked rather than asked with a guess — the rule a verb card's own
  sentence has always followed.
- Such a blank now counts a verb once per tense instead of once per
  person, so the number of sentences a card is met as, on the card and on
  the review sheet, is the number a student can actually meet. A verb in
  a blank with nothing beside it is unchanged, and so is Vietnamese, whose
  verbs do not change with the person.
- The example sentences shown on a card, and in a card's read-out, are now
  the same sentences a student is asked: an adjective in the form that
  agrees with its noun and a verb in the person of its subject. Before,
  they showed the words as lent, which listed sentences nobody was asked.

## 0.261 — 26 September 2026

**Palestinian Arabic verbs have a feminine "I".**

- A verb's table now has **I (m)** and **I (f)**, the way it already has
  *you (m)* and *you (f)*. Much of what Palestinian Arabic says in the
  present is said with a word that changes with the speaker — رايح and
  رايحة, عارف and عارفة — and until now there was one box for "I", so a
  woman could only learn the man's word for herself.
- **Nothing you have written moves.** Every "I" form you typed is now the
  *I (m)* one; *I (f)* is a new, empty box beside it. Where the two are the
  same word, type it in both, as you already do when two persons share a
  form. A box left empty is never asked.
- The Pronouns screen lists *I (f)* too. Filling it in with أنا lets a
  sentence built from a pronoun and a verb say *I (f) am going* with the
  feminine form; leaving it empty makes no card.
- Hebrew is unchanged for now: its present tense changes with gender in
  every person, not only "I", which wants a decision of its own.

## 0.260 — 26 September 2026

**A word dropped into a blank takes the right capital.**

- In a language written in Latin letters, such as Vietnamese, a word that
  fills a blank now starts with a capital at the beginning of a sentence
  and a small letter anywhere else. People and places keep their capital
  wherever they fall, and so do abbreviations like *TV*.
- The English under a sentence gets its capital at the start too. Elsewhere
  it keeps the capitals the teacher wrote, because English capitalises more
  than names: *I*, *Monday*.
- Arabic and the transliteration are unchanged.
- Sentences you have already approved stay approved. A capital does not
  make it a new sentence.

## 0.259 — 26 September 2026

**Teaching: a card is only offered decks in its own language.**

- The deck list inside a card, under *Add this card to a deck*, shows only
  decks in the card's language. Before, it listed every deck, including
  ones the switch at the top had hidden and ones in another script. Decks
  the card is already in stay listed, so a mistake can still be undone.
- The same for *Add the selected cards to…*: it lists the decks in the
  ticked cards' languages.

## 0.258 — 26 September 2026

**Teaching: the language switch at the top answers "which language?"**

- With the switch narrowed to one language, **New card** no longer asks
  which language the card is in. It is made in the one you are looking at.
- The same for **New deck**, and for a deck made from ticked cards that
  are in more than one language.
- Where the switch still leaves more than one language on, the question
  offers only those, not the ones you switched off.

## 0.257 — 26 September 2026

**Scenes: a conversation or a text, built from your sentence cards, with
the same person all the way through.**

- *Conversation* is now *Scene* at New card. A scene is either a
  **conversation**, as before, or a **text**: sentences read together as
  one paragraph, with nobody speaking. You choose which inside the editor,
  and can change it later. Every line keeps what students have learnt.
- A text is practised by reading it through, with the pronunciation and
  meaning a tap away. It has no speakers, no replies to choose and no order
  to restore.
- A line can be **picked from a sentence card** instead of typed. It shows
  that sentence's words, recordings and blanks, and changes when the
  sentence card changes. It is reviewed on the sentence card, so approving
  a sentence once approves it in every scene. *Type it here instead* turns
  it back into an ordinary line.
- **A blank means the same person all through a scene.** "{{name}} lives
  here" and "{{name}} likes it" now name the same person. Before, each line
  drew its own word. Under each line with a blank you can say who it is,
  including *someone new*, for a story with two people or two places.
- Each person takes the form their line asks for. One line can use *the
  house* and the next *my house*, and both are the same house.
- The new **Who is who** section lists everyone in the scene, how many
  words could be each one, and one way the scene will read. It warns when
  nothing fits, or when two people would have to be the same word.
- Fixes for blanks in conversations: the other lines no longer show their
  braces to students, and the words that fill a line's blanks now reach
  students' devices.

## 0.256 — 26 September 2026

**Fixes from learners' reports.**

- **A phrase with a masculine and a feminine version takes either, when
  the question can't say which.** *Not good*, *please* and *where are you
  from?* each have two versions that mean the same in English, and nothing
  on the card says which is masculine. Asked for *Not good*, writing the
  other version was marked wrong. Now either is right. Where the question
  does name the form, such as *feminine* on an adjective, only that one
  counts, as before. On a *choose* question the other version is never
  one of the wrong answers.
- **The masculine or feminine label is under the word being asked.** It
  used to be at the end of the instruction line, where it was easy to
  miss.
- **Match the pairs never puts two versions of the same card in one
  grid.** Side by side they could not be told apart, so pairing them was a
  guess. Labelling just those two tiles showed which two went together.
  Now each version gets a grid of its own, and no tile needs a label.
- **The gap question gives the whole phrase in English.** *In a phrase →
  Arabic* and *In a phrase → choose* showed only the missing word's own
  meaning, which the word's own questions already ask. They now show what
  the whole phrase means, and the missing word is worked out from it. The
  question that plays the phrase aloud still names the word, because there
  is no gap on the screen to point at.
- **A long answer stays readable once it is marked.** After a misspelt
  answer, what you wrote was squeezed into a one-line box and cut off at
  the top and bottom. The box now grows to fit it.

## 0.255 — 26 September 2026

**A word's forms and a sentence's blanks say how they fit together.**

A form is used in a sentence only when two answers allow it. Its word card
must let it into sentences, and the sentence's blank must ask for its kind.
The kind is a tense, or a word with or without a pronoun on the end. This
release makes that visible.

- The line above a form's practice ticks now says what *Inside sentence
  cards* decides: any sentence may use the form, and each sentence chooses
  which kinds of form it wants.
- When a blank can have a pronoun on the end, the choice now says it
  applies to every word in the blank. A form kept out of sentences on its
  own card stays out either way.
- *With a pronoun on the end* counts only the words whose forms are
  allowed into sentences. It could promise words the sentence would never
  get.
- When a sentence can't be practised because a blank has nothing behind
  it, the warning now says why. Either nothing fills the blank, or the
  words behind it keep the forms it asks for out of sentences, or none of
  them has such a form written. It says what to do in each case.

## 0.254 — 26 September 2026

**Flagging a problem opens a full screen, and every option can take a note.**

- *Flag a problem* now opens a screen of its own instead of a panel over
  the bottom of the question. Back is at the top left and Send is at the
  foot, like the other screens.
- There are four options, as before: *My answer should have been
  accepted*, *The card's data is incorrect*, *This was too easy* and
  *Something else*.
- *Tell us what happened* is now one box under all four options, not a
  part of *Something else*. It is optional for the first three and
  required for *Something else*; the box says which.
- *This was too easy* still moves the card up a level. If you write
  something with it, what you wrote is now sent as a report too; without
  a note nothing is sent, as before.

## 0.253 — 26 September 2026

**A noun blank can use the word, or its forms with a pronoun on the end.**

A noun whose attached pronouns are written out, such as *day* with *my
day* and *your day*, used to fill a sentence blank with all of them in
turn. So *how was ___?* came out as *how was day?*, *how was my day?* and
*how was his day?*.

- When you put in a blank that such a word fills, you now choose how it
  reads, as you do for a pronoun. *Main form* uses the word itself, and its
  other forms such as the plural. *With a pronoun on the end* uses only
  *my day*, *your day* and the rest.
- The question is asked only when a word behind the blank has attached
  pronoun forms written out. Other blanks go straight in.
- The choice is shown under the card's blanks as *What ___ uses*, where it
  can be changed.
- Sentences written before this keep using both, until you choose.

## 0.252 — 26 September 2026

**The pronouns are one entry in the card list.**

The Pronouns screen makes a card for each pronoun, so the Cards tab showed
eight tiles for what you wrote as one set.

- The Cards tab and a deck's card list now show a language's pronouns as
  one *Pronouns* entry, with the pronouns on its face.
- Tapping it, or its pencil, opens the Pronouns screen, where they are
  edited.
- Each pronoun is still its own card underneath. It is practised on its
  own, fills pronoun blanks, and can be put in decks as before.
- Selecting the entry selects all the pronouns in it, so adding them to a
  deck or removing them works on the whole set. The entry has no delete
  button of its own.
- A pronoun card written before the Pronouns screen existed still shows as
  its own tile.

Behind the scenes, the automated checks no longer fail at random on a busy
machine. When they do fail, they now say which check failed, instead of
cutting off before it.

## 0.251 — 26 September 2026

**One pronoun blank again, then how it reads.**

0.250 listed three pronoun blanks side by side. Now the list has one,
*pronoun*, as it used to.

- Choosing it asks how the pronoun reads in English: *Pronoun* (I, he,
  they), *Pronoun with "to be"* (I am, he is, they are), or *Pronoun with
  "to be", as a question* (am I, is he, are they).
- Back from that question returns to the list of blanks.
- Choosing a blank now happens on a full screen that rises over the card,
  rather than a sheet from the bottom, so the whole list fits on a phone.

## 0.250 — 26 September 2026

**A pronoun in a sentence can mean "I", "I am" or "am I".**

Arabic says *I am tired* with no word for *am*, and asks *are you tired?*
without moving anything. A sentence with a pronoun blank could only read
the pronoun as *I*, so it came out as *I tired*; writing *am* into the
sentence gave *he am tired* for every other pronoun.

- When you put a blank into a sentence there are now three pronoun
  blanks. *pronoun* reads as *I*, *he*, *they*, as before. *pronoun-is*
  reads as *I am*, *he is*, *they are*. *is-pronoun* reads as *am I*,
  *is he*, *are they*, for questions.
- The Arabic is the same pronoun whichever you choose. Only the English
  changes, and a verb in the same sentence still takes the pronoun's form.
- The Pronouns screen shows two more English boxes on each row, *With "to
  be"* and *As a question*. They come filled in, and you only change them
  if you want other words, such as *I'm*.
- Sentences already written are unchanged, and pronouns already written
  need no visit to the Pronouns screen.

## 0.249 — 26 September 2026

**Every question starts at the top.**

In a practice session, a question read scrolled down — a scene, or the
related words laid out under an answer — used to hand the next question over
at the same depth, with its prompt out of sight above. Moving on now brings
the screen back to the top.

## 0.248 — 26 September 2026

**Cards can go from one deck into another.**

Inside a deck, selecting cards used to offer only to take them out of it or
delete them. Now **Add to another deck** is there too.

- It opens the same list of decks the Cards tab uses, without the deck you
  are in, and a new deck can be made from it on the way.
- The cards stay in the deck you are in; they are added to the others as
  well.

## 0.247 — 25 September 2026

**The language switch, in Teaching too.**

Teachers who teach more than one language now get the same language button
at the top of Teaching that learners have at the top of Learning.

- Tick the languages you want to see. Courses, decks and cards in the
  others leave Teaching's lists until you tick them again — and so do the
  sentences waiting for review, and the words offered under *In context*.
- With one language showing, **Numbers** and **Pronouns** open straight
  onto that language, and **New card** offers it first.
- It only changes what you see. Your students get everything as before,
  and opening a course or a deck still shows all of it.
- It is kept apart from Learning's switch: narrowing what you teach does
  not narrow what you learn.
- It appears only for somebody teaching more than one language, and the
  last language showing can't be switched off.

## 0.246 — 24 September 2026

**Sentences reach students once a teacher has read them.**

A sentence card is filled from your other cards, so one card can make
hundreds of sentences — and some of them can be wrong even when every rule
behind them is right. Now nothing a sentence card makes reaches a student
until a teacher has approved it.

- **Review sentences**, on a sentence card's own page, lists every sentence
  the card makes today, exactly as a student will see it — with the
  feminine beside a feminine noun, and the verb in the right person. Tap
  **Approve** or **Strike** on each, or approve every waiting one at once,
  then **Save review**. Struck sentences are never shown.
- A new sentence card starts with nothing approved. When you change its
  words, or add a word that fills one of its blanks, only the new sentences
  wait for you; everything already approved stays shown.
- A card that makes more than 300 sentences can't be approved as it is. The
  review screen offers **Narrow a blank** instead: tick the words that
  belong, give them a group name, and the blank takes only those.
- Sentence cards written before this release are still shown as they were.
  The Cards tab says how many are **waiting for review**, the new
  **Review** filter lists them, and each deck says how many of its cards
  are waiting. Once you save a review of one, students see only what you
  approved.
- **Reports from students** now reach the teachers of the course, not only
  the administrator — from the flag button on the Cards tab. A report about
  one sentence can strike that sentence in one tap, and a report can be
  dismissed once it is dealt with.
- **Numbers and times are signed off.** They run to millions, so on the
  Numbers screen you check the sample list and press **Sign off**; students
  get the version you last signed off. A change waits for the next sign-off
  rather than reaching students unread. Numbers already in use stay as they
  are until you next change them.
- Two fixes found on the way: a sentence that limits which tenses its verbs
  take now keeps to those tenses on students' devices too, and the Numbers
  screen no longer refuses a second save in one sitting.

## 0.245 — 24 September 2026

**Pronouns, written once for the language.**

Beside *Numbers* on the Cards tab there is now *Pronouns*: one screen per
language listing the people a verb changes for — I, you (m), you (f), he,
she, we, you (pl), they. Each pronoun is typed and recorded there once.

- Every pronoun written there becomes a card of its own, so it is still
  practised and can be put in decks like any other word.
- A sentence with a pronoun blank now puts its verb in the right form for
  the pronoun that fills it: filled with *I*, the verb takes its *I* form.
  Before, *I* and *he* could not be told apart, since both are singular.
- A verb's table now shows each column's pronoun under its heading.
- *Pronoun* is no longer offered as a subtype for new Arabic or Hebrew
  cards. Pronoun cards already written are kept exactly as they were.

## 0.244 — 24 September 2026

**Practising from pictures.**

A card with a picture is now practised from it, in three new exercises:

- **Listen → picture** (level 1): the word is heard, and its picture is
  chosen out of four. Nothing to read, so it suits a learner who can't
  read the script yet. It needs a recording, and three other cards with
  a picture to put beside it.
- **Picture → choose** (level 2): the picture is shown, and the word is
  chosen out of four.
- **Picture → Arabic** (level 4): the picture is shown, and the word is
  written — the transliteration hint is there, and costs a near miss as
  it does on *English → Arabic*.

Cards without a picture are asked exactly what they were before. On the
teacher's card, the list of exercises says which of these a card is
waiting for — *a picture*, or *a few more cards with a picture*.

Pictures are kept on the learner's device once seen, like recordings,
and are fetched before a session starts. Offline, a picture exercise is
only asked when its picture is already on the device.

## 0.243 — 24 September 2026

**A card can carry pictures.**

Beside **Record**, under each form's word, there is now **Add image**.
It opens a screen of its own, the way recording does, where you can
**choose an image** from the device or **take a photo** with the camera,
see the pictures the form has, and remove one. A form can have up to
four.

Pictures are made smaller on your device before they are stored — a
long side of 1024 pixels, as a JPEG — so a phone photo of several
megabytes arrives as a few hundred kilobytes, and students download no
more than they need. They are kept in backups alongside recordings.

Students don't see the pictures yet: they are stored with the card and
reach students' devices, ready for exercises that use them.

## 0.242 — 24 September 2026

**Name is now Person or Place.**

A new card's subtype can be **Person** (Sarah, Abu Khaled, a named pet)
or **Place** (a city, a country, a street), in place of **Name**. A
sentence can then leave a *{{person}}* or a *{{place}}* blank, so *"I
live in ___"* is no longer filled with somebody's name.

Nothing already written changes. A card saved as a Name still says
Name, still fills *{{name}}*, and every sentence asking for *{{name}}*
still finds it. Opening one shows a short note — *When you can, choose
Person or Place instead* — and changing its subtype offers the two new
ones.

## 0.241 — 24 September 2026

**A card's subtype and decks are chosen in sheets.**

Choosing **What subtype** a card is, and which **Decks** it goes in, now
opens a sheet like the ones for putting in a blank and choosing custom
tags, instead of a list hanging under the button. On a phone it rises
from the bottom, so a long list of decks no longer runs off the screen.
Choosing a subtype closes its sheet; the deck sheet stays open while
you pick several, and closes with its cross, Escape or a tap outside it.

## 0.240 — 24 September 2026

**Custom tags are chosen in a sheet of their own.**

Under **Custom tags** the card now shows the tags it has as pills, the
same gold pills as **Default tags**, with an **Add custom tags** button
under them. The button opens a sheet like the one a blank is put into a
sentence from: a box to create a new tag at the top, then every tag
there is, each with its tick, its pencil to rename it and — where cards
carry it — its bin to take it off every card.

The close button at the top of that sheet, and of the blank sheet, is a
small square again instead of stretching across the title's line.

## 0.239 — 24 September 2026

**No custom tag shares a name with a subtype.**

A card could carry a custom tag called, say, *name* — often written
before the language had Name as a kind of word — which then showed
twice: once under **Default tags** and again under **Custom tags**.
Those tags are now folded into the card's subtype, once, for every
card:

- a card with no subtype becomes that subtype, and the tag goes;
- a card already of that subtype just loses the tag;
- a card of a **different** subtype keeps its subtype and loses the tag,
  so it no longer fills that blank. For example, a Noun tagged *name*
  stays a Noun and stops filling *{{name}}*.

A custom *word* tag goes the same way: every single word fills
*{{word}}* already. It happens the first time a teacher, or any of
their students, opens the app after this release, and students' devices
fetch the tidied cards on their own.

## 0.238 — 24 September 2026

**Filling blanks, said less.**

- The line beside **Filling blanks** always reads *How this card can be
  used to fill blanks in sentence cards*. It used to change to *this
  card fills 2 blanks* once a tag was ticked.
- A custom tag now says where it is used: *used in 1 card* rather than
  *left by 1 card* (and *not used in any card yet* where no sentence
  asks for it).
- The two lines that appeared under the tags once one was ticked —
  *Every card with … can borrow this word* and *Whether it is also
  asked as a question of its own…* — are gone.

## 0.237 — 24 September 2026

**One note fewer under a card's tags.**

On a card whose subtype is set, the foot of **The card’s tags** no
longer says *It also fills {{verb}}, because that is what you said this
word is — and {{word}}, which every word fills…* The **Default tags**
above it already show both.

## 0.236 — 24 September 2026

**A shorter line over the practice ticks.**

Under **How this form can be practiced** it now reads *Choose where
this form comes up in practice.* — and, the same way, *these forms*
under a verb's table and *this card* on an adjective's practice
section.

## 0.235 — 24 September 2026

**A shorter line under Forms.**

It now reads *A form is one shape of the word, such as its plural or
its feminine.*

## 0.234 — 24 September 2026

**The practice ticks, explained once.**

Under **How this form can be practiced**, the two ticks are now just
**On its own** and **Inside sentence cards**. What they are for is said
once, under the heading: *Choose where this comes up in practice: asked
as a question on its own, or placed in the sentence cards whose blanks
it fills.* On a card that can't fill a blank, only the first half is
said. The same line sits under **How this card can be practiced** on
an adjective.

## 0.233 — 24 September 2026

**What a form is, said once.**

The **Forms** section now says what a form is under its heading: *A
form is one shape of the word — its plural, its feminine — and each is
practised in its own right. The first is the card’s main form.* The
line each form's panel carried — *This is the main form of the card…*
on the first, *Another form of the same card* on every one after — is
gone.

## 0.232 — 24 September 2026

**A form's buttons, tidied.**

In each form's panel, **Duplicate** and **Remove** are now icons — a
copy and a bin — sitting level with the form's heading, and a screen
reader still reads them as *Duplicate this form* and *Remove this
form*. **Record** has moved out of the heading to sit beside
**Grammar**, under the word it records, which is where it already went
once a form had two accepted answers.

## 0.231 — 24 September 2026

**Every panel on the card editor is headed the same way.**

The panels a form is written in — *Form 1*, an adjective's
*Masculine*, *Feminine*, *Plural* and *Dual*, a sentence's *The
sentence* — had a heading of their own, dark and a size larger. They
now wear the heading every other panel has, the one on **The card’s
ID**: green capitals over a thin rule, with the panel's explanation
under the rule rather than above it.

## 0.230 — 24 September 2026

**The subtype button is lettered like the deck button.**

**Not set** — and whatever subtype is chosen — is now written in the
same size and weight as **Add this card to a deck**, with the same
room around it, so the two read as the same kind of button.

## 0.229 — 24 September 2026

**The subtype button says Not set, and is full height.**

On a card whose subtype hasn't been chosen, the **What subtype** button
now reads **Not set** instead of *Not said yet*. It is also as tall as
the **Add this card to a deck** button, so it is as easy to tap.

## 0.228 — 24 September 2026

**The card's tags, evenly spaced.**

In **The card's tags**, **Default tags** now stands clear of the line
above it, **Custom tags** stands clear of the pills above it instead of
touching them, and each heading's explanation sits close under the
heading with the same step before whatever follows — the pills, or the
box that creates a tag. The default-tag pills are roomier.

## 0.227 — 24 September 2026

**Default tags look like blanks.**

The tags listed under **Default tags** on a card now wear the same
gold pill a blank wears when it is put into a sentence card — without
the cross, since these can't be taken off.

## 0.226 — 24 September 2026

**Blanks is now Filling blanks.**

The section of the card editor that was headed **Blanks** is headed
**Filling blanks**. On a word that doesn't fill any blank yet, the line
beside the heading now reads *How this card can be used to fill blanks
in sentence cards*.

## 0.225 — 24 September 2026

**A card's tags, tidied.**

What was called **group tags** is now just **tags**, everywhere: the
section on the card editor, the card's details, the blank picker and the
questions about renaming a tag or taking one off every card.

Under **Default tags** the editor now shows only the tags this card
actually has — its kind of word, and *word* for any single word —
instead of every one in the language. They are shown as plain labels,
with no tick and no border, because they can't be switched on or off:
they follow from the kind of card.

**Your own tags** is now **Custom tags**, and the box for creating a
new one sits right under that heading instead of at the top of the
section.

## 0.224 — 24 September 2026

**The group tags on a card say what they are, where they are.**

Under **The card’s group tags**, the opening line is now *Tag this
card. Wherever another card has a blank for one of these tags, this
card can fill it.*

Each list of tags is explained right under its own heading rather than
after its rows: **Default tags** says *These follow from the kind of
card this is*, and **Your own tags** says *Apply a custom tag that
already exists, or create a new one in the box above.* The longer notes
these replace, one of which sat at the foot of the section, are gone.

## 0.223 — 24 September 2026

**Plainer words in the Blanks section.**

On a word that fills no blank yet, the line beside the **Blanks**
heading said *a gap this card leaves for another word*, which described
only half of what the section is for. It now reads *gaps in sentences,
and the cards that fill them*.

The line under **The card’s ID** is one sentence now: *Optional. A name
for reaching this one specific card from another card’s blank.*

## 0.222 — 24 September 2026

**No empty Forms section on a verb.**

A verb whose dictionary form is one of the boxes of its table showed a
**Forms** heading under the table with nothing beneath it: its word is
written in the table, so there was nothing left for the section to hold.
The heading is gone on those verbs. A verb that still carries a form of
its own from before its table shows it there, as before.

## 0.221 — 24 September 2026

**A verb card no longer explains what a verb is.**

Creating or editing a verb, the box for its name used to carry a
paragraph about why a verb needs one, and a saved verb ended its first
section with a line about its table and how emptying it makes it a word
again. Both are gone. The padlock on its subtype still says it cannot be
changed while the card carries its table, and a card whose name is
missing still says so under the box.

Adjectives and nouns with a table, and sentences, keep their lines.

## 0.220 — 23 September 2026

**An exercise says which shape of an adjective it wants again.**

Since an adjective's feminine, plural and dual became its own sections,
a question asking for one of them said only what the word means — *big*
— which is exactly what the masculine answers too. Writing the masculine
was marked wrong for knowing the word, and there was no way to tell
which was wanted. Those shapes had stopped carrying a gender or a number
of their own: which one each is, is where it sits on the card, and
nothing that names a question was reading that.

So the question says it again, in the language's own words: **feminine**,
**plural**, **dual** in Palestinian Arabic, **feminine**, **masculine
plural**, **feminine plural** in Hebrew. The word itself says
**masculine** wherever one of its other shapes could answer the same
question, and the match-the-pairs grid tags each shape of one adjective
the same way when two of them are on it. The card list names each shape
by its section rather than calling it *form*.

Nouns, verbs and the pronouns on the end of a word are unchanged: a noun
still says *sg. f.*, and a verb's forms say which they are in their
English.

## 0.219 — 23 September 2026

**Cleared says what a card is waiting for.**

Open **Cleared** on Progress and there is now a line at the top: *It
takes 2 reviews to move a card from Cleared to Learnt.* That was said on a
card's own screen and nowhere in the list.

Each card under Cleared now names the review it is waiting on: *First
review in 3d*, *Second review in 5h*, *First review due now*. First until
a card has made one of its two, second after.

**And the time beside it is that review's.** It used to be whenever the
card was next asked anything at all. A cleared card is still asked its
easier questions now and then, and those can come round sooner, but they
do not move it any nearer Learnt. Only the hardest question it has counts,
answered right when it comes due. So a card whose easy question is due
tomorrow and whose hard one is due on Friday now says Friday.

**Learnt is unchanged.** There is nothing left to count there, so each
card still says when it is next asked: *Next review in 3d*.

Nothing about how cards are scheduled has changed.

## 0.218 — 22 September 2026

**Nothing you can see; the tests the audit asked for.** 0.215 published a
note on the checks that run before every deploy: what they cover, and
whether they would actually go red if the thing they are about broke. This
is the work it proposed, all of it. There are 1,029 automated checks now
where there were 950, and the walk that drives the whole app end to end
makes 744 where it made 703.

What was missing, and now is not:

- **The phone's side of syncing.** Merging two devices' work was tested
  thoroughly; the part that fetches, merges, sends back and tries again
  when another device got there first was tested by nothing, and neither
  was what the app does when the server says no. That is the corner the
  worst bug in this app's history lived in. Every refusal the server can
  give now has a test saying what the app does with it.
- **Ten things the server can be asked** that nothing had ever asked it,
  among them a teacher deleting a deck and a teacher taking one out of a
  course — the two the September audit found destroying students' work.
- **Numbers and times as questions.** The words were checked against a
  table a speaker signed; the questions built from them never were. Now a
  session is dealt from a teacher's number document, the answers are
  marked, and a number is met on screen.
- **Four screens nothing had ever drawn**: the way into the app for
  somebody new, the three settings screens, a number question, and putting
  a conversation back in order.
- **The one check that an answer had been saved.** It was reading the
  shape cards were stored in three versions ago, so it compared nothing
  with nothing and would have passed with saving switched off. It now
  follows the answer to the disk.

Two small things in the app changed along the way: setting a course's
language no longer accepts a blank one made of spaces, and two pieces of
the server that could never run — older copies of closing an account and
of removing somebody, left behind when the two were made to share one
routine — are gone, so the file no longer says two different things about
what either does.

## 0.217 — 22 September 2026

**The forms of a card are one section, and each of them is a panel in it.**

Every form on the card screen was a section of the screen in its own
right: its name set at page-heading size, standing outside the box its
fields were in, with a rule between one form and the next. On a card with
four of them that was the screen announcing four subjects where there is
one word.

There is a **Forms** heading now, at the size the card's other sections
are headed, and under it the forms are panels — the name **inside** the
panel and a size down, the two field names under it (*Arabic*, *English*)
a size down again, and nothing drawn between one panel and the next.

**And the record button moved up.** It sits at the right of the form's own
name, where Duplicate and Remove already were, rather than under the
pronunciation. A form with two accepted answers still keeps one button per
answer, beside the word it is of — there the button has to say which of
the two it records, and a button up in the heading could not.

**One line fewer under a heading.** The rule between *How this card can be
practiced* and the ticks below it was drawing a line between a heading and
the thing it heads; the rule that separates one group of ticks from the
next is still there.

## 0.216 — 22 September 2026

**Every shape of a word is a section of its own, named in the language.**

A word and the shapes it takes beside a noun are the same kind of thing,
and the screen has spent five releases saying otherwise in different
ways: a heading further down the page, full blocks that took three
screens, a short list that made them look like something less than the
word, and then the word folded into that list, which cost it a second
accepted answer.

They are four sections now — in Palestinian Arabic **Masculine**,
**Feminine**, **Plural**, **Dual**; in Hebrew masculine, feminine,
masculine plural and feminine plural — and each is written in exactly the
fields the word is written in. That means each one now has what only the
word had: **a second accepted answer**, and **a recording of its own per
answer**. If the feminine has two acceptable spellings, you can write
both and record each.

What made that affordable is that the boxes got short two releases ago.
Full blocks were right in principle and unusable in practice while each
of them was a screen high; at the size they are now, four sections fit
where two used to.

**And the word is called what it is.** It was *Form 1*, then *The main
form* — the app naming its own layout while the three boxes under it were
named after the language. It is **Masculine**, out of the same place the
other three names come from, so a language that arranges its adjectives
differently says so itself.

**The line under the heading is gone.** It explained where the word's
other shapes were written; the four headings say that, in fewer words and
in the language's own.
## 0.215 — 22 September 2026

**Nothing you can see; an audit of the tests.** `docs/AUDIT-tests.md` asks
two things of the checks that run on every push: does every part of the
app that matters have a test at all, and would the test go red if the
thing it is about broke? The second was answered by breaking the app on
purpose, about five hundred times, one small change at a time, and
counting how often the tests noticed.

Where the app's rules live — the ladder, cleared and learnt, what being
due does, the caps on new words, the typo and the letter-by-letter
marking, blanks, verb tables, the numbers and the clock — they are well
tested and the tests bite. The gaps are at the edges: the phone's side of
sync (fetch, merge, send back, retry) has no test although the merge does;
ten of the server's forty-six actions have none, among them a teacher
deleting or detaching a deck; the number and time questions are never
asked in any test; and several screens have never been rendered by one —
signing up, Settings, the admin space, joining a course, putting a scene
in order. The note ranks them, says what each would cost to close, and
proposes a fix round of about two days. Nothing in the app changed.

## 0.214 — 22 September 2026

**The word is written in the same boxes its other forms are.**

0.213 made the three boxes under the word one height, and picked a height
of its own — taller than the three under each of the shapes beside it. So
a card read as one kind of field up top and a smaller kind below, when it
is one list of forms either way. They are the shorter height now, the one
the other forms have always had, and the two are written from one number
so neither can drift.

**And the record button is a little larger.** It is the one thing on that
line that opens another screen, and at the grammar button's size it read
as the smaller of the two rather than as the one to press.

## 0.213 — 22 September 2026

**Three boxes of one size, a box that says what goes in it, and a
recording that knows which word it is of.**

**The heading over the word is the language now.** It said *Arabic script
and transliteration*, which named two of the boxes under it in a place
meant for one name, and still left the box itself blank. It says
**Arabic** — or Hebrew, or Vietnamese — and the box says the rest, in the
language: **العربية** stands in it while it is empty, and **עברית** and
**Tiếng Việt** in the other two. A heading is not a label, and a box with
nothing in it was saying nothing about what goes in it.

**The three boxes are one height.** The word, how it is said, and what it
means were sized by their own type — twenty-two point, fourteen, eighteen
— and three boxes of three heights read as three kinds of field rather
than as one answer written three ways. The type sizes stay, because that
is what says which of them is the thing being learnt. Only the boxes
agree. A sentence card keeps fields that grow, because its blanks wrap.

**And a recording belongs to the accepted answer it is of.** It was a
field of its own, level with the English, which said a recording was a
third thing a card has beside its word and its meaning. It is not: it is
the word, said out loud. So it sits under the answer, beside that
answer's grammar, and a card that accepts two spellings can record both —
**مبسوط** in one voice and **مبسوطة** in another, which is exactly the
card that had one set of clips over the pair and played the wrong one
half the time. A question about one of them now plays that one's
recording, or none, rather than whatever was there.

**Nothing you have already recorded moves or is lost.** A card written
before this keeps its recordings where they are, every accepted answer on
it reads them, and a card with one answer — which is nearly all of them —
is unchanged in every particular.

## 0.212 — 22 September 2026

**The word gets its fields back.**

0.211 folded a word and the shapes it takes beside a noun into one list,
four rows all written the same way. It read well, and it took two things
off the word that only its own block can hold: the **+** that accepts a
second spelling, and the list of its recordings. A card that accepts two
answers is not a corner case in this app — it is what the whole idea of an
accepted answer is for — and *type them yourself with a slash between* is
not the same offer as a button.

So the word has its block back, exactly as it was, and its feminine,
plural and dual are the short rows under **Its other forms** again.
Nothing is lost on either side of that line.

**One thing is kept from the attempt.** The line under the word now says
which shape of it this is — *the word this card is about — the masculine*
— because three boxes named feminine, plural and dual sitting under a
block called "the main form" was the screen naming its own layout rather
than the language. Each language answers for itself: Arabic and Hebrew
both say masculine.

Making the two blocks read as one thing is still worth doing. It is a
question of how they are drawn, and it will be answered there rather than
by dropping fields to get it.

## 0.211 — 22 September 2026

**A word and its forms, in one list, with the word finally called
something.**

0.209 made an adjective's feminine, plural and dual short again — one line
each, three boxes and a microphone. The word they are shapes of kept the
long format above them: its own block, its own headings, fields with names
across the top. One list written in two hands, with a border between them,
and nothing dividing them except which of the four the card happens to be
*about* — which the title at the top of the screen already says.

It is one section now, **The word and its forms**, and the word is the
first row of it, written exactly like the three under it.

**And it is called masculine**, because that is what it is. It has been
*Form 1* and then *The main form*, and both are the app talking about its
own screen: a row of boxes named nothing, beside three named feminine,
plural and dual, was the odd one out for want of a word that was there to
be said. Which word it is, each language now answers for itself — Arabic
and Hebrew both say masculine, and Hebrew reads down as *masculine,
feminine, masculine plural, feminine plural*, which is how the four are
written anywhere else. A language that does not say is left with *the
word* rather than a guess.

**What it costs.** The word loses two things the three shapes below it
never had: the **+** that adds a second accepted answer, and the list of
its recordings under the microphone. A second spelling is still written
the way it is written everywhere in the app, with a slash between them,
and a card that already has two is unaffected. The microphone opens the
same recording screen the button did.

## 0.210 — 22 September 2026

**The cards at the top of the ladder now say when they come back.**

Open one of the level tiles on Progress and each card carries a bar
saying how far through that level it is. Open **Cleared** or **Learnt**
and there was nothing — just a grid of words, every one of them looking
exactly like the next.

That was deliberate, and it was half an answer. A card under those two
tiles has finished every level it has material for, so the bar would have
been full on all of them: a column of hundreds telling nobody anything.
But it left a real difference invisible. A cleared card is waiting to be
asked again, and one coming back this evening is in a quite different
place from one that will not be seen for a month — and on that screen
they were the same tile.

So each card under Cleared and under Learnt now says when it is next
reviewed: *Next review in 5h*, *Next review in 3d*, *Review due now*. How
long away it is, rather than a date to count forward from, and in hours
while it is still hours.

Nothing about how cards are scheduled has changed. This is the app saying
out loud, in the list, what it already knew.

## 0.209 — 22 September 2026

**The other forms of a word go short again, and the word stops being
numbered.**

0.208 moved an adjective's feminine, plural and dual up beside the word,
which was right, and wrote each of them out in the same full block the
word gets — script, pronunciation, English, a recording button, all under
a heading apiece. That put three shapes of one word across three screens
and made them read as three subjects rather than as a list.

They are short again: **Its other forms**, one line each, a name over the
three boxes this app shows any form in, with the microphone beside them.
That is what they looked like before anybody moved them, and it is the
same set of boxes a verb's table is drawn with — written once now, so the
two places that show a form show the same thing.

And the word itself is no longer **Form 1**. Numbering the first of
something asks where the others are, and on a card like this there are
none to find: its other shapes are the list below. It is called **The
main form**, which is what the app has always called it everywhere else —
including in the practice section two blocks down.

## 0.208 — 22 September 2026

**A word and its other forms, written the same way.**

An adjective is one word and a handful of shapes of it, and the card
screen was saying so twice over in two different hands. The word came
first, in named fields — the script with its pronunciation, the English,
a button to record it. Then, under a heading of its own further down the
page, its feminine and plural appeared as a cramped grid of unlabelled
boxes with a microphone icon. Same card, same kind of thing, two formats,
for no better reason than that the grid began life holding a verb's
twenty-four cells.

**Three cells is not twenty-four.** So on any card that can hold only the
one form — an adjective in Palestinian Arabic and Hebrew — the forms it
takes beside a noun are now written *right after the word*, each in a
block of its own, in exactly the format the word is written in: its
script and pronunciation, its English, its recording. A verb's table and
the pronouns on the end of a word keep the grid, where a grid is the
right shape and a stack of blocks would be a mile of screen.

Each of those blocks says which form it is, and so does every box inside
it — *Arabic script for feminine*, *English for dual*. Three blocks of
identical fields under three headings would otherwise be a dozen boxes
called the same thing to anybody reading the screen aloud, and a heading
is not a label.

**And how a card is practised is now a question about the card.** The
ticks that say whether a form is asked on its own or lent to sentence
cards were tucked at the foot of the word's fields, under the heading
*How this form can be practiced* — which on a card with only one form was
the card, said as though it were another field of the word. They are a
section of their own now, called **How this card can be practiced**, and
where the card's other forms are written there are two answers in it
rather than one lost somewhere further down: one for the word, one for
the shapes beside it. Neither answer has changed; both are simply in the
same place.

## 0.207 — 22 September 2026

**A pair is a number the app can say, and an adjective stops inviting you
to do its table's job.**

**The dual.** Arabic and Hebrew both count in pairs — كتابين, שעתיים — and
until now no card could say so: a form was singular, plural, or not
applicable. **Dual** is now one of the answers wherever number is asked,
so a noun's accepted answer can be marked as a pair. Huế is not offered
it, because Huế is asked about no grammar at all.

**And what stands beside a pair now agrees with it.** In Palestinian
Arabic an adjective gains a third box — the form it takes beside a pair —
sitting beside its feminine and its plural. One box rather than a
masculine and a feminine one: written Arabic tells those apart and this
dialect mostly does not, and a box you leave empty is a question nobody is
asked. An adjective with it empty is simply not offered beside a dual
noun, which is the app withholding rather than guessing. Hebrew gains no
box, because a Hebrew adjective takes the plural beside a pair — its two
plural columns answer for the dual, which is the point: the dual is a fact
about the noun there and never about the adjective. Before this, a dual
noun matched no column at all and the adjective fell back to its
masculine singular — the one wrong answer that looks like an answer.

Nothing already written changes meaning: the new answer is added to the
end of the list rather than shuffled into it, so every form saved as
singular, plural or N/A reads exactly as it did.

**Three things on the card screen that were telling you the wrong story.**

Under the main form of every adjective, the app said *"You can add
additional forms (for different numbers, gender, etc) below"* — pointing
below at nothing, since that button was taken away from these cards long
ago, and offering to add forms for number and gender directly above the
table whose whole job is number and gender. That line now says where the
forms actually are.

It was not only wrong, it was actionable: **Duplicate** sat on the same
line and still worked, so the front door was shut and the side door left
open on every adjective in the app. A form outside the table is one
nothing can ever choose — it is drilled, it counts against the card being
learnt, and no sentence can use it. Duplicate is gone from cards whose
forms are a table. A card that already carries such a form keeps it, and
keeps its Remove: no new way in, and the way out stays.

And **an adjective in Huế** looked identical to *Something else*, because
nothing agrees in that language so there is no table to lay out. That is
true and it was silent, which is indistinguishable from the app having
lost something. It now says so, and says why answering still matters: it
is how a sentence knows what may stand in its blanks.

## 0.206 — 22 September 2026

**Two buttons that were off the side of the screen, and a number that
looked finished when it was not.**

*Try a number* and *Another* sat beside the title of the sample list, and
on a phone the pair of them ran past the right edge — visible in neither
sense: you could not read them and you could not tap them. The row of
buttons beside a heading only ever has room for one, so *Try a number* has
moved to where it belongs: its own full-width button directly under the
list of numbers, which is the thing it is about.

And while looking at that screen on a phone: a number the system cannot
say in full yet was showing whatever it managed as though that were the
answer. With *seven* written and *forty* not, 47 read as the word for
seven — the screen saying, in effect, that this is what your language
calls forty-seven. Those lines are greyed and marked **not yet** now. What
it managed is still shown, because that is what tells you which box to go
and fill.

**Nought is in the list.** The sample is one number per shape a language
can get wrong rather than a count — four and five say nothing three and
seven do not already say — but nought has a path of its own in every
language and had been left out of the very list that would have caught it
going wrong. It is there now, and so is one number that exercises a rule
only Huế has.

## 0.205 — 22 September 2026

**Three things the number screen was missing.**

**How a word sounds, beside the word.** Every box with something written
in it now asks for the transliteration too — a pronunciation note in Huế,
which is already written in Latin letters — on the same condition the
Record button appears on: there is a word here to say. It is not
decoration. What you type goes onto the card that word becomes, under the
script, so a student meets the pronunciation and the question that asks
them to write the word *from* its transliteration opens for it. The
clock's own words, each five-minute expression, each part of the day and
every number you wrote out by hand ask the same thing.

Nothing is joined up: the app will not stitch *forty* and *seven* into one
romanisation, because where the pieces sit against each other is a fact
about the script that it does not know. A number you wrote out yourself
has its own, entire.

**Writing a number out is its own screen now.** It used to unfold in place
under the list you tapped it from, which on a phone put the box you were
typing into below the fold with the whole grid scrolling behind it. Tap a
line and you get a screen: **what the app says now**, so you can see what
you are correcting, then what it should say and how that sounds, and one
button. Emptying the box and keeping it is how a correction goes away. The
numbers you have already written out are tappable the same way, to change
one or put it back.

**And a way to try the thing out.** *Try a number* beside the sample list
opens a screen where you type any number in figures and see exactly what a
student would be asked — the same words, not a preview of something else.
Where a number changes for the gender of the word beside it, both are
shown; every noun you gave it to count is counted with it; and a number it
cannot say yet says what it is waiting for rather than a dash. If it has
it wrong, the button at the bottom takes you straight to writing that one
out.

## 0.204 — 22 September 2026

**Numbers are a system you write once, and the app can now tell the time.**

Numbers used to be fifty-five cards with a number written on each, filled
in on a grid that wrote one card per box. That worked, and it could not
be taught to say *three books*: nothing in the app could hold the form a
numeral takes when it is standing in front of a noun, so nothing could
ask for it.

**For teachers: one screen, and a preview that is the real thing.** The
**#** in the Teaching → Cards toolbar now opens a **Number system** — the
words your language builds its numbers out of, with a box for each face a
word wears. In Palestinian Arabic that is the word you count with, the
two forms that go with a masculine or a feminine word, and the two that
go directly before a noun. Thirty-eight boxes rather than fifty-five,
because *one hundred*, *two hundred* and *the plural* replace nine
separate hundreds.

Under the boxes is a page of numbers said exactly as a student will meet
them, and it moves as you type. **Tap any line and you can write that
number out yourself** — which is the answer to anything the app gets
wrong, including the hundreds this dialect fuses into one word. Whatever
you write is used for that number and wherever it turns up inside a
bigger one.

Nothing has to be finished. A box nobody has filled is a gap, never a
blocker: the list at the top says what each stretch of the number line is
waiting for, and everything that can be built still is.

**If you already filled in the old grid, your words are there.** Opening
the screen the first time reads your number cards into the system —
including the feminine forms — and says which card each box came from.
Nothing is deleted: every card stays where it is, in whatever decks it is
in, with its recordings and every student's progress on it. What the old
screen never asked for was the form before a noun, so those boxes are
empty and marked as gaps rather than guessed at.

**And a Time tab.** The word for *hour*, the words for *past* and *to*,
the word for *minute*, what is said at each five-minute mark and whether
it counts from this hour or the next, and what each part of the day is
called. It waits on one thing and says so: the hour is a feminine noun,
so it cannot be said until the numerals that go with a feminine word are
written.

**For students: numbers and times are now dealt in ordinary sessions.**
They were a button you pressed. They are **skills** now — *Numbers 0 to
10*, *Numbers 11 to 99*, *Counting things*, *Telling the hour*, *Quarters
and half past*, *To the minute*, *Which part of the day* — and each holds
a schedule and climbs the ladder like a card. A skill is only offered
once the whole of it can be said, so a system that stops at ten is a
practice that counts to ten and stops.

Ten ways of asking, including three the app has never had:

> **How would you say this?** · 3 books
>
> **What time does this say?** · *a clock face, with its hands where they go*
>
> **Set the clock to this time** · *the hands are dragged, and are a pair
> of sliders as well*

The number or the time is made up when the question is dealt and thrown
away with the sitting — none of it is ever stored. Get one wrong and the
*same* number comes back later in the session; get it right and the next
one is different. And answering says two things at once: that you are
getting better at counting, and that you read the word for forty and knew
what it meant. Both are filed, so the words keep coming round in your
ordinary sessions without a single extra card being scheduled.

**Every word in the system is a card**, filed under *Palestinian Arabic
numbers* in your list, with the faces it takes laid out under it the way
a verb's persons are. They are the teacher's to write, so they are locked
— and a teacher correcting one does not cost you your progress on it.

Recordings work as they always did: one per word, and a time may play its
hour and its minutes one after the other. Nothing is stitched together
inside a number.

**Hebrew tells the time too.** The same screen, the same skills, with the
two things Hebrew does differently written in the boxes rather than in the
app: a time may be the numeral on its own, and *a quarter to eight* puts
the minutes in front of the hour where Palestinian Arabic puts them after
it. There is a line beside each five-minute mark to say which. Huế still
has numbers and no clock — nobody has written one yet.

**What went.** The old Numbers grid under Teaching → Cards, and the
*Practise numbers* button on Learning: there is one screen and one way of
asking now, and both of them are above. **Number** is no longer one of the
kinds a word can be — a numeral is a box in the system rather than a card
somebody writes — though a card saved while it was offered goes on saying
what it is, keeps its feminine form, and is still practised as the word it
is.

Nobody loses anything in the move. Your number cards stay where they are,
and a student who could already read the word for *forty* off one of them
does not start it again: the schedule they had earned follows the word to
the card that replaces it. A phone still on the previous release keeps
working — it sees ordinary cards, and its Practise numbers button says
there is nothing to build.

## 0.203 — 20 September 2026

**The app now says what your session moved.**

A card takes days to reach the top of its ladder and four more to be
learnt, so a screen that only says where your cards *stand* says almost
the same thing on the evening you work hard as on the day you do nothing.
Four changes, and between them something visible moves in every session.

**"Climbed" is now "Cleared."** The word for a card that has been all the
way up its ladder but not yet come back twice to prove it stuck. The rule
is exactly as it was; the word is better.

**Cleared has its own count in Progress**, between the top level and
Learnt. A card you worked all the way up tonight used to sit in the same
pile as one that had only just reached the last rung, so the number that
moved on the evening you did the work was indistinguishable from the
number that did not. It is the one milestone effort buys on the day it is
spent, and it was invisible.

**The screen at the end of a session says what moved** — the cards that
went up a level, cleared, or were learnt, each saying where it got to:

> **airport** — cleared
> **key** — up to writing it from a cue

Four at most, the biggest news first, and the rest counted. When nothing
moved, nothing is shown: the line above it already says the true thing,
which is that your gaps grew.

**And Progress opens with what today and this week came to** — *Today — 3
cards moved up, 1 cleared*. A line with nothing to say is left out, so a
quiet day shows nothing rather than a row of noughts, and the week is left
out when it would only repeat the day.

Two smaller things that came with it. A day is now **your** day rather
than Greenwich's, so an evening session west of London is no longer filed
under tomorrow — which nothing showed before and everything shows now.
And a card that merely becomes practisable, because a teacher added the
material, is no longer reported as having moved up a level.

## 0.202 — 20 September 2026

**An evening's work now moves a word. Keeping it still takes days.**

A word climbed its four levels at the speed of a calendar and not at the
speed you worked. Each level waited on a gap — a day below, four days
before the app would ask you to write a word from its meaning — so the
fastest anyone could finish a word was about eight days, and a whole
evening spent on one bought nothing a week of idleness would not have
given you anyway. That is the wrong bargain for an app you open when you
have time.

So the ladder is climbed by answering now: **get a question right twice
running and the level above it opens**, whatever the clock says. Sit down
for an evening and a word can go all the way to the top in one sitting.
Getting a question wrong twice running still shuts the levels above it,
exactly as before, and one miss is still forgiven — it is the same
sentence read from the other end.

What the waiting was protecting has not been given up; it has moved to
where it means more. A word that has been all the way up is now
**Climbed**, and it is not **Learnt** until it has come back **twice** of
its own accord and been answered right. Those two returns sit behind the
ordinary gaps, so they take about four days and cannot be hurried:
practising a card again the same evening counts, as it always has, and
makes no return. Effort buys the climb; time buys the keeping.

The card's own screen says which it is and what is left — *Climbed · 2
reviews to go*. A word that slips back down the ladder stops being learnt
until it is recovered, and its returns are waiting for it when it is.

**And one letter out is now treated as a typo.** On a word of four
letters or more, an answer a single letter off — one wrong, one missing,
one too many — is not marked against you. The question is simply asked
again. Two letters out is still a miss, and on a short word one letter is
a different word rather than a slip, so those are unchanged. The second
try does not show you which letter was wrong: that marking is what the
app is for on a script you are still learning, and showing it before the
retry would turn the retry into copying. Get it wrong again and the full
side-by-side marking is there as usual.

Nothing about how much you are asked has changed. Every question keeps
its own timing and comes round on its own; a card working through its two
returns is simply dealt the question those returns depend on first, so
the word is not held back waiting for the right question to come up.

## 0.201 — 19 September 2026

**Fixed: a saved verb stopped saying what kind of word it was.**

*What subtype* is answered once and then read, and on a verb there is
nothing to answer it with a second time: a verb's table is laid out by
that one kind of word, and offering any other kind would be offering to
throw the table away. So the drop-down was not shown — and the answer went
with it, which meant opening a verb you had saved showed no subtype at
all, on the one screen that knows it.

The answer is there now, under its own heading, with a padlock where the
pencil sits on a question that can still be answered again — the same row
the kind of card wears one section above. The line at the foot of the
block still says what a verb is and how it stops being one: empty the
table and it is a word again.

## 0.200 — 19 September 2026

**A verb is listed as what you call it, and no box of its table is
required.**

In Arabic and Hebrew a verb has no one word of its own — it is a table,
and every box in it is a form — so the app used the box a dictionary lists
the verb under, the he-past, as the card itself. Two things followed, and
both were wrong. A deck of verbs read as a column of he-pasts: *he ate*,
*he drank*, *he went*, each naming one form rather than the verb the card
was about. And Save stayed grey until that one box and its English were
filled in, so writing the present tense of a verb whose past you had not
taught yet meant filling in the past anyway.

**What a verb is listed as is now its name** — *to eat* — which is asked
for on the card rather than offered. It is the one thing about a verb that
can stand for the whole of it. Call a word a verb and the meaning you had
already typed becomes that name, so nothing you wrote is lost.

**And the he-past is an ordinary box.** Write the present alone, or the
command alone, or all twenty-four: what a save now asks for is a name and
one form of the verb with its English, and which form is your business.
The line under the table says that when it is true, in those words,
instead of naming a box.

A verb you wrote before this is untouched, and is still listed by its name
where you gave it one. Where you did not, the next time you open it the
editor asks for one — that is the card being given something to be listed
as instead of its he-past.

## 0.199 — 19 September 2026 — withdrawn

This release gave every verb an ordinary word block at the top and took
the dictionary form out altogether. That was the wrong fix: a verb in
Arabic or Hebrew has no single word of its own, which is why its table
stands in for one, and the block asked for a word that would then be
drilled twice. It was reversed the same day, and what it was trying to fix
is fixed in 0.200 instead.

## 0.198 — 19 September 2026

**A sentence can say which tense it wants its verbs in.** Write "yesterday
{{name}} {{verb}}" and the app had to meet it with every form of every
verb you have: *yesterday Raphael eats*, *yesterday Raphael eat!*, and the
one sentence you meant somewhere among them. Nothing was wrong with the
verb card — a verb is all of its tenses — and nothing was wrong with the
sentence either. There was simply nowhere to say when it happened.

There is now. Under *Blanks in this card*, a blank that verbs fill is
offered a tick per tense, in the order your language teaches them. Tick the
past and that sentence is asked with the past forms alone; the examples
underneath show you exactly what it comes out as before you save. Each
blank is asked on its own, so a sentence with two verbs in it can want two
different tenses.

Nothing ticked means any tense, which is what every sentence you have
already written says — none of them change. Unticking the last tense is how
you take it off again. A word in the hole that has no tenses at all — a
name, a noun — stands there whatever you tick: only the verbs are narrowed.
One thing worth knowing: a sentence narrowed to a tense takes the verbs
through their tables, so a verb card you wrote as a bare word, with no
table filled in, has no past to offer and will not appear in a past-only
sentence. The blank says how many words are behind it, so you can see it.

Languages whose verbs have one form are not asked the question.
## 0.197 — 19 September 2026

**A sentence in Arabic or Hebrew stopped reading backwards while you wrote
it.** A blank in a card's field is drawn as a pill with its name on it, and
a blank's name is always written in Latin letters — `name`, `colour-red`.
The field worked out which way to lay itself out from the first letter in
it, counted the name on the pill as one of those letters, and so read an
Arabic sentence that began with a blank from the left. A field holding
nothing but blanks — which every field of a sentence is for the first few
seconds of writing one — did the same, and lined its pills up from the left
on a card whose every other field starts at the right.

It reads what you wrote now, and passes over the blanks, because a blank is
not a word: it stands for whatever is put in it, which is a word in the card's
own language. So a sentence in the script starts at the right whether it
begins with a blank, ends with one, or is still nothing but blanks — and a
phrase pasted in another script still lays itself out by what it is, which
is what reading the field was for. Nothing you have saved changes; what was
stored was always right, and only the writing of it was upside down.

Three things came with it. The words shown under a field while a blank is
being dragged along it now run the way that field runs, so the gap your
thumb is over is the gap it looks like it is over — and the English of an
Arabic card is no longer dragged through back to front in an Arabic face.
The pill itself sits the right way round in a right-to-left sentence, with
the cross that takes it off on the end the sentence ends at. And a blank's
name is left reading left to right wherever it stands, so a name with a
dash or a digit in it cannot come apart in the middle of Arabic.

## 0.196 — 19 September 2026

**What a card is called is asked with the rest of what the card is.** A verb
and a sentence are both saved as something other than what they are about —
a verb as the form a dictionary lists, a sentence as a frame with a hole in
it — so each can be given a name to be listed under instead. That question
had a framed section of its own, standing between the card and its words and
reading as a stage of the form rather than as the label it is.

It is now a field in "This card", directly under what subtype the card is,
and its name is set the same way: both are one fact about the whole card,
settled once and then read. Nothing else changes — the same box, the same
wording about what a card with no name falls back to, and the same nothing
asked about it.

## 0.195 — 19 September 2026

**Arabic verbs have a plural *you* at last.** A verb card laid its forms out
under seven people — I, you (m), you (f), he, she, we, they — and Arabic
marks a verb for eight. The one missing was the *you* you say to a room:
إنتو. So there was nowhere to write بتاكلوا and nowhere to write أكلتوا, and
nowhere at all for كولوا — which, of every command in the language, is the
one a learner hears and says most, because most of the time you are talking
to more than one person.

It was never a decision. The grid in the write-up this feature was built
from was drawn with seven columns, and the plural forms were put in the
*they* column to fit — including the command, which cannot be *they*'s at
all, since you cannot tell *them* to do anything. The table was then built
from the picture. The pronouns that go on the end of a word were written
later and from the pronouns themselves, which is why that table has had all
eight of them the whole time.

The column sits where the paradigm puts it, between *we* and *they*.
Nothing you have already written moves or changes: every verb card you have
gains one more empty box per tense, to fill in when you get to it, and a
card with nothing in the new box is asked exactly what it was asked
yesterday. As with every other person, a sentence never puts a subject in
it — *you* is who is being spoken to, not who a name in the sentence turns
out to be — so what a plural name fills is still *they*.

Hebrew shares the same list of people, and had the gap for the same reason.
It gains the same column.

## 0.194 — 19 September 2026

An audit of how cards, kinds, forms and blanks hold together, and the
repairs it turned up. Nothing on the screen has moved; what has changed is
what the app does with what you have written.

**A name stopped quietly losing its job.** A card set to "not asked on its
own, but lent to sentences" — Raphael, for "my name is {{name}}" — opened
with that second tick switched off. It was not something you did: opening
the card was enough, and the next save, even one that only added a
recording, stored it as lent to nothing. Every sentence that asked for that
name lost it, with nothing said. Cards already saved that way are read
correctly again the moment they are opened.

**A sentence nobody could answer is no longer asked.** Where a sentence
needs a form that agrees with the word beside it — a feminine adjective, the
plural of a verb — and that box was left empty, the app put the sentence up
with its own braces showing, marked it wrong, and asked it again in every
session after that, for ever, because the turn only moves on a right
answer. Such a sentence is now simply not dealt, and comes back by itself
the moment the missing form is written. A sentence that runs out of words
mid-session is withdrawn the same way.

**Students now get the words their sentences need.** A blank can name what
fills it in four ways. Only one of them — the group tags you write by hand —
was actually sent to a student's device. A sentence asking for `{{noun}}`,
or for one card by its ID, arrived with nothing behind it and was never
asked, while your own preview of that card showed it working, because the
preview reads your whole collection and the student's device only holds what
was sent.

**Vietnamese words count as words.** The app worked out whether a card was a
word by counting the spaces in it, which is right for Arabic and wrong for
Vietnamese, where a single word is written as its syllables with spaces
between them. So *cảm ơn* was a phrase, and roughly every Vietnamese word
longer than one syllable was left out of `{{word}}` — the blank that means
"any word in the language" — with nothing on the screen to say so. What
settles it now is what you already said the card is: a card you have called
a noun, a verb or a name is a word, in every language.

**Two people saving at once no longer costs a card.** Saving read a deck's
contents, added to them, and wrote the lot back. Two saves in flight at the
same moment — two tabs, two teachers, a queue of offline edits going up —
each read the same starting point and the second wrote over the first. What
it cost was a card that had been saved, was on the server, and was in no
deck and no collection, so nothing afterwards would find it and nobody was
told. Each save now changes only its own card's place in the list.

**And the server now checks what it is given.** It trusted the app to have
checked already, which is fine until a save arrives from a tab left open
since before a rule existed. A card with a blank in it is stored as a
sentence whatever the sender claims, rather than being turned into a word
with braces in it that the editor then refuses to save. An ID a second card
already answers to is refused outright, which the editor has always done
while you are looking at the screen. And a recording is kept only under a
name a recording can actually have.

**A verb's own sentence no longer blocks its card.** A verb card carrying
the sentence it stands in could not be saved at all — the editor read the
sentence as a stray blank on a word and refused, and the only way out it
offered was to delete the sentence. It is now left alone and saved
untouched. Writing one still needs a screen that does not exist yet.

**And a group can no longer be given a card's name.** The ID box has always
refused a name a group already holds. The group box did not refuse a name a
card's ID holds, so the same collision was one tap away on the other side of
the same screen.

**Faster where it was slow.** Dealing a session on a large collection is
about three times quicker, and the work behind each answer is down by about
a third. Typing an answer no longer re-does the work of filling in the
sentence on every keystroke, and neither does typing in the card editor,
which was building every filled-in example of a card behind a fold that was
shut. Fetching course material no longer re-reads each teacher's whole
collection once per deck.

## 0.193 — 19 September 2026

**Writing a card is one sheet now, not a stack of boxes.** Every section of
the card editor used to be a rounded box sitting on the page's grey, so a
field you were typing in was inside a panel, inside a box, inside the page —
three frames to unpick before you reached the thing you were reading. The
boxes were also charging you about a word's worth of every line for their
own edges and corners, which on a phone is what you notice first.

The sections run the full width of the screen now, and what tells one from
the next is a rule straight across with room either side of it. The one
frame left is the panel around a subsection — a form's own fields, the table
of endings on a word — so a box on this screen now means one thing only:
that what is in it sits inside something else.

**And a section says what it is.** The name of a section is set at the size
of a heading, with what it is for on the line underneath in grey, where the
two used to share a line and compete. A field's name is a size up with it,
and every field on the screen now sits the same distance from its
explanation and from the box you type in.

**What kind of card it is, said rather than implied.** The first section is
called "This card", and it opens with the type — word or phrase, sentence,
conversation — shown the way every answered question on the screen is shown:
the answer, read, with a padlock where a question you can still change wears
a pencil. It was a line of grey beside the heading with two paragraphs under
it explaining that it could not be changed.

**And what a question is for is said before you answer it.** An explanation
used to sit under the box, where it read as a note about what you had just
written; it now sits between the name of the question and the box, which is
where somebody who needs it needs it. What kind of word a card is is asked
as "what subtype", saying what the answer gets you, and the fact that
follows from it — whether a noun is a person or a thing — is asked under the
kind of word it is about, with the reason it is being asked at all.

**Decks are the decks, not a count of them.** "2 decks" told you how many and
never which, and taking a card out of one meant opening a list and hunting
for the tick that was already on. Each deck the card is in is now a pill of
its own, with the cross that takes the card out of that deck on the pill.
While the card is in none — a card no student will ever see — what stands
there is a dashed outline saying "Add this card to a deck", which opens your
decks to pick from.

## 0.192 — 19 September 2026

**Opening a card to look at it now shows everything the card holds.** It was
meant to be the card with the typing taken away and it had fallen a long way
behind: a teacher looking at one of their own cards could not see what kind
of word they had said it was, the ID other cards borrow it by, which blanks
it leaves or what stands in them, which of its forms are asked about and
which are lent to sentences, what a number part is worth, or which tense and
person any cell of a verb's table was. A verb's table was an unnumbered run
of "other forms". And it was the last screen in the app that printed the
braces a blank is stored as, rather than drawing the blank.

All of that is on the screen now. A card opens with what it is — the kind of
word, whether it is a sentence, what it is listed as, what it is worth — then
its forms, each saying whether it is dealt as a question and whether it is
lent out; then any table it lays its forms out in, gathered under the row
each cell is on and labelled with the person, the way the editor lays the
same table out; then the blanks it leaves with the words that will go in
them, and how many sentences it is met as, with the filled-in sentences
behind a fold. A card with none of that reads exactly as it did: anything
with nothing in it is left out.

**And it cannot fall behind again.** What a card can hold is written down in
one place now, and the view-only screen is drawn from that list rather than
from somebody's memory of it. Two things keep it true. A field nothing has
been written about yet is still shown — at the foot of the card, under its
own internal name, with its value as it is stored — so the worst case is a
row that looks unfinished rather than a fact nobody can see. And the build
refuses to finish work that breaks the promise: it fails when a card gains a
field nothing describes, and again when a field is on an example card and not
on the screen.

A card a student opens is the same screen without the teacher's side of it —
which decks carry it, what other cards call it, which forms are lent —
because that is theirs to get right, not the student's.

**Two things a teacher sees on a card whose axis the app no longer asks
about.** A value recorded under a retired grammar axis, and one under an axis
only some languages declare, are both on the card and are both shown now.
What a card holds is what the screen says.

## 0.191 — 19 September 2026

**Whether a word is a person or a thing is now asked once, beside the kind
of word it is.** It is a fact about the card — a book is a thing whether it
is one book or several, and whichever way you spell it — and it was being
asked of every accepted answer of every form, where a card could answer it
one way on its singular and the other way on its plural, and where nobody
would think to look for it.

It sits under *What kind of word*, on the cards that are asked it at all:
in Arabic and Hebrew that is nouns, because the question exists for what
stands beside them — a plural of things takes the feminine adjective and a
plural of people the plural. Opening a card settles it on what the card
already says, so nothing has to be answered again, and a form added later
starts from the card's answer instead of the default.

Number and gender stay where they were, with the answer they are about:
two spellings may be a masculine and a feminine, which is the whole reason
they live there.

## 0.190 — 19 September 2026

**What an accepted answer is grammatically is now one line per question.**
Number on a line, gender on the next, each with its values beside its name
and one of them filled in — radio buttons, which is what "pick one of
these" looks like everywhere else.

They were rows of large buttons, a label above each row, so a word asked
about three things came to six rows of controls under a word of two
syllables, in a panel taller than the fields it belonged to. Nothing about
what a card can say has changed: the same questions, the same answers,
read in a glance instead of a scroll.

**Where the line is too narrow for the words, the values shorten.** On a
phone the choices read *sg. pl. N/A* and *m. f. n.* — the same
abbreviations the card lists have always used to name a form — and go back
to the full words as soon as there is room for them.

**And a gender set by mistake can be taken off again.** Anything the
language does not insist on now starts its line with *not set*, which
there was previously no way back to.

## 0.189 — 19 September 2026

**The card's group tags now show the tags a card wears anyway.** A card
fills `{{noun}}` by saying it is a noun, and `{{word}}` by being a single
word, without anybody ticking anything — and that list used to leave both
out, on the grounds that a tick for either would do nothing. True, and the
wrong conclusion: it meant reading a list of the blanks your card fills
that did not have the commonest two in it.

They are listed now, grouped together above the tags you keep, with the
ones this card actually fills marked and each saying how many words are
behind it. They are flat rather than ticked, because there is nothing on
those rows to answer — what changes them is the kind of word, further up
the screen.

**And a card can no longer be given an ID that a kind of word already
answers to.** A card ID, a group tag, a kind of word and `{{word}}` all go
between braces, so they are one namespace — but only the first two were
checked. Calling a card `noun` left `{{noun}}` pulling that one card *and*
every noun. The editor refuses it now and says why, the same way it
refuses a name another card or group already holds. Cards written before
the rule are untouched.

**One number, counted once.** How many words are behind a blank was worked
out in two places, each reading half the answer — how many cards *say*
they are a noun, and how many *tag* themselves with the word. A name can
be both. They are one count now, taken the way the question itself takes
it.

## 0.188 — 19 September 2026

**A group tag can be taken off every card.** Until now a teacher could name
a group, tick cards into it and rename it, but never get rid of one: a tag
typed in a hurry, or a group that stopped being useful, sat in the list on
every card for good, and the only way to empty it was to open each card in
it and untick.

The bin is beside the pencil on the group's own row while a card is being
edited, which is where the pencil is for the same reason — a group nobody
wants any more is only visible from a card that is in it. It appears only
on a group that cards actually fill; on a name a sentence leaves and
nothing fills there is nothing to take off anybody.

It asks once, and what it asks is what it costs rather than whether you are
sure: how many cards lose the tag, and that they lose nothing else — not
their words, not their recordings, and not a day of anybody's progress. And
the half nobody would think of, which is the half that ticking the group
back onto one card does not undo: the sentences that leave a blank of that
name go on asking for it, with no word to put in the hole until something
fills it again.

Which is why it says *take it off every card* rather than *delete*. A tag
is not a thing the app keeps a list of — it exists exactly while some card
carries it or some sentence asks for it — so taking it off the last card
that filled it makes the name disappear only when no sentence is still
writing it. Nothing rewrites a sentence here: a teacher taking a group off
their words has said nothing about the sentences that use it.


## 0.187 — 19 September 2026

**New card now asks which of the three kinds you are making, before the
editor opens.** Word or phrase, sentence, or conversation — each with a
line saying what it is — and what comes up is a screen for making that
one: named for it, laid out for it, and asking nothing further about it.

It was the first field *inside* the editor, which put you in a screen for
making a card and then asked what sort of card it was going to be. The
three are not variations on one form. A conversation has speakers and
turns where a word has forms; a sentence has blanks and fills nothing;
each is asked, dealt and filled by a different path. The question belongs
before the door.

Nothing else about the flow changes. Which decks it goes in, and which
language it is in where you teach more than one, are asked as they were.
A card that already exists opens as what it is, as it has since 0.180.

**One line changed with it.** A word with braces typed into it is still
refused, and used to offer two ways out — call it a sentence, or take the
braces out. There is no calling it a sentence any more, so it names the
one that is left and says where the other is: start a new card and pick
Sentence.

## 0.186 — 19 September 2026

**The app's text styles are now listed in Admin → App, drawn at the size
they are drawn at in the app.** The components have been shown there for a
while, so that what exists can be seen rather than remembered; the sizes
they are set in could not be, and "make it bigger" has meant a different
paragraph every time it was asked.

Fifty of them, grouped by the job they do — headings and labels, body text,
numbers and small print, controls, a question and an answer, cards and
lists. Each says what it is and where it turns up, and is shown as itself:
the real class on a real element, at the size it would be on that screen,
with the language being taught laid out in its own face and at its own
scale the way the practice screens lay it out.

Beside each one is the size it actually comes out at, measured off the
specimen rather than copied from the stylesheet — so a named size, a
calculation against a script's scale and a verdict sized off the width of
the phone all answer in pixels. Where the stylesheet writes it differently,
its own words are underneath. The six named sizes it declares are listed
above the lot, each drawn at what it is worth.


## 0.185 — 19 September 2026

**Which decks a card goes in is a section of its own,** directly under
what kind of card it is, rather than a button at the foot of that block
where it read as one more thing about the kind.

**A form block says less and lines up better.** The "The word itself"
heading over each form's own fields is gone — the block above it already
says which form it is — and so is the line under it listing what the card
cannot be saved without. The word, how it is said and its grammar now all
start at the same left edge; they were stepped in from each other, which
is the first thing the eye checks on a form.

The **+** that adds another accepted answer is the height of the field it
adds to and starts where that field starts. It was a twelve-pixel sliver
dropped eight pixels down the side of a forty-eight-pixel box: it read as
something that had slipped, and it was a tap target two letters wide.

And *What is drilled* under each form is now **How this form can be
practiced**, with the paragraph under it about what switching a tick off
does taken away. The two ticks say what they do.

## 0.184 — 18 September 2026

**Three lines in the card editor, said where they are wanted.**

*What is drilled* explains itself above its ticks rather than under them:
that switching one off keeps the form on the card, with its recordings and
whatever progress a student has made on it, and only stops it being asked.
That is what somebody about to switch one off needs to know, and under the
ticks it was an answer to a question already asked.

*Recordings* says what a recording gets you between the heading and the
button — "a recording lets this form be practiced by ear as well as by
sight" — instead of under the button, where it read as a note about what
had just been pressed. Which speeds you can record is no longer said here
at all: it is said on the screen where you choose between them.

And the line telling you to choose the kind of card now rather than later
is gone. The block already says what each kind is and that the answer is
settled when the card is made.

## 0.183 — 18 September 2026

**What kind of word a card is, is now a drop-down that shuts on the
answer.** It was a column of radio rows — Noun, Verb, Adjective,
Preposition, Pronoun, Name, Number, Something else — standing open above
the word itself on every card. That is right while somebody is answering
it, and wrong every other time: on most cards it is answered once and then
read, so eight rows of a decision nobody was making sat between the top of
the screen and the fields they came to fill in.

So it is a button that opens the list. Each answer still carries the line
saying what it gets you — a noun takes the pronouns on its end, a verb gets
its persons and tenses — because that is what the list is for and what a
row of segments could not hold.

**And once one is chosen, it locks.** The answer reads back as a row with a
pencil on the right, exactly as the card's ID does; the pencil opens the
list again. A card that has never been asked says "Not said yet" and opens
on a tap.

## 0.182 — 18 September 2026

**A card no longer needs an ID to be saved.** The ID is the name one card
answers to, so that another card's blank can ask for *that* word —
`{{colour-red}}` rather than any colour. Most cards are never pointed at
that way, and the name is usually wanted later, while you are writing the
sentence that points at them.

Every new card was being made to have one first, so the commonest job on
the screen — write a word, save it — waited on a decision about a card that
did not exist yet, behind a Save button that stayed grey with nothing
saying why. The box is still there, first thing in the Blanks section, and
now says it is optional; a card can be given one whenever it needs one.

What has not changed is the part that was doing real work: a name that
something else already answers to — another card's ID, or a group tag —
still stops the save and says which card has it. Two cards answering to one
`{{x}}` is the one thing an ID is there to prevent.

## 0.181 — 18 September 2026

**A blank sits in the sentence now, not under it.**

0.176 made a blank something you put into a card rather than type. What it
left alone was the words themselves, which went on showing `{{name}}` — so
every blank was on the screen twice: a chip under the field, and the braces
in the middle of your own sentence. Only the chip could be touched, and it
could not be moved to where the blank actually goes.

The blank is a pill in the field now, where it stands:

- **Drag it** anywhere in the sentence, with a finger or a mouse. It moves
  through the words as you go, so what the card will read like is on the
  screen while you decide. It is spaced like a word wherever it lands.
- **Tap the cross on its end** to take it off. It goes from the script, the
  pronunciation and the English together, because a blank in one field and
  not the others is the one thing a sentence cannot be saved with.
- **The bar underneath keeps the half the words cannot say**: the blanks
  your card leaves that *this* field has not got, each one a tap from
  agreeing, and the button for a blank nobody has written yet. A field that
  has the blank no longer carries a chip saying so — you are looking at it.
- **The braces are gone from every screen.** They are still how a card is
  stored and nothing about any card has changed, but nothing asks you to
  read or type them: not the fields, not the card lists, not the sheet you
  choose a blank in, not the filter that narrows the list by one. Type them
  out by hand anyway and they turn into the blank they name as you finish.

## 0.180 — 18 September 2026

**A card keeps the kind it was made as.** There are three kinds — word or
phrase, sentence, and conversation — and the editor asks which while the
card is being written, when nothing has been typed and no answer can lose
anything. From the first save it says what the card is instead of offering
to change it.

Two of the three were already like this. A conversation could never stop
being one: a scene with four turns on it has nowhere to put them. Nor could
a word with a table, because the table is the content and calling the card
a sentence would have thrown it away. What stayed open was the pair that
looked harmless — a word with no table could be called a sentence and back
again — and it is not harmless. A card is what a student's whole record is
attached to and what every other card's blanks are written against, and the
three kinds are asked, dealt and filled in three different ways; a card
that changes kind is a card whose past means something it no longer is.

**If you want the other kind, write another card.** That is the cost, and
it is worth saying plainly: a word you decide should have been a sentence
has to be typed again, and the original deleted if you do not want both.
Nothing you have already written changes, and no card in anybody's deck
moves.

The same rule now holds where the editor cannot be reached, so a device
saving from an old copy of the app can no longer turn a sentence into a
word by saying nothing about it — which it could until today.


## 0.179 — 18 September 2026

**Each part of a card now says for itself what it is drilled as.** The
create and edit screen used to ask that once, in a list at the very bottom
called "What is drilled", naming each part in the editor's own words — "The
main form", "Its attached pronouns". So a teacher who had just filled in a
pronoun table had to scroll past everything else, work out which line meant
the table they were looking at, and scroll back. The question is now asked
under the thing it is about: under the word, under the pronouns on its end,
under a verb's conjugations.

**And it is two questions, because it always was two.** Each of them can be
drilled *on its own* — dealt as a question, what it means, how it is
written, how it sounds — and *inside sentence cards*, lent to the sentences
that leave a blank it fills. A word is usually worth both. A name is worth
only the second: "my name is ____" is worth meeting with Raphael in it, and
"what does Raphael mean" is not a question. Until now one tick answered
both, so keeping a form without asking about it also took it out of every
sentence that could have borrowed it.

Nothing about any card already written has changed. Everything that was
drilled is still drilled in both ways, and anything switched off is still
switched off in both. The separate "Also ask this card on its own" tick in
the Blanks section is gone — it asked the same question in different words,
somewhere else on the screen — and what it said is now the first tick under
the form itself.

**Subsections are easier to tell apart.** Inside a block — the word, the
reference fields beside it, the table on the end of it; the blanks a
sentence leaves, the examples of it filled in, the card's ID, the groups it
is in — the split between one and the next was a single small coloured line
that read as a label on the field under it. Each is now a panel of its own,
named across the top, inside the block it belongs to.

## 0.178 — 18 September 2026

**The filled examples now fold away, and there are all of them.**

*Examples of this card with filled blanks* opens shut on every card, with
the count on its heading: *24 examples*, and a tap to see them. Shut,
because the list is no longer a handful — it is now every sentence the
card is met as, one per word behind each blank, and a card the whole
collection fills would otherwise push the rest of the screen out of sight
before you had asked it anything.

Open, it is all of them. The question you have in front of a blank — is
the right vocabulary behind this, and does every one of these sentences
say something — is a question about the whole list, and the three
examples it used to print could not answer it. The heading beside the
section says the same number, so a card you never open still tells you
what it is worth.

On a card met as more sentences than one screen will draw, the list stops
at a thousand and says so, and says how many there are.

## 0.177 — 18 September 2026

**A sentence can be given a name to be listed under.**

A sentence is saved as the frame you wrote, hole and all, and that is what
every list showed. So a deck of them read as a column of braces — "{{name}}
is heavy" names the shape of the card rather than what it is for, and
telling two of them apart at a glance meant reading past the blank in each.
Nothing was wrong with the cards. They simply had no name of their own.

**What to call it** is now the first thing on a sentence, exactly as it is
on a verb, and it says the same about itself: how the card is listed and
searched, and that nobody is ever asked it — what is practised is the
sentence with its blanks filled in. Leave it blank and nothing changes; the
card is listed as it was.

A named sentence reads as its name in a list, with the sentence itself
underneath. Its English gives way to the name, as a verb's does: the name is
what the card is about now. It is searched by it too, so a sentence you
called *saying where you live* is found under that.

## 0.176 — 18 September 2026

**A card is a sentence because you said so, and only a sentence can have a
blank in it.**

The editor has always asked what kind of card you are writing — a word, a
sentence, or a conversation — and then thrown the answer away. It worked the
answer out again from your words every time you opened the card: braces in
the text meant a sentence, and nothing else did. So a sentence you had typed
out but not yet put a blank into came back as a word, and a blank typed into
a word turned it into a sentence whether you meant that or not.

Your answer is kept now. A sentence stays a sentence while you write it,
before its first blank and after its last one goes.

And the other half of the same rule: **a blank belongs in a sentence, so a
word carrying one is refused rather than quietly renamed.** The card says
which blanks are the problem and names both ways out — call it a sentence,
or take the braces out — because those are opposite intentions with the same
symptom and only you know which it was.

That matters most on a card with a table. A blank typed into a verb used to
reopen it as a sentence, put its table away, and tell you every box in it
would be dropped the next time you saved. That cannot happen now.

**Nothing you have written changes.** A card with a blank in it was a
sentence before this and is one still; it simply writes the answer down the
next time you save it. Nothing needs converting and nothing needs checking.

**And a blank is put into a sentence rather than typed into it.**

Under each of a sentence's three fields there is now a bar: a chip for every
blank the card has, and a **Blank** button for one it has not. A chip on the
field that already has it reads as a fact; a chip on a field that has not is
one tap from putting it there. That is the whole of keeping the three fields
in step, which the app has been telling you off for getting wrong since
blanks existed.

**Drag a chip and the field opens up underneath it** — your sentence as its
words, with a target in each gap. Drop the blank where it goes, or pick up
one that is already in the sentence and move it. It is spaced like a word
either way: one space each side, none left hanging, and never two.

**The Blank button opens a sheet of every blank your language has** — any
word at all, each kind of word, each group tag, and each card by the ID it
answers to. Each one says what would stand in the hole and how many words
are behind it today, so you can see before you write it whether the blank
has anything to fill it. Type a name nobody has used and it is offered as a
new group tag.

## 0.175 — 18 September 2026

**Every card now has an ID you choose, and a sentence can ask for one card
by it.**

Until now a word was borrowed by a sentence through a name you ticked on
both — "Raphael fills `{{name}}`" — which is the right answer when the hole
takes any of a set of words, and no answer at all when you want that one
word in it. So a card now carries an ID of its own, typed by you when you
write it: put `{{colour-red}}` in a sentence and the card called
`colour-red` is what goes in the hole.

It is asked for in the Blanks section, under *The card's ID*, and it has to
be free: while you type, the app checks it against every other card's ID
and every group tag anybody has written, and says which card has it when
one does. Nothing is said when the name is free — the field simply turns
green — and the tick beside it shuts the box, because an ID is written once
and read a hundred times. The pencil opens it again, which is how a card
you come back to arrives.

A new card is not saved without one. A card written before this release has
none, so opening an old card to fix a recording is not a demand to name it
— but a name that is already taken stops a save whatever the card's age.

**The blanks you tick are now called group tags, which is what they always
were.**

*Using this card to fill a blank* is *The card's group tags*, with the same
list in it: tick the groups this card belongs to, and it fills the blank
each group is named after. Nothing about your cards changed — every tick
you have made still means what it meant.

**And renaming either one asks what should follow it.**

Rename an ID, or a group tag from the pencil on its row, and the app asks
one question: change it everywhere, or only here. *Everywhere* rewrites the
name in every card that writes it — the braces in every field, of every
form, of every turn — and retags every card in the group. *Only here*
leaves them alone, which for an ID means the old sentences go on asking for
a name nothing answers to, and for a tag means this card leaves the group
for one of the new name. Both are real answers, so neither is the default,
and the toast afterwards says how many other cards the new name went into.

## 0.174 — 18 September 2026

**A card with blanks in it now shows five filled examples, under a heading
of their own.**

The Blanks section of the card screen already filled the card in and
showed it — three sentences, sitting at the top of *Blanks in this card*
with nothing saying what they were. They are their own subsection now,
*Examples of this card with filled blanks*, and there are up to five of
them: the card as a student will actually meet it, with every blank
standing as one of the words really behind it.

Each example is the whole card and not a line of it — the sentence in the
script, how it is said, and what it means — in a numbered list, ruled
between its rows, and nothing else on the line. Five rather than three
because the list is for reading down: five askings of one frame is where
you see how much the card varies, and whether the words dropping into it
are the ones you meant.

A card whose blank has no word behind it says so in a line instead, which
is the same answer it always gave.

## 0.173 — 18 September 2026

**"Weak skills" now answers for itself.**

The line beside it is gone. On the days there is nothing going wrong the
button is simply dimmed, and pressing it says so: *There is no weak skill
to fix right now*, at the foot of the screen, gone a moment later.

That is the difference between a caption and an answer. "Nothing slipping
just now" sat there every one of those days, explaining a button nobody
had reached for yet; the same sentence said the instant somebody presses
the button is the one they were actually asking for. And a dimmed button
that does nothing at all when you press it teaches you nothing — you are
left guessing whether the app is broken or you are.

Nothing else about the button has changed: when something is slipping it
is live, and pressing it deals the session it always did.

## 0.172 — 17 September 2026

**The home screen opens on how far you have got.**

It used to open on a number: how many cards were ready, with four more
lines around it explaining how a session is put together, how much was
slipping, how many words were waiting their turn and how many cards were
sitting out for want of a field. All of it was true and none of it was
what you came to the screen for, and on the days it all showed at once
the button you actually wanted was somewhere near the bottom.

All five lines are gone. In their place, above Start session, is your
climb: a ring of how much of your collection is learnt, and a band beside
it showing where your cards are on the ladder — one block per level, in
the same colours the Progress tab uses, so a collection you have just
joined is one flat colour and one you are nearly through is mostly green.
Under it, in words, how many cards are learnt out of how many you hold.

Nothing about what a session deals has changed. The counts that came off
the screen are all still in Progress, which is the tab for them.

*Weak skills* still sits under Start session and still says "nothing
slipping just now" on the days there is nothing to fix — that is the one
day the line is worth reading. On every other day the button is simply
live, and pressing it is the point.

## 0.171 — 17 September 2026

**In "Match the pairs", two forms of the same card now say which is which.**

A card's forms are practised on their own, so two of them can turn up in
one grid — the masculine and the feminine, the singular and its plural.
When that happened there was no way to finish the question honestly: the
two mean the same thing, however differently the two English tiles happen
to be worded, so which meaning went with which word was a coin toss, and
half of a correct answer came back marked wrong.

Those tiles now carry their own grammar — *sg. m.*, *pl.* — in small print
under the word, **and under the meaning**, which is the half that actually
settles it: naming the word without naming its English leaves the pairing
exactly as unguessable as it was.

Only those tiles. A word with nothing in the grid to be confused with stays
bare, because a grid of five labelled words is a reading exercise about
labels rather than a question about the words. Nothing is said either where
saying it would not help: two forms whose tags read alike are not told apart
by them, and a language that declares no grammar — Huế — has nothing to say.
## 0.170 — 17 September 2026

**Practising a lot no longer stops you learning anything new.**

If you sat down many times a day, the app quietly stopped working. The
same handful of words came round every session, no word ever counted as
learnt, and no new word ever arrived — for as long as you kept it up. The
harder you practised, the more firmly it held.

Here is what was happening. Every word carries a gap: the time the app
waits before asking you again, which grows each time you get it right and
is how it decides you have learnt something. Answering a word *before* it
was due used to reset that gap's clock to the moment you answered. So if
you came back every twenty minutes, the wait started again every twenty
minutes and never actually ran. The gap could never grow past about three
days, and a word needs four to count as recognised — so nothing was ever
recognised, and the ten-word queue the app uses to pace new material never
emptied.

Now an early answer is counted, and leaves the word exactly where it was.
It still comes back when it was always going to, and it grows then. Answer
a word early as often as you like: it costs nothing and it no longer
blocks anything.

A simulated learner practising thirty times a day met ten words in a
fortnight before this and never a word more. The same learner now meets
forty-one, with gaps stretching out to three weeks. Somebody sitting down
once or twice a day was never caught by this and will see no change.

**And a session reaches for what you have not just done.** Once nothing is
actually due, the app deals the words nearest to coming round — which, on
your tenth sitting of the day, was the same words as on your ninth. A word
you answered in the last couple of hours now gives way to one you did not,
so a run of sessions works through what you are learning instead of
circling the same nine cards. Anything genuinely due still comes first, and
a card you marked as high priority still leads.

One thing this release does not change: a word you keep getting *wrong*
still goes back to the start each time, however early the attempt. If you
drill one word hundreds of times a day, the occasional slip will still hold
it back. Worth a look on its own if it bites.

## 0.169 — 17 September 2026

**Match the pairs can be started from either column.**

In the matching grid, a pair had to begin with a word on the left: tapping
a meaning on the right did nothing until a word was picked up first.
Nothing on the screen said so, and a learner reading down the meanings —
which is what you do when you are looking for the one you recognise — had
to cross to the other side before their tap counted for anything.

Now a tap on either side picks that tile up, and a tap on the far side
completes the pair. Word then meaning, or meaning then word: the same
pair, made either way round, marked the same. A tile you have picked up is
outlined on whichever side it sits, tapping it again puts it down, and
tapping a meaning that is already spoken for still frees it — only now it
stays in your hand, so it can be given straight to another word.

## 0.168 — 17 September 2026

**Weak skills: a session made only of what you keep getting wrong.**

There is a new button on the home screen, under Start session. Tap it and
you get a session built from nothing but the questions that have been
going wrong, worst first — the ones you have missed twice running lead,
then anything you missed once in its last couple of outings. Beside the
button is how much is slipping, so you can see whether it is worth a
sitting before you open one; on a day when nothing is going wrong it says
so and the button is dim.

The important part is that it picks *questions*, not cards. The app has
always tracked each way of asking a word separately — reading it is not
the same skill as writing it from its meaning — so a word that keeps
failing when you have to write it is drilled on writing it, and not on the
reading you have never once got wrong. That is why the button says skills.

Everything else about a session still holds: nothing is asked above the
level you have reached, nothing needs a recording your device doesn't
have, and no one word is the whole sitting. One rule is deliberately off —
a normal session is refused if the cards in it can only be asked one way,
and this one is not, because the single thing you keep failing is a
session worth having.

This was already possible, in the sense that anyone could open Build a
session, remember which cards had gone badly, tick them by hand and choose
Fix mistakes. Anyone who could do that did not need the feature.

## 0.167 — 17 September 2026

**Open a level on the ladder and each card says how far it has got.**

Learning → Progress → the ladder: tap a level and you get the cards on it,
sorted into paused, learning and not started. That says whether a card has
been begun. It does not say how far it has come — so a word one question
away from moving up and a word that was opened this morning sat side by
side and looked the same.

Each card now carries a small bar with a percentage: how much of what that
level needs is behind it. It fills as you practise and reaches a hundred at
exactly the moment the level opens the one above — the same "3 of 8" the
card's own screen already showed, said as a proportion so a list of them
can be read at a glance.

Two places deliberately have no bar. **Cards** holds every card at once, on
every level, where one card's 40% and another's would be forty per cent of
different climbs. **Learnt** is cards with nothing left to open, where every
bar would be full.

## 0.166 — 17 September 2026

**Cards you mark high priority now actually turn up — all of them.**

A student reported marking several cards and then not seeing them in their
practice. They were right, and there were three separate ways it could
happen.

The first, and the one most people would hit: a session takes a fixed
number of cards, worked out from how long it is and what a card costs to
ask. That is about five cards where each card carries a second form, nine
where it does not. Marking cards did not change that number, so anyone who
marked more than a handful got the first five or so and a different five
each sitting — against a screen that had just promised each one was in
their next session. A session now grows to hold everything you asked for.
Mark three cards and nothing changes; mark twelve and the session is a few
questions longer and has all twelve in it. A session with nothing marked
is exactly the size it always was.

The second: a card can vanish from your material for reasons that are
nobody's decision — a deck detached and reattached, a spell off a course, a
record the server could not read that minute. When that happens the app
sets your work aside and puts it back when the card returns. It was setting
aside the schedules and dropping the mark, so cards you had asked for came
home no longer asked for, silently. The mark now goes in the drawer with
everything else.

The third is the other direction, and would have shown as a card you had
*let go of* stubbornly leading every session: clearing a mark records when
you cleared it, which is what lets your other device know your change of
mind is the newer word. A course refresh — every forty-five seconds — was
throwing that away, so the next sync handed back the old yes and the card
came back marked.

Underneath all of it, the check that was supposed to be watching this only
ever asked whether a session had started, not whether the marked card was
in it. It asks the real question now.

## 0.165 — 17 September 2026

**Three fixes from problems learners reported.**

**A "Match the pairs" question can no longer contain the same thing twice.**
If two cards ended up in one grid reading the same — the same word, or the
same English — the question had no right answer: nobody can tell two
identical tiles apart, so a correct pairing was as likely to be marked
wrong as right. Worse, the grid could not be finished at all, because
pairing a word with one of the look-alike tiles lit up both and tapping the
other undid the pairing you had just made. Both learners who hit it gave up
and pressed "I don't know".

There was a guard against this, and it was in the wrong place: it read
cards as the teacher wrote them, while what reaches a tile has been cut
down to one accepted spelling and one meaning. A card meaning "Everything
is good / All good" and a card meaning "All good" were two different cards
to that guard and one tile twice to a learner. The check now happens last,
where the tiles are final, and a spare takes the place of anything left
out so the question stays the size it was.

The grid also holds its pairings by *where* a tile is rather than by what
it says, so it stays answerable even if a look-alike ever gets through
again.

**Typing some of the harakat correctly is no longer marked wrong.** Type no
harakat at all and your answer was accepted; type one of three correctly
and it was refused — so every step towards the full spelling made your
answer worse until the last one. A mark you type still has to be right; a
mark you leave off is forgiven, whether you left off all of them or some.
This is what the app's own stated rule always said. The same fix applies to
Hebrew niqqud.

## 0.164 — 17 September 2026

**The card list narrows by a blank, from either side of it.**

Teaching → Cards could already show you the words that fill a blank. It
could not show you the cards that *leave* one — so "what is going on with
{{name}}?" had half an answer: here are the names, and you work out for
yourself which sentences ask for one.

The filter is now called **Blanks** and asks which side a card is on: it
leaves one, it fills one, or it fills none. Tick a blank and you get that
side of it; switch sides with the tick still set and you get the other. The
two are never the same card, because a card with a hole in it fills
nothing.

Each blank in the list says what it is worth on both sides — *left by 3
cards · filled by 12 cards* — which is where two problems become visible
before you go looking for them: a blank with sentences and nothing to fill
them is a card that cannot be practised, and a blank with words and no
sentence is vocabulary nobody has written a use for.

The filter used to be called *Variables*, which is the word the code uses
and was the last place in the app still saying it out loud.

## 0.163 — 17 September 2026

**A misspelt answer now shows you which letter.**

Type a word in the language's own script, get one letter wrong, and the app
said "Not quite" and printed the right word underneath. That is true, and it
leaves you to find the difference yourself — which, on a script you are still
reading letter by letter, is most of the work and the part you are least able
to do.

Now the letter is pointed at. What you wrote comes back with the letters that
do not belong marked, and the answer underneath comes back with the letters
you left out marked. Both, because they are not the same thing: write the
wrong letter and it shows on both sides; leave a letter out and there is
nothing wrong with anything you typed — the only place to show it is the
answer.

It is deliberately quiet in two cases:

- **A word that was right in its letters** and marked down for its harakat,
  its tones or its niqqud has nothing highlighted. The line that already says
  so is the one that should say it, and a red letter under it would be the app
  arguing with itself.
- **A word with nothing of the answer in it** is not highlighted either. That
  is a word you did not know rather than one you misspelt, and colouring all
  of it adds nothing.

It works in every language the app teaches, and what counts as a letter is
each language's own rule — the same one its marking uses, so the highlight and
the verdict can never disagree.

## 0.162 — 17 September 2026

**"Blanks in this card" now shows the blanks in this card.**

0.161 made it a tick list of every blank the language knows about, with the
card's own ticked. On a card with one blank in it that was a list of a dozen
rows, eleven of which are not in the card at all — with a checkbox beside
each, under a heading saying these are the blanks in this card. Neither the
heading nor the ticks were true.

It is a readout now. It reads the blanks out of the card's own words and
shows those: the sentences a student will be asked, the holes themselves,
and — when you point at one — the words that will go in it. Nothing in it to
tick, because there is nothing there to decide: a blank is in the card
because it is written in the card.

Putting one in and taking one out is done where it lives, by writing
`{{name}}` into the fields. If a field is short of one the card still will
not save, and the editor still names the field.

The other half, *Using this card to fill a blank*, is unchanged: what a card
fills is nowhere in its words, so it stays the list where you say so.

## 0.161 — 17 September 2026

**Nothing in the Blanks section is behind a button any more.**

0.160 put the blanks a card *fills* on the screen as a list, and left the
blanks a card *leaves* behind a "+ Blank" button that opened a menu of the
same names. Two lists of blank names under two headings, one of them hidden,
read as the same control in two places — and they are not: one writes a hole
into this card's words, the other says this card stands in another card's
hole.

*Blanks in this card* is now a box and a list too, the same shape as the half
below it: type a new blank name at the top, and below it every blank you
could leave, with this card's ticked. The two lists are side by side, so the
headings can do the telling apart.

**And a blank can be taken out again.** Ticking one writes `{{name}}` into
every field at once, which is what it always did. Unticking now takes it out
of every field at once — which you could only do before by deleting the
braces by hand from all three fields, one of which runs the other way, and a
card left with them in two fields and not the third cannot be saved. Putting
a blank in stopped being typing two releases ago; taking one out has now
caught up.

The two lists are deliberately not identical: kinds of word (`{{noun}}`,
`{{verb}}`, `{{word}}`) are offered as holes to leave, because "{{noun}} is
heavy" is a real sentence to write, and are not offered as blanks to fill,
because a card fills `{{noun}}` by saying it is a noun.

## 0.160 — 17 September 2026

**Saying which blanks a card fills is a list you can see.**

0.159 let one card fill several blanks, and put the naming behind a button:
you opened a menu, read a list, and the box for naming a blank nobody had
named yet was at the bottom of it. Naming the first blank of a kind is the
one thing on that screen you cannot do by choosing off a list, so it was the
one thing hardest to reach — and a list you have to open to see is a list you
answer without reading.

*Using this card to fill a blank* is now a box and a list, both on the
screen. Type a new blank name at the top; below it is every blank anybody has
written, with this card's ticked. Tick one to fill it, untick it to stop.

**And kinds of word are no longer on that list.** A card fills `{{noun}}` by
saying it is a noun, and `{{word}}` by being a word — so those ticks never
did anything, and there was a row for every kind of word your language
declares, burying the handful of blanks anybody had actually written. The
list is the blank names somebody wrote, and the card says what it fills by
being what it is in one line underneath.

## 0.159 — 17 September 2026

**A card with a blank in it now shows what a student will really see.**

Writing "My name is {{name}}" meant trusting that the hole would be filled
with the right sort of word. The editor showed three example sentences, and
showed them in English only — which on a card written in Arabic is a preview
of everything except the Arabic. Each example is now three lines: the
sentence in the script, how it is said, and what it means, filled from the
words you actually have.

**And pointing at a blank says which words will go in it.** A blank used to
be a name on a chip and nothing more, so "is the right vocabulary behind
this?" could only be answered by leaving the card and reading the list.
Hover one — or tap it on a phone, or reach it with the keyboard — and it
lists the words that will fill it, each in the script, in how it is said and
in what it means. Eight of them, then a count, because `{{word}}` is filled
by every word you have.

**The Blanks section is now two named halves.** It was doing two opposite
jobs in one block, and showing only the half that applied: *Blanks in this
card* is the holes this card leaves, and *Using this card to fill a blank*
is the names this card answers to when another card leaves one. On a card
that leaves a blank of its own, the second half now says why it fills none
instead of simply not being there.

**A card can fill more than one blank.** A word is a name and a greeting as
soon as you write a second sentence about it, and until now saying so took a
second card carrying the same word — the same word to learn twice, with two
sets of recordings and two schedules. One card can now answer to as many
names as you like: add them one at a time, change any of them by choosing
again, and take one off with the × beside it. Nothing you have already
written changes, and a card that fills one name goes on filling exactly that
one.

## 0.158 — 17 September 2026

**A copied report shows the card again.**

The export in 0.157 was meant to put each report next to the card it is
about. For most of the cards actually on the site it printed the heading, a
revision number, and nothing else — no word, no meaning, no alternates. The
one part of a report that saves you opening the card was blank.

Cards written before the app stored a word and its alternates as one list
are still on the site in the older shape, and the export was the only thing
reading them that did not know about it. It now reads them the way the rest
of the app does. Nothing about the cards changed, and nothing needs
re-exporting beyond pressing Copy again.

**A copied export now opens by asking for a plan, not for fixes.** Pasting
one used to read as a job to start, and what came back was a pile of
changes nobody had agreed to. The first thing in the text is now a short
instruction: read them all, come back with a plain-language list of what
would change and what is not worth doing, and wait to be told to go.

## 0.157 — 16 September 2026

**Reported problems can be copied out of Admin in one go.**

Learners have always been able to flag a question from the answer screen,
and what they send has always landed in Admin. Getting it back out again
was the part that did not exist: you could read the reports one at a time
on screen, and that was all. Anyone who wanted to sit down and work through
them somewhere else had to copy them out by hand.

Admin → Flags now has Copy. It takes every report on the list, or only the
ones you have ticked, or a single one from its own row, and puts them on
the clipboard as plain text — each report with the card it is about, as
that card stands right now. Paste it wherever you like.

Reports also carry more than they used to, because most of what makes one
actionable was being thrown away at the door:

- **What the learner actually typed**, character for character. "It marked
  my answer wrong" cannot be settled without it, and a trailing space is
  exactly the sort of thing nobody thinks to mention.
- **How the app marked it** — right, nearly right, wrong, skipped, or the
  answer shown. A card flagged after being marked *right* is a different
  problem from one flagged after being marked wrong, and the two used to
  read identically.
- **Which course and deck the card came from**, because a bad card is
  usually one of a bad batch.
- **Which build of the app they were on.**

Reports sent before this release carry what they always carried. The export
says so rather than leaving those lines looking empty.

**Backups now include reported problems**, which were the one thing on the
site a backup did not hold. A site rebuilt from a file came back with no
record of anything anyone had reported and not yet fixed, and nothing said
so. Clearing the site offers them as a part of their own: clearing the
cards no longer quietly takes the list of what was wrong with them.

## 0.156 — 16 September 2026

**A session already under way now notices the connection going.**

The app holds back questions that play a recording you have not downloaded,
so you are never handed one you cannot answer. That was true when a session
was built and not while one was running. Start a session on wifi, walk into
a tunnel, and the questions already queued would still ask for recordings
that never arrived — a silent player and a note saying the recording is not
on this device, on a question you could only skip.

Now the rest of the queue is re-checked the moment the connection goes, and
again the moment the app finishes working out which recordings it holds,
which closes a narrow gap where a session started very quickly after
opening the app offline could be built before that answer arrived.

Two things it deliberately does not do. A recording that *is* on your device
is never taken away, so downloading a course before you travel still means
losing nothing. And coming back online does not push questions back into a
session you are halfway through; they come round in the next one.

If nothing in the session can be asked any more, it ends and says so,
rather than running out a queue that was cut short.

## 0.155 — 16 September 2026

**One wrong answer no longer shuts the levels above a word.**

Getting a single question wrong used to close every level above it on that
word. Fail one reading question and the writing practice on that word
disappeared until you had put the reading right — the card said *Paused*,
which was accurate and a very hair trigger. One bad answer, on one
question, on one word.

Now it takes two misses running on the same question: wrong, seen again a
few minutes later, wrong again, with nothing right in between. A single
miss changes nothing about the ladder. Getting it right at the second
attempt clears the slate entirely.

**Nothing about how a miss is scheduled has changed.** The question still
comes back in about ten minutes, the word still loses a little ground, and
the gap before you next see it still halves. The only thing that changed is
whether the levels above shut while you put it right.

One exception, at the top level only. Writing a word from its meaning
alone asks that everything under it still holds a four-day gap, and every
miss halves the gap. So the forgiveness is for the *miss*, not for the
shrinking: keep missing a word and its gap eventually falls under four
days, at which point the top level closes on merit rather than on the
strike count. The lower levels have no such bar and always get the full
two misses.

## 0.154 — 16 September 2026

**New words now arrive about twice as fast, and you learn more of them.**

How many new words you met used to be decided by three rules at once:
three a session, nothing while ten words were mid-learning, and nothing at
all while forty were still settling. Between them they let a diligent
learner meet about one new word every four days. They also meant the same
hour of work was worth wildly different amounts depending on how you broke
it up — ten short sittings in an evening were thirty new words where one
long sitting was three.

One rule replaces all three: **a new word is earned by learning one.** Two
pools decide it. At most ten words you cannot yet recognise, and at most
sixty on the go altogether. A word leaves the first pool as soon as you can
recognise it — not when you have finished with it — and carries on being
practised without holding the door shut behind it.

Nothing is counted in sessions or in days any more, so how long you sit and
how often you sit no longer change how much new material you are given.
What changes it is learning the words you have.

Measured against the old rules over a hundred and eighty simulated days of
one session a day:

| | before | now |
|---|---|---|
| words met | 34 | 65 |
| words learnt properly | 26 | 41 |

**And when nothing new is arriving, the app now says why.** A line on the
home screen names how many words are waiting and explains that they come as
the ones you are learning settle. Before, it simply stopped, which reads as
the app having run out.

Sessions are unchanged: still short, still overdue words first.

## 0.153 — 16 September 2026

**The Numbers screen has moved, to Teaching → Cards.** It was behind a
button on a deck; it is now the **#** in the toolbar at the top of the card
list, beside the search box. Last release put it on a deck because that is
where the cards went, and that had it backwards: the words a language
builds its numbers out of are a fact about the language, not about one
deck, and the same eleven Vietnamese words serve every deck you ever write
in it. Filling them in twice for two decks was work nobody should have
been asked to do.

So the screen now shows every number card you have in that language,
whatever deck each one is in, and saving writes them to your collection
rather than into a deck. Putting them in front of students is the step
every other new card takes: select them in the card list and add them to a
deck. If you teach more than one language that builds its numbers, the
button asks which first.

Nothing about the numbers themselves changed — the same boxes, the same
reach, the same sample of what a student will be asked. Cards written by
the old screen are exactly where they were, decks included.

**A fix on the way past: the button was invisible.** It asked for an icon
the set had never had, and an icon nothing knows how to draw is drawn as
nothing — so the control was there, worked, and could not be seen. There
is now a test that fails if any screen asks for an icon that does not
exist.

## 0.152 — 16 September 2026

**Numbers are now built rather than memorised.** A student who knows
*forty* and *seven* should be able to be asked *forty-seven*, and until now
that was a third card somebody had to write. It is now something the app
makes up.

**For teachers: one screen instead of fifty-five cards.** Open a deck and
there is a Numbers section with a *Fill these in* button. Behind it is a
grid of the words your language builds its numbers out of, in groups —
nought to ten, the teens, the tens, the hundreds, the thousands, the
millions. Fill in as many as you want and save.

How many boxes there are is the language's answer, not ours. Palestinian
Arabic and Hebrew ask for fifty-five, because their hundreds and thousands
fuse with the unit in front of them and cannot be built — خمسمية is not
خمسة and مية said one after the other. Huế Vietnamese asks for fourteen,
because it is regular: *năm trăm* really is *five* and *hundred*, so the
only extra boxes are the words that change in company — *năm* is five and
*mười lăm* is fifteen, *một* is one and *hai mươi mốt* is twenty-one.

Above the grid is how far the deck reaches: *numbers up to 9,999 can be
made*, which stretch of the number line is ready and which is still
waiting, and which words are in the way. Under that is a dozen numbers
written out exactly as a student will see them, so you can check the
wording before anybody is asked. It moves as you type.

Every word is yours. The app supplies only the rule for joining them, so
the dialect is the one you teach. Anything the rule gets wrong you can
override by writing that number out as a card of its own — a card for a
whole number always beats one the app built. Each box is an ordinary
number card underneath, so you can record it, edit it and see a student's
progress on it like any other. **Clearing a box does not delete anything**:
the card keeps its recordings and everybody's progress, and deleting it
from the deck's card list is how you get rid of it.

**For students: a Practise numbers button, on the home screen.** It says
how far it can go, and it asks three ways — read the number and write the
figures, see the figures and write it out, see the figures and pick it from
four. The wrong answers are numbers worth confusing with the right one, so
74 stands beside 47 rather than a book and a house.

It ramps. It opens where you left off and widens as answers come back
right, from single digits up to seven figures over a few sittings, and
steps back a notch when one goes wrong. It never asks for a number your
deck cannot build, so a deck with only the units is a practice that counts
to ten and stops.

The numbers themselves are not cards and never become any — they are made
up for the sitting and thrown away. What a right answer moves is the
*words* that stood in the number: reading 1,525 correctly counts as reading
the words for one thousand, five hundred, five and twenty, on the same
terms a sentence has credited the words in it since 0.142. So numbers keep
coming round in your ordinary sessions without a single extra card being
scheduled.

Hebrew counts in the feminine, which is what reading a number aloud
actually uses, and keeps the masculine on the card for standing beside a
noun — except in front of *thousand*, where the masculine is correct and is
what you get.

One thing supplied rather than asked for: Huế's *lẻ*, the word that marks
an empty place in *một trăm lẻ năm*, is a box beside zero, so it is your
typing like everything else.

## 0.151 — 16 September 2026

**There is always something to practise.**

Until now a card had to be *due* before you could practise it, and that
turned the app's own pacing into silence. Ten cards in four minutes, then
seven minutes with nothing on offer while they came back round, four times
over — and then, after about forty-five minutes on a new course, nothing at
all until the next day, with twenty cards of your course still untouched and
out of reach. Someone who had caught up got the same silence for the
opposite reason.

Being due now decides what a session *leads with*, not whether you are
allowed one. Open the app whenever you like and there is a session waiting:
overdue cards first, then whatever is nearest to coming round.

**Practising early counts, in proportion to how long you actually waited.**
This is what makes the above safe rather than merely generous. Before, the
app pushed a card further out by multiplying its existing gap without
looking at when you last saw it — so drilling a month-long card ten minutes
after the last time would have thrown it a month and a half into the future
on the strength of a ten-minute memory. Now:

- Answer on the day it asks for, or later — exactly as before. Nothing
  about a normal session changes.
- Answer halfway through the gap — it still grows, by less.
- Answer minutes after the last time — it stays where it is, and your
  answer is still counted.
- Get it wrong — counts in full, whenever you were. Forgetting is news.

So an evening of extra practice can no longer empty your next month.

**New cards still arrive at the same pace.** Three a session, and none at
all while you already have a lot on the go. Extra practice means more of
what you hold, not more new words — that limit is there so you do not bury
yourself, and it has not moved.

**The home screen stops contradicting itself.** At the wall it used to say
"20 cards ready to practice" above a button that answered "nothing ready to
practice yet", and the line written to explain the wait could never appear.
The number now means what the next session will actually deal, the button
always works, and when nothing is due it says so and tells you when the next
card is due.

**And the summary at the end says which kind of session it was** — whether
you got through work that was waiting, or practised ahead and moved very
little. Practising ahead is welcome; it is not the same as making headway,
and the app should not imply that it is.

**Offline, the app now tells you about recordings you haven't got.** They
are the reason a journey can be a quieter session than you expected:
questions that play a sound you have not downloaded are held back. The home
screen says how many, while you are offline, and points at the button that
fetches them.

## 0.150 — 16 September 2026

**A fix to 0.149's own fix.** Last release said you would no longer be
asked to listen to a recording your phone hasn't got. Half of that was
true: the app knew the card wasn't fully practisable, and then went ahead
and asked the silent question anyway. It is now held back in both kinds of
session — the one the app deals you and the one you build yourself — and
there are tests that fail if it comes back.

## 0.149 — 16 September 2026

This one is about the app working when your phone has no signal — which is
what it was built to do, and did, right up to the edges. An audit of every
place a connection is involved found the middle sound and the edges
online-only, with nothing on screen telling you which was which.

**The app now knows when it is offline, and says so.** Before, everything
that went wrong looked the same: the dot in the corner turned red and the
line beside it said "Offline — will retry" whether the network was gone,
your passphrase had been refused, or your collection had grown too big to
send. Two of those never fix themselves, and you were being told once a
minute that they would. The line now says which it is — and being offline
says where your work is, because that is the actual question: it is on this
device, and it is safe.

**Your courses are still there when you open the app offline.** Your cards
always were, but the courses they came from were fetched afresh every
launch — so with no connection you got an error where your course list
should be, the deck tiles you practise from were missing, and a teacher
opening the app was shown an empty screen. All of it is kept on the device
now. As a side effect the app also stops re-downloading every deck and
every card on every launch: it asks what has changed, and usually the
answer is nothing.

**The app stops calling home while there is nothing to call.** It used to
retry every forty-five seconds for as long as it was open, which achieved
nothing and cost battery. It now waits for the connection to come back,
which it is told about, and picks up from there.

**You are no longer asked to listen to a recording you don't have.** A
listening question whose sound had never been downloaded was still put to
you offline, with a silent player and a note saying the clip wasn't on this
device — a question you could only skip. Those questions are now held back
until the recording is here or you are back online, and the rest of the
card is drilled as usual. Account settings says how many recordings are
still to download, and the button there fetches them.

**A problem you report offline actually gets reported.** It used to be sent
once and, if that failed, quietly dropped — while the app told you it had
been noted. It is now kept and sent when you are back online.

**And a card a teacher writes offline is no longer lost.** Writing a card
with no connection meant losing it at the moment you pressed Save. The
editor now says you are offline before you start typing, the card is kept
on the device, and it goes up when the connection returns. Recordings still
need a connection, and the editor says so.

**Smaller things.** Setting up for the first time genuinely needs a
connection, and the first screen used to say the opposite; it now says what
it means, and the error you get there is written for someone who has not
started yet. The app warns you as your collection approaches the limit of
what this device can hold, not only the limit of what can be sent. A list
of already-uploaded recordings that only ever grew is now kept to the ones
still in use. And on a phone, the app offers once to be added to your home
screen — on iPhones that is what stops the browser clearing everything
after a week away.

## 0.148 — 16 September 2026

Everything in this release is about one thing: your progress being kept.
An audit of every path it travels — from pressing Continue to the copy on
the server and back to a second device — found fifteen ways it could be
lost or quietly undone. All fifteen are dealt with, and each now has a test
that fails if it comes back.

The common fault behind most of them: the app read *"nothing here"* as
*"nothing to keep"*. A refresh that listed fewer cards, a copy the server
could not read, a schedule with nothing in it — each was taken as an
instruction rather than as something unknown.

**Sync can no longer be locked out for good.** If the stored copy on the
server was ever damaged — a machine losing power mid-write was enough — the
server reported it as "never synced", every device's next upload was
refused, and it stayed refused for ever behind a bare "Sync failed". From
that moment nothing you did was backed up and nothing said so. Now: every
write is flushed to disk and the copy behind it is kept, so a damaged copy
is recovered from the one before it; if nothing is readable the app says
what happened and offers to send what it has, rather than failing in a
loop.

**A course that lists fewer cards no longer destroys your work on the
ones missing.** Cards do go missing for reasons nobody decided — a deck
detached to be reorganised, a student taken off a course by mistake, one
record the server could not read. Any of those used to wipe your progress
on every card in question, on every device, permanently. Now the card goes
but its work is set aside, and the moment the card comes back the work
comes back with it. Work nobody claims ages out on the same two-week
schedule as deleted cards.

**Reset scheduling sticks.** Resetting a card sent it back to the
beginning and the next sync, seconds later, put it back exactly where it
had been — with or without a second device. A reset is now dated, the date
travels, and nothing older than it is treated as progress.

**A card you asked for stays asked for.** Marking a card for next session
was dropped as soon as another device merely answered a question about it.

**Turns in a conversation are named.** Deleting one turn used to hand every
turn below it the schedule of the turn above — on every device.

**The last thing you did before closing the app is saved.** Saves are
batched a fraction of a second apart, and nothing wrote them out when you
closed the tab, backgrounded the app, or when the app reloaded itself to
install an update. That last answer can no longer slip through the gap.

**Two tabs no longer overwrite each other.** Each held its own copy of
everything and wrote it whole, so whichever saved last won and the other
tab's answers were gone. They now read each other's writes.

**A device that cannot save says so, and keeps trying.** When storage is
full or blocked it used to show one message and then fail silently for the
rest of the session, with the screen showing progress that was going
nowhere. It now retries, and the warning stays up until a save succeeds.

**The size limit is honest, and arrives early.** Over the limit, sync used
to fail with "Sync failed" and no way back. The limit is now measured the
way the server measures it, a warning arrives well before you reach it, and
the refusal says what it is.

**And the server will no longer let anything wipe your collection.** A
request that would replace everything with nothing is refused unless it is
plainly meant — deleting your cards yourself still works.

## 0.147 — 16 September 2026

- **The words in a sentence now get credit for answering it.** A sentence
  card is a frame with blanks that your own vocabulary fills — "the
  {{noun}} is {{adjective}}" — and until now only the sentence was marked.
  The noun and the adjective standing in it got nothing, so you could write
  a word correctly a dozen times inside sentences and the app went on
  believing you had never produced it.

  Answer a sentence correctly and every word that stood in it is credited,
  on the exact form that was shown: where an adjective agreed with the noun
  beside it, it is the feminine or the plural that gets the credit, not the
  word it came from.

  Three limits, so this does not quietly run ahead of what you have shown:

  - **Only a right answer counts.** A wrong one says something in the
    sentence was wrong without saying which part, so it counts against
    none of the words in it. A matching grid knows which word you
    mismatched; a sentence does not.
  - **A word's own schedule moves only if it was already due.** Being
    mentioned in a sentence is not a reason to push a word further out
    than it had earned, which is the same rule a word dealt into a grid to
    fill it out has always followed.
  - **A sentence keeps a review up to date; it cannot open a new rung.**
    An exercise a word has never been asked on its own is left alone. The
    top of the ladder is writing a word from its meaning with nothing on
    the screen to go on, and inside a sentence there is a whole sentence on
    the screen.

  Names and other cards you marked as not practised on their own are
  unaffected: they have no schedule to credit, and the sentence has always
  kept its own record of which of them it has been asked with.

## 0.146 — 16 September 2026

Nothing on any screen changes in this release. It is the last item of the
audit: the two parts of the app that decide what you practise and what you
have learnt are now testable, and are tested.

- **No change to how anything works.** The marking of an answer and the
  dealing of a session do exactly what they did yesterday, on purpose —
  every rule was moved as it stood and the whole check suite ran green at
  each step. What is different is that both can now be asked what they do
  without opening the app, and 48 new tests ask them.

- **Why it was worth a release of its own.** The bugs the audit found were
  in exactly these two places, and every one of them was green. Marking an
  answer was a function tangled up with the buttons on the screen, so the
  only thing watching the one path that writes your progress was a single
  answered question in a browser test. A mark filed against the wrong form
  — the wrong spelling of a card that accepts two, the wrong turn of a
  conversation — would have passed every check the project had.

## 0.145 — 16 September 2026

An audit of cards, scheduling and progress found work being lost in five
places. Every one of them is fixed here, and none of them was anybody's
fault twice: the way a card is stored changed a release ago, five readers
were still reading the old way, and every test was written in the old shape
so the whole suite agreed with them.

- **Editing a card no longer empties it.** Opening a card saved since the
  last release showed an empty first box where its word should be, with
  Save greyed out; opening an older one showed the word it had *before* its
  last edit, and saving put that back — losing the word's recordings, its
  number and gender, and whether it was switched off. Cards opened since
  the last release and re-saved may have lost their word that way; the word
  a student has is the one to go by.

  Two spellings of one thing keep their own number and gender through an
  edit now as well. مبسوط from a man and مبسوطة from a woman are one card
  with two right answers, and opening it used to give both of them whatever
  the first one said.

- **A teacher saving anything no longer resets their students.** New
  material is checked for every forty-five seconds, and each check was
  wiping two things the student had earned: their progress on **every turn
  of every conversation**, and each sentence card's record of which words it
  has already been filled with. Both are kept now. Progress on the forms of
  a word was always kept; this is the rest of it.

- **A word with two accepted spellings keeps its second schedule.** Each
  spelling is practised in its own right, and the second one's schedule was
  thrown away every time the app opened, after every sync and on every
  import — so an evening's work on it was gone by morning and the card read
  as never asked.

- **Fixing a typo in a verb's table no longer shuffles progress between
  its boxes.** A box of a table was the one part of a card with no name of
  its own, so on a student's device it was known by its position — and
  editing one box moved it to the end of the list, handing every box below
  it the schedule of its neighbour. Every box has a name now. Nothing a
  student has done is lost in the change: an unfamiliar name is matched back
  by position, which is the same way forms were named a few releases ago.

- **"This was too easy" now moves the level it says it does.** On a card
  with a blank in it, or one accepting two spellings, it read the ladder off
  the question rather than off the card — so it marked an exercise the card
  can never be asked, and the level the learner was actually on stayed shut
  while the message said it had opened.

Smaller things in the same area:

- **Build a session now follows the same rules a dealt session does.** A
  form the teacher keeps on a card for a student to read rather than be
  drilled on was asked there, and a verb's later tenses were dealt before
  its present was known. Both are as they should be. It also judged a card
  by the wrong language for anyone studying two.

- **"Reset scheduling" now resets scheduling.** It reported success and
  changed nothing at all.

- **A backup now contains a conversation's recordings.** They were never
  in one, and nothing said so — the count in the backup agreed with itself.

- **A card that does not fit says what was left out.** A thirteenth turn, a
  fifth speaker, a thirteenth recording: all of these were quietly dropped
  and the save said "Saved". It now names what did not fit.

- **Words, phrases, sentences and conversations are all practised again.**
  A setting from a removed screen could still be hiding one of the four
  entirely, on a device that had switched it off long ago, with nothing
  anywhere to say so. It is dropped like the other retired settings.

- **A noun and a preposition can be told apart after saving.** Prepositions
  written before the app asked what kind of word a card is opened as nouns
  and could not be corrected, which from two releases ago meant they filled
  blanks meant for nouns.

- **Two under-the-floor ones.** New cards were let in slightly too freely
  during the fifteen minutes after you say you cannot play sound. And a box
  of a table left pointing at a form that has been deleted is dropped when
  the card is saved, as it always was, but the warning above the table now
  counts it.

## 0.144 — 16 September 2026

- **You can ask for a card.** Open any card under Cards and there is a
  *Mark as high priority* button at the foot of it. A card you mark counts
  as waiting however far off its next review was: it is in the number on the
  home screen straight away, it opens your very next session, and it stays
  in every session until you tap the button again to clear it. The card list
  shows a star on the ones you have marked, so you can see at a glance which
  they are.

  Nothing underneath it moves. What you have learnt about the card, and when
  it would have come round on its own, are both still there when you take
  the mark off. It works on the cards your teacher sent you as well as your
  own — what you want to practise is your business, not theirs — and it
  survives your teacher editing the card.

- **A question you get wrong no longer comes back beside itself.** It still
  comes back, and it is still the same question, because the point of asking
  again is to test the thing that went wrong. What has changed is where it
  goes: it now goes through the same spacing rule the rest of the session
  was built with, so it never lands next to another question about the same
  card. Miss both questions about one word and you used to finish the
  session being asked about that word twice in a row; now the two are spread
  out like everything else.

- **And the same card no longer turns up twice running.** When the session
  could not both change the word and change the kind of question, it used to
  keep the word and change the question — so you got the same card twice in
  a row, asked two ways. It keeps the question and changes the word instead.
  Two words in a row asked the same way is barely noticeable; the same word
  twice running is the thing everybody notices.

## 0.143 — 15 September 2026

- **Settings no longer asks how practice should work.** The Advanced panel
  is gone, and with it the six controls over how a session is built —
  exercises per form, exercise types in play, exercises per session, new
  cards per session, grouping similar cards, order within a session — the
  row of marking leniencies beside them, and the hints switch above them.
  The app decides all of it now. Anything you had set is dropped rather
  than quietly kept, so every device is on the same footing.

  Settings keeps what is genuinely yours: which language you are learning,
  theme, the on-screen keys, and how loud the answer sounds are.

- **Fewer repeats of the same word in a session.** Two of the old defaults
  were the reason the same handful of cards kept coming round, and neither
  is a default any more. Each form is asked two ways in a sitting rather
  than three, so an ordinary session is nine words instead of six; and a
  card may bring two of its forms rather than four, so a session of verbs
  is five words rather than two words asked eighteen times between them.
  Similar cards are no longer gathered into the same session, which used to
  reach past what was actually due to find a shared root or a shared tag.

  Nothing about the scheduling changed — what is due is still what is due,
  and every form is still learnt in its own right. A session simply spends
  its eighteen questions on more of them.

- **A hint stays closed until you ask for it.** It always could be opened
  by hand, and there was a setting that opened it on every question
  instead. That setting was a way to learn less without being told: on the
  two questions where the nudge spells out the answer another way, having
  it up by default meant climbing to the top of the ladder without once
  writing the word from its meaning alone.

- **Two settings that could not show you their own value.** "Exercises per
  session" and "New cards per session" printed the words
  `{settings.sessionSize}` and `{settings.newPerSession}` where the number
  should have been. Both controls are gone, which is one way to fix it.

## 0.142 — 16 September 2026

- **A fourth flag: "This was too easy".** The flag menu on a question now
  offers it third, with the line *By flagging this exercise as too easy,
  we'll automatically graduate this card to the next level* — and it does.
  Choosing it and pressing Send moves the form that was asked — the word,
  or the one cell of a table the question was about — up one level of its
  ladder on the spot: every exercise on the level it is standing on is
  counted as learnt, so the next level opens from the next session. Its
  other forms keep their own places. A form already on the top level is
  counted as mastered instead, and the message under the button says which
  happened.

  The answer you gave to that question is not marked against you: if you
  got it wrong and then said it was too easy, the too-easy wins. Nothing is
  sent to the teacher — this one is your own shortcut, not a report — so it
  needs no account and does not appear in the teacher's list of flags. In
  a trial of a teacher's own card it does nothing, like everything else
  there.

## 0.141 — 16 September 2026

- **In a sentence, an adjective agrees with the noun beside it.** A blank
  filled by an adjective now picks the form its noun calls for: كتاب كبير,
  سيارة كبيرة, معلمين كبار — and كتب كبيرة, because a plural of things
  takes the feminine singular, which is what the person-or-thing question
  on nouns (added last release) is for. A number does the same by gender:
  ثلاثة كتب, ثلاث سيارات. The form is read off the adjective's own table,
  so a card with an empty cell is simply not asked in a sentence that needs
  that cell, rather than being asked with the wrong form.

  Which noun it agrees with is the first other blank in the sentence — the
  same rule a verb's own sentence has always followed — so "{{noun}}
  {{adjective}}" needs nothing said.

  One consequence: an adjective or number card lends only its own word
  into a blank, and its other forms are reached by agreement rather than
  by turn. So which sentence a given asking lands on will move for those
  cards. Nothing is lost by that; it is written down because it looks like
  a change the first time somebody notices.

  A verb standing in a sentence card still cannot agree: nothing on a
  sentence card says which tense, so its forms go on taking turns as they
  did. A verb's own sentence, written on the verb card, goes on working.

## 0.140 — 16 September 2026

- **Each kind of word gets the editor its grammar wants.** The editor asks
  what kind of word a card is, and until now only three answers changed
  anything. In Palestinian Arabic every answer now does something:

  - **Noun** — as before, plus one new question: **a person or a thing**
    (animals count as things). It is there because the next release needs
    it: a plural of things takes the feminine singular adjective, a plural
    of people the plural.
  - **Verb** — as before. Any extra form the card carries is no longer
    asked its number and gender.
  - **Adjective** — a one-row table of its own: **feminine** and
    **plural**, each practised in its own right once the word is known. No
    number or gender on the word, because the table is its number and
    gender. No *Add a form*: a second spelling is an accepted answer, as
    on a verb.
  - **Preposition** — the pronouns on its end, as before, minus number and
    gender.
  - **Pronoun** — the word with number and gender. No table.
  - **Name** — the word with gender **and number**. Number stays because
    the verb beside it in a sentence reads both to choose between *he* and
    *she*.
  - **Number** — the word (the masculine form), then one cell:
    **feminine**. You type whichever form the noun's gender calls for —
    ثلاثة in the word, ثلاث in the cell — and the app only ever picks by
    the noun's gender, so the reversed agreement of three to ten is your
    typing, not a rule it has to know.
  - **Something else** — the word only. No grammar, no table.

  Hebrew gets the same, except an adjective's table has three cells
  (feminine, masculine plural, feminine plural). Huế changes nothing: it
  lays out neither table, so an adjective there stays a plain word, as a
  noun does.

  A card written before this keeps everything it has. Hiding a field does
  not erase what was typed into it; a preposition saved earlier with a
  gender still shows it in lists. A saved card with a table opens on that
  table, whichever it is.

- **Housekeeping underneath: a language declares its tables by name.** Two
  tables used to be built into the app by name, and a third would have been
  a third special case everywhere the two were told apart. A language now
  declares as many as it has, and each table says what its cells wait on
  (the row above, as a verb's do; or the word itself, as pronouns do) and
  whether every form carries one or the card does. The drilling rules did
  not change — which rule applies is read off the table.

  One small wording change on the way: in *What is drilled*, the line for a
  word's pronouns is now "Its attached pronouns".

## 0.139 — 15 September 2026

- **A sentence is now a kind of card you can make, and the words you have
  already written fill it in.** Write "the {{noun}} is {{adjective}}" once
  and it is asked as every noun and adjective you have, a different pair
  each time, rather than being one sentence somebody learns whole.

  The card editor asks what kind of card it is — a word, a sentence, or a
  conversation — and a sentence gets its own editor: the sentence, the
  blanks in it, and what each blank will be filled with. Nothing about
  parts of speech or tables, because a sentence is not a word.

  A card with a blank in it already opens as one, so the sentences you have
  written are already there. Nothing is stored saying "sentence": the
  blanks are in the words themselves, so a card that has one is a sentence
  and a card that loses its last one is a phrase again.

- **A blank named after a kind of word is filled by the words of that
  kind.** `{{noun}}` takes every card you have called a noun, `{{verb}}`
  every verb, and so on through whatever the language declares. Nothing has
  to be written on those cards: they answered the question when you said
  what they were.

  Until now a blank had to be named on both sides — a blank called `name`,
  and every card that fills it carrying the word "name" — which is filing
  rather than teaching. That still works and is still the way to make a
  narrow blank of your own. It is no longer the only way.

- **Every form of a word can fill a blank, not only the word itself.** A
  plural stands in a sentence, and so does one cell of a verb's table. Each
  stands on its own progress: a form only turns up in a sentence a student
  is far enough along to answer, exactly as the word itself always did.

- **A sentence can ask for a verb.** `{{verb}}` used to mean one thing only
  — a verb card's own place in its own sentence — so a sentence card could
  name every kind of word its language has except the one a sentence most
  needs. It still means the card's own place on a verb card's own sentence,
  and means "any verb" everywhere else.

  One limit worth stating: a blank is filled from the words the student
  already has. A sentence in a lesson whose nouns the student has not been
  given yet is not asked until they have been, and the editor says so
  rather than leaving you to find out.

- **A card with a blank in it no longer fills anybody else's.** That was
  always the stated rule and there was one way round it: a card that both
  had a blank and named one it filled went on standing in other cards'
  sentences, which puts a sentence inside a sentence. If you have a card
  doing that, it stops.

## 0.138 — 15 September 2026

- **Housekeeping: a card is now simply the list of forms it holds.** Nothing
  looks or behaves differently, and nothing you have written changes.

  A card has always been one word together with the alternates it carries —
  a plural, a feminine, a cell of a verb's table, a word with a pronoun on
  its end — and every one of those is a thing to learn in its own right,
  with its own recordings, its own pronunciation and its own place on the
  ladder. Until now the card's own word was kept apart from the rest: the
  word was the card, and the alternates sat in a list beside it. That is two
  shapes for one kind of thing, so every fact about a form had to be
  written twice, and the two kept drifting apart. An alternate had no name
  of its own for three releases. A form kept without being asked about
  needed a second, separate answer for the card's own word. A cell of a
  pronoun table had to invent a way of saying "I belong to the card's own
  word".

  One list now, the card's own word first. Every form is the same kind of
  thing, so anything added to forms from here on is added once. Your cards
  are read into the new shape the moment the app opens them, and each keeps
  its recordings, its progress and everything the teacher wrote.

  This is the last of the groundwork. Sentence cards come next, and after
  them blanks that can be filled by any form of a word.

- **A conversation's read-through and put-it-in-order questions are asked of
  the scene's own title.** Part of the same change, and worth saying because
  it is the one place where the new shape had to answer a question the old
  one answered by accident. Nothing about practising a conversation changes.

## 0.137 — 15 September 2026

- **A card now says what kind of word it is, and the teacher is the one who
  says it.** Noun, verb, adjective, preposition, pronoun, name, number, or
  something else — asked once, in the block at the top of the editor, from a
  list the language itself declares.

  It replaces a question about the app's own machinery. The editor used to
  ask which *table* a word laid its forms out in — *Just this word*, *A
  verb*, *Attached pronouns* — and then work out what the card was by
  looking at which table happened to have something in it. That guess is
  what let a saved word with pronouns on its end open as a verb and lose
  them on the next save.

  What follows from the answer is the table: a verb is offered its persons
  and tenses, a noun and a preposition the pronouns that go on their end,
  and everything else is the word and whatever forms you write. A card
  written before this is shown what it looks like — a card with a verb's
  table reads as a verb — and you can say otherwise before saving.

  Nothing about how a card is drilled changes. This is the first of three
  steps: sentence cards come next, and after them blanks that can be filled
  by any form of a word.

## 0.136 — 15 September 2026

- **Housekeeping: there is now one way to ask what forms a card has.**
  Nothing looks or behaves differently. A card is its own word plus the
  alternates it carries — a plural, a feminine, a cell of a verb's table —
  and until now the code joined those two together by hand in around thirty
  places, each written slightly differently. They are all one question now,
  asked in one place.

  This is the groundwork for the work planned next: teachers naming what a
  card is, sentence cards, and blanks that can be filled by any form of a
  word. Each of those has to walk a card's forms, and it is far safer to do
  that through one door than thirty.

## 0.135 — 15 September 2026

- **Fixed: the *What is drilled* section was missing from every card that
  needed no decision.** It was hidden on any card with only one part —
  which is every ordinary word, and every card at the moment it is
  created. So the section shipped in 0.134 appeared on none of the cards a
  teacher opens first, and looked as though it had never arrived.

  It is now on every card. On a plain word it is one line saying the word
  is asked about, which is worth saying and is the only place anybody
  would look to change it.

## 0.134 — 15 September 2026

- **A card can now keep a form without being asked about it.** The editor
  has a *What is drilled* section listing the parts of the card — its word,
  each further form, the pronouns on the end of each of them, the
  conjugations — all ticked, and any of them can be unticked.

  An unticked part stays on the card and is still shown. Its recordings are
  kept, and so is whatever progress a student has already made on it: it is
  simply never asked about, and ticking it again takes up where it left
  off. Until now the only way to stop a form being drilled was to delete
  it, which threw all of that away — so a conjugation table written out for
  a class to read cost twenty-one questions a day or nothing at all.

  The section is not shown on a card with only one part, which is the
  ordinary word: there is nothing there to choose between.

  Two of the ticks take something with them, because the app would
  otherwise be offering a choice that does nothing. A verb whose word is
  one of the boxes in its own table is one thing, so the two go together;
  and the pronouns on the end of a form go off with that form, since they
  are only ever asked once the form itself is known.

## 0.133 — 15 September 2026

- **The card editor is four editors underneath — word, verb, attached
  pronouns, conversation — over one shared draft.** Nothing looks or
  behaves differently: the screen is the same screen, checked against a
  snapshot of it at every step. It was one large screen handling all four
  kinds at once, and the four editor bugs fixed in 0.131 were all the same
  bug — one screen keeping four shapes in its head. Each editor now shows
  only the parts that belong to it.

  One small change, accepted on purpose: when a *new* card is switched
  between word, verb and attached pronouns, anything typed stays, but an
  open pop-up — the keypad, a grammar panel — closes.

## 0.132 — 15 September 2026

- **Fixed: a saved word with attached pronouns opened as a verb, and saving
  it dropped the pronouns.** On Arabic and Hebrew the editor put the
  dictionary form into any card that had a box in a table — and a pronoun
  box is a box in a table. So the card opened on the verb table with its
  pronouns "put aside", the choice of table was hidden because the card was
  already an attached-pronoun card, and Save wrote the verb table and threw
  the pronouns away. Only a verb is treated as one now, and the app's own
  checks reopen a saved attached-pronoun card so this cannot come back.

## 0.131 — 15 September 2026

- **Every form of a word now carries its own table of attached pronouns.**
  The table used to hang off the card: one row of *my*, *your*, *his* for
  the whole thing. But the plural takes the same endings — *my books*,
  *your books* — so a single table said the plural's pronouns were the
  singular's, and 0.130 took **Add a form** away for want of anywhere to
  put them.

  A form is now a word plus its own table underneath it. **Add a form** is
  back, and what it adds is the whole thing: another word, and the eight
  pronouns on the end of that word. Removing a form takes its table with
  it. The two kinds of grammar then sit at visibly different levels — what
  the word is, on the form; whose it is, in the columns.

- **A word's pronouns wait on that word, rather than on the card.** *My
  book* is a form of *book*, and meeting the two together is meeting a word
  you have not learnt in a shape you cannot read — so each table opens once
  the form it hangs off has been read a few times. Its own form: the
  plural's eight wait for the plural.

- **And once a word can be written from its meaning, its pronouns are asked
  one exercise a level** instead of every exercise they support. Eight
  boxes per form, each differing from the word by an ending learnt once,
  was a fortnight of questions about something already known. The ladder is
  unchanged and nothing is skipped — every rung is still climbed, once
  rather than two or three times. A lapse on the word puts its pronouns
  back on the full ladder, and no progress is lost either way.

- **Fixed: a verb's table reached a student as a heap of loose forms.**
  Where each cell sat — which tense, which person — was dropped on the way
  from the teacher's card to the learner's device, which is what every part
  of a table is read from. So no row opened before another, the form a
  dictionary lists was drilled twice over, and a sentence with a verb in it
  never agreed with what filled it. Tables now arrive intact.

- **Fixed: inserting a form shifted everyone's progress down a place.** A
  student's work on a card's forms was matched to the teacher's by
  position, so a form added above an existing one handed the second's
  schedule to the first — silently, on every device holding the card. Forms
  now carry a name of their own and keep their work wherever they are moved
  to.

## 0.130 — 15 September 2026

- **A word that takes a pronoun on its end is no longer offered a loose
  form beside its table**, the way a verb already was not.

  The plural looked like the reason to keep it — *book*, *books* — but the
  plural takes the same endings, *my books*, *your books*. So it is not one
  more form: it is a second table, and dropping it in here would have given
  you a plural stripped of the endings that made the card worth having.
  There was nothing else a loose form could have been.

  That also takes the redundancy with it. Every loose form asks for its own
  gender and number, which is how one is told from another — but the boxes
  in the table are told apart by the column they sit in, and already say so.
  With nothing loose left, there is nothing left asking twice.

  A form the card already carries stays on screen, because it is saved
  either way and hiding it would read as having lost it. **Duplicate**, on a
  block already there, is untouched: it is a way out for somebody who has
  one rather than an invitation to everybody who has not.

## 0.129 — 14 September 2026

- **"Learn more" now has something in it whatever was asked.** The box
  showed whichever field the exercise offers as a hint *during* the
  question — a different thing, and the exercises that offer none were left
  with no box at all. **Choose the meaning** is the plainest case: it puts
  up the word and then its meaning, and ended with nothing to add, though
  how it is pronounced was exactly the thing nobody had said.

  Where an exercise names a hint, that is still what is shown. Where it
  names none, the box shows the field neither the question nor the answer
  used — which is the one thing left worth knowing. **Choose the word**,
  **Which word is missing?**, **Match each word to its meaning** and the
  listening questions all gain one the same way.

- **Two lines in Progress say what they mean more plainly.** The ladder is
  *"Where your cards are on the learning ladder. A card moves up a level
  when the previous level is mastered."*, and the decks are *"How you're
  doing on each deck you're studying."*

## 0.128 — 14 September 2026

- **A question two forms of one card could answer now says which it
  wants.** A card's forms are drilled on their own, and two of them can
  mean the same thing: a masculine teacher and a feminine one are both
  *teacher*. Asked to write it in the script, there was no way to know
  which was wanted — and writing the other one was marked wrong for
  knowing the word.

  The instruction carries the form's own grammar in the two cases where the
  question does not already settle it: when **another form of the same card
  is on screen** among the tiles or in the grid, and when **another form
  answers the same prompt**, which is the typed case and the worse one,
  because nothing is up to compare and you find out by being marked wrong.

  It reads *Write in Arabic script · sg. m.*, in whatever the language
  declares — number and gender in Arabic and Hebrew, and nothing at all in
  Huế, which declares neither.

- **And it is said about the card's own form too, not only its others.**
  The tag was shown on sub-forms alone, so of the two forms standing side
  by side the one that got told apart was never the main one — which is as
  easily confused with its feminine as the other way round.

- **A card whose language declares no grammar no longer gets a bare
  separator.** The tag drew its dot and its spacing before asking whether
  there was anything to put after them.

## 0.127 — 14 September 2026

- **A deck's figure counts the levels you have finished, not just the cards
  you have finished.** It was the cards with nothing left to open over all
  of them — so a deck whose every card was three levels up and being asked
  to be written read as **0%**, and stayed there for weeks while the work
  went on. That is the one number on the screen somebody watches to see
  themselves moving, and it was the one that moved last.

  A card contributes its own share of itself now: the levels it has
  finished, over the levels it has material for. A level a card has nothing
  on is not a level it is short of — the ladder passes those straight
  through, so the figure does too. Every card counts the same whatever it
  carries, because a deck of thirty cards is thirty things to learn however
  much each happens to hold.

  What has not changed: it is still rounded down and still held at 99 until
  the last card is in, because a tile reading 100% over a card still to
  learn is the one number here nobody would trust again.

- **And the line under it says "fully learnt".** How many of a deck's cards
  are finished outright is a different fact from how far the deck has got,
  and worth both — but the two were the same number until now, and the word
  that told them apart was missing.

## 0.126 — 14 September 2026

- **"It takes a pronoun on the end" is just "Attached pronouns".** The long
  way round was a sentence where the other two answers are a phrase, and it
  read as the odd one out; the grammar's own name for them is shorter and
  no harder. The table's own heading says the same thing, so a box in it is
  now *English for attached pronouns · me* rather than a line of prose.

- **And a table of one row no longer says it is "taught first".** That line
  says which row opens when, which is worth saying where a verb has three
  of them and names an order a single row is not in. What that one waits on
  is the word itself, and the line under it already says so.

## 0.125 — 14 September 2026

- **A word can carry the pronouns its language attaches to it.** Arabic and
  Hebrew write *my book* as one word, and the same endings carry a
  preposition — عند is *at*, عندي is *I have*. Those are forms of the word
  and things to learn, and there was nowhere to put them: a verb's table
  says who is doing it and when, never who it is about.

  They get a table of their own now — one row, a box per pronoun, each
  practised and scheduled in its own right by the exercises every other form
  gets. It is the same table a verb has, one row deep, which is why nothing
  else had to change to hold it.

- **And the row waits on the word it is built on.** A verb's rows open one
  at a time because the tenses are not as hard as each other. This one opens
  once the card's own word is past the first level, because meeting *my
  book* before *book* is meeting a word you have not learnt in a shape you
  cannot read.

- **What a word lays out is now its own question.** *Verb* was a third
  answer beside *Word or phrase* and *Conversation* for a release, and it
  stopped working the moment there was a second table to offer: four answers
  on a row that already ran off a phone at three, in a list mixing "a
  different shape of card" with "a word with more said about it".

  So the kind of card is a word or a conversation, and underneath it a word
  is asked what its forms are — **just this word**, **a verb**, or **it
  takes a pronoun on the end** — with a line under each saying what it gets
  you. Only where the language lays those out: Huế lays out verbs and
  attaches nothing, and a pack that lays out neither is asked nothing at
  all.

  Nothing about a stored card changed, and nothing new is stored. Which
  table a card has is still read off the boxes it carries, and a saved card
  whose table has anything in it is still told what it is rather than
  offered a change that would throw the table away.

- **A verb's object pronouns are deliberately left out.** *He saw me*, *I
  love you* — those are a third axis, and seven persons across three tenses
  across eight objects is not a table anybody fills in. They belong in a
  phrase that teaches the verb, which is what ticking **Words this teaches**
  is for.

## 0.124 — 14 September 2026

- **A card in two decks is in both of them again.** The deck tiles in
  Progress counted every card under whichever deck happened to carry it
  first, and reported the rest as short of it — so a card you had filed in
  Lesson 1 and again in Review showed up in one of them and was missing from
  the other, with the percentages drawn off the wrong totals.

  A deck reaches the learner's side of the app as a tag on a card, and the
  material arrives deck by deck, so the same card comes down more than once.
  It is built from the first deck that carries it, as it was; what was
  thrown away was every deck after that. They are added now, so a card
  carries every deck that lists it — which the deck tiles, the tag picker
  and what a hand-built session is drawn from all read.

- **And a name borrowed by a deck is no longer counted as one of its
  cards.** A card that fills a blank is in no deck: the server sends it with
  whichever deck's phrase leaves a hole of its name, which is not the same
  as being filed there. Those arrived carrying the borrowing deck's name, so
  a deck of one phrase read as a deck of three. A deck's own list is what
  decides now.

## 0.123 — 14 September 2026

- **A verb can be given a name to be listed under.** Arabic and Hebrew have
  no infinitive, so a verb card is saved as the form a dictionary lists it
  under — the he-past — and that is what every list showed: the script of
  one cell of its table, over that cell's own meaning, *he ate*. Nothing was
  wrong with the card. It simply had no name of its own, so it was listed
  under one of its twenty-one boxes.

  **What to call it** is a field at the top of the verb editor, above the
  first tense, and it says what it is for: how the card is listed and
  searched, and that nobody is ever asked it — the table is what is
  practised. Leave it blank and nothing changes; the card is listed as it
  was, and the field names the box it would otherwise be listed under.

  In a list a named card reads as its name, with the script it is built on
  underneath and the pronunciation under that. The dictionary form's own
  meaning goes, because *he ate* under *to eat* reads as a correction of it.
  The name is drawn in the interface face rather than the taught script's: it
  is whatever was typed, and every size in the app is tuned by eye against
  the script, so Latin left at a script size reads as the louder of the two.

  It is searched, too — a verb listed as *to eat* is found under that.

  Only where the table stands in for the card's own word. Huế cites the bare
  verb, which is a word and not a box, so there the card is named by it and
  no field is offered.

## 0.122 — 14 September 2026

- **The kind of card ran off the side of the screen.** Adding *Verb* beside
  *Word or phrase* and *Conversation* put three options on a track that
  sizes every one of them to the longest label and never wraps — so it came
  to three times the width of *Word or phrase*, which is wider than any
  phone. Two of them fitted; the third is what pushed it over the edge.

  It is on the full-width track now, the one the language picker in a course
  already uses for exactly this reason: the options share the width there
  is, the type steps down with them, and where even that will not fit the
  last one keeps its label whole and takes the next line down, with the
  track wrapping around both so it still reads as one control rather than
  as buttons that came apart.

## 0.121 — 14 September 2026

- **A blank is now filled with a word you have got as far with as the
  question is asking.** A card with a gap in it — *My name is ___*, *I like
  ___* — was filled from every card that could fill it, in the order they
  were written, whatever the learner had met. So *English → script* on a
  frame could ask somebody to write a sentence containing a word they had
  never been shown. That is not a hard question, it is one with no answer,
  and the only thing it taught was that the card was impossible.

  The rule is the plain one: to stand in a question, a word has to be as far
  up its own ladder as the question is. To fill a gap in *what does this
  mean*, it has to be a word that has been met at all; to fill one in *write
  it from its meaning*, it has to be a word that can already be written from
  its meaning. The same sentence twice, which is the point of it.

- **A name that is never practised on its own is read off the card that
  teaches it.** Raphael is in the deck to be borrowed, not to be asked
  about, so it has no progress anywhere to look at and never will. For those
  the card itself remembers: a name may stand one level above the highest it
  has already been seen at, so it comes in at the bottom of the ladder and
  climbs with the sentence that introduces it. Remembered on any answer,
  right or wrong — the question is whether you have seen the word.

- **And a question that cannot be filled is not asked at all.** A frame
  whose every value is still ahead of you waits, rather than being asked
  with something you have never seen. It comes back by itself the moment one
  of them catches up, and it no longer takes up one of the places a session
  keeps for new cards while it waits.

- **A fix underneath it.** A session built by hand drilled the names that
  fill a frame as though they were cards in their own right — pick the deck
  a frame lives in and you were asked what Raphael means, which is the one
  question "practised on its own" is switched off to prevent. A dealt
  session has always known better; the hand-built one never asked.

- **Nothing about the teacher's trial changes.** Trying an exercise out on
  your own card fills it from everything, as it did: a teacher is not
  somebody learning, and their material carries no progress to read.

## 0.120 — 14 September 2026

- **A card is a word or phrase, a verb, or a conversation — three answers to
  one question.** *This is a verb* was a tick sitting under the kind of card,
  so the one question about what a card is was asked in two controls stacked
  on each other: pick a kind, then answer a footnote underneath it. It is the
  third answer now.

  The reasoning it replaces was that a verb is not a third kind of card but a
  word with a table as well. That is true of what is stored, and it is still
  true — nothing saved knows the word *verb*, and a card is one exactly when
  its forms carry a table. It was never true of the question a teacher is
  answering, which is what to write.

- **And it is still asked of a card you wrote weeks ago.** What the tick had
  over the selector above it was that it outlived the choice: a verb is
  usually written as a plain word and given its tenses when the course
  reaches them. So a written card is asked the same question and offered the
  answers still open to it — *Word or phrase* and *Verb*, without the
  *Conversation* it can no longer become. Calling a word a verb still moves
  it into the box a dictionary lists it under, with its recordings, and a
  form the card already had stays on screen either way.

- **A verb with a table is now told what it is, rather than offered a change
  that threw the table away.** Untick *This is a verb* on a saved verb, press
  Save, and every box of it went — the words, their recordings, and whatever
  your students had learnt of them — with nothing on screen having said so.
  A conversation has never been allowed to stop being one, for the same
  reason: the turns are the card. A verb's table is the card in just that
  way, so it is not offered either, and the editor says what it is and how to
  undo it — empty the table and it is a word again.

  On a card you are still writing the table can be put aside, because nothing
  has been saved to lose. There the editor counts what is at stake instead:
  *Its table is put aside — 3 boxes filled in.*

- **And a verb can no longer become a conversation with its table still on
  it.** Choosing one answer now clears the other, so a scene can't be saved
  carrying cells that nothing would ever show again.

## 0.119 — 14 September 2026

- **Three ladder tiles to a row, and never more.** They were sized to wrap
  at whatever a screen allowed, which on a phone is two and on anything
  wider spreads six back into one long line. Six tiles are two tidy rows of
  three, so that is what they are, at the size three of them fit — two only
  on a screen narrower than any phone worth designing for.

- **A level's cards open on a screen of their own.** They used to appear as
  a strip underneath the tiles, which put a list of any length between the
  tiles and everything below them: reading it meant scrolling past the
  tiles, and getting back meant scrolling up to find the one that was open
  and pressing it again. The list is what you pressed the tile for, so it
  gets the window, and Back is the way out — the same way out as every
  other screen in the app.

## 0.118 — 14 September 2026

- **Progress has two sections now: the ladder, and your decks.** What was
  there is the first of them; the second is new.

- **The ladder's tiles say what a level asks, not what number it is.** Six
  of them shared one row, which on a phone is three columns of eight-point
  capitals — a row of numbers with captions too small to read, on the
  screen whose whole job is saying where you are. They are twice the size,
  they wrap rather than squeeze, and each one is named: **What it means**,
  **Which word it is**, **Write it from a cue**, **Write it from its
  meaning** — the same words a card's own screen uses — with the level
  number underneath where it is still worth knowing.

  Each carries a drawing of what it asks: a question mark for what a word
  means, a magnifier for picking it out, a copy for writing what is already
  in front of you, a pen for writing it with nothing to copy. **Learnt**
  gets a badge, a larger mark and a tile of its own colour, because it is
  the one the other five are climbing towards.

- **And a Decks section, one tile per deck you are studying.** A large
  percentage of how much of it is learnt outright — every card in it with
  nothing left to open — with a bar beside it and the count it came from.
  A deck of thirty and a deck of three hundred are not comparable by how
  many cards are left, which is why it is a proportion.

  The figure is rounded down and held at 99% until the last card is in: a
  tile reading 100% over a card still to learn is the one number here
  nobody would trust again. A finished deck reads in the same colour as
  Learnt. What the language switch is showing decides which decks appear,
  like everything else in Learning.

## 0.117 — 14 September 2026

**Variables are now Blanks, and you no longer type them.**

- **A button writes the blank, into every field at once.** A card with a
  gap in it — *My name is ___* — needed <code>{{name}}</code> typed by hand
  into the script, the English and the pronunciation, and getting one of
  them wrong was the error the section spent its longest sentence
  explaining. **+ Blank** writes all three together, so they cannot
  disagree. Everything else here follows from that.

- **Blanks are chosen from a list, never spelled.** The old box was free
  text, and it held the editor's only silent failure: typing *names* where
  every other card says *name* was accepted, saved, and filled nothing for
  ever, with nothing on screen to notice. The list shows the blanks this
  language already uses and what each is worth — how many words fill it,
  how many cards leave it — so a near miss is visible before it is made.
  Naming a new one is still there, for the first of its kind.

- **The section shows the sentences a student will actually be asked.**
  Three of them, filled with the words that exist today. Two paragraphs
  explaining what a variable is have gone: the sentences do it better, and
  a blank with nothing to fill it shows as an empty preview and says so.

- **One job at a time.** A card that leaves a blank and a card that fills
  somebody else's are opposite jobs, and both were shown to everybody. Now
  only the one that applies is on screen.

- **<code>{{word}}</code> is a row in the list, not a paragraph.** It is
  the blank every word in the language fills without being told to, which
  is worth knowing exactly when you are choosing a blank and nowhere else.

- **"Practised on its own" is a tick, under the blank it belongs to.** It
  was a third field standing on its own, asked of every card; it is only
  ever a question for a card that fills a blank.

- **A fix underneath all of it.** The accepted-answer rows read the card
  once when the editor opened and never again — invisible while typing was
  the only thing that ever changed them. It is not any more, so they now
  follow a change made anywhere else; without it the button would have
  written to the card and changed nothing on screen.

## 0.116 — 14 September 2026

- **Which decks a card is in is now a button at the top of the editor.** It
  was the last section on the screen — a heading, a paragraph and a tick
  per deck — so the answer to "where does this card go?" sat several
  hundred pixels below the question, under everything about the card's
  words, and a teacher with twenty decks scrolled past twenty rows to reach
  anything after it. It sits beside what kind of card this is now, because
  both are facts about the card rather than about its words, and this one
  decides whether a student ever sees it.

  The button says where the card is — the deck's own name when it is in
  one, how many when it is in several, **In no deck** when it is in none —
  and opens the same list of ticks, the way the language switch in Learning
  works. Nothing about what is saved changes.

- **A verb's table no longer labels one of its boxes.** The box a
  dictionary lists the verb under carried a gold *· the dictionary form*
  beside its pronoun, which made one row a different width and colour from
  the others and asked a teacher to hold a piece of grammar theory in mind
  while typing. The table is a table. Where it matters — a verb cannot be
  saved without that box — the editor now says **Fill in past · he, plus
  its English**, and only while it is true.

## 0.115 — 14 September 2026

- **A verb is no longer offered a form outside its table.** The verb editor
  carried a quietly-worded **Another way to say it** button where an
  ordinary card is offered "Add a form" — on the grounds that a verb might
  genuinely have a second spelling. Two things were wrong with it. A
  spelling is an accepted answer, written beside the one it is an
  alternative to, and never a form of its own; and a form added here is one
  nothing knows the person or tense of, so it is never gated by its row and
  never agrees with a sentence — exactly the mistake the quieter wording
  was meant to head off. The button is gone. A verb's forms are its table.

- **And pressing it did nothing.** It revealed a section rather than making
  one, and it could only ever be on screen while there was nothing to
  reveal — so the first press changed nothing at all and simply turned the
  button into the "Add a form" it was standing in for.

- **A form a card already has is no longer hidden when it is called a
  verb.** Give a word a second form, then tick "This is a verb", and the
  form vanished from the screen while still being saved with the card — so
  the card carried something its own editor would not show. Everything the
  card holds is on screen, whichever kind of card it is called.

## 0.114 — 14 September 2026

- **Writing an Arabic or Hebrew verb no longer asks for the same word
  twice.** Neither language has an infinitive: a dictionary lists the
  he-past, which is one of the boxes in the verb's own table. The app has
  known that for a while — it is why that box is labelled *the dictionary
  form*, and why the card's own word stops being drilled once the box is
  filled — but the card editor went on showing a separate **The verb**
  block above the table asking for the script, the pronunciation, the
  English and the recordings all over again. Two places holding one word,
  for the teacher to keep in step by hand. Worse, that block was headed
  "Drilled in exercises", which by then was not true.

  On those two languages the block is gone. The dictionary form's box is
  the card: what every list shows, what a search matches, what a tile is
  labelled, and what can be heard. The editor says so under the table, and
  will not save a verb whose dictionary form is blank — naming the box it
  is waiting for rather than leaving Save grey with no reason.

- **A word you later call a verb moves into that box.** Tick "This is a
  verb" on a card written weeks ago and its word lands under *he · past*,
  with its recordings, rather than being left behind in a block that has
  just disappeared — which is also the plainest way to learn what the
  dictionary form is. Untick it and the word is still there. A verb
  written before this opens the same way.

- **Vietnamese is unchanged.** Huế cites the bare verb, which is a word and
  not a box in the table, so there **The verb** is the verb and stays
  exactly where it was.

- **And every box in the table is named.** The English and the
  pronunciation in each cell have always said which row and column they
  belong to; the script box beside them never did, which left the field the
  whole card is now identified by unnamed to a screen reader.

## 0.113 — 14 September 2026

- **A hole in a card no longer shouts over the card.** A card with a gap in
  it — *ismi {{name}}* — is listed the way it was written, braces and all,
  because that is what the card is. But the braces are Latin sitting in the
  middle of the taught script, and every size in the app was set by eye
  against Arabic, which leaves room above its letters for the marks and
  below them for the tails. Latin fills far more of that space, so
  `{{name}}` came out bigger and heavier than the Arabic word beside it. On
  a card with two gaps it took both lines of the tile and pushed the Arabic
  off the end.

  A gap is now sized as the Latin it is — the same correction the meaning
  and the pronunciation under it have always had — and set in the quieter
  grey, because it is the shape of the card rather than a word to read. The
  card's own words are untouched.

  In a language whose script is Latin anyway, the gap is left exactly the
  size of the words either side of it. Nothing about this changes what a
  card says or how it is asked: a gap is still filled in before anybody is
  asked the question.

## 0.112 — 14 September 2026

- **Writing الحمدلله as one word is no longer a mistake.** Where one word
  ends and the next begins is a matter of convention in Arabic rather than
  something you either know or don't: الحمد لله is written joined about as
  often as it is written apart, and so are عبد الله and إن شاء الله. Typed
  joined against a card stored apart, the answer came out one character
  short, which was enough to land it in the near-miss band — "Very close",
  marked wrong, and the word sent round again, with every letter of it
  correct.

  Arabic answers are now compared with the spaces taken out of both sides.
  Nothing else about the marking changes: the same answer gets the same
  verdict it would have got typed with its spaces in, a wrong vowel is
  still a wrong vowel, and letters that are not the word's are still not
  the word's. A near miss is now measured on the letters alone, so a gap
  can neither hide a slip nor be counted as one.

  The rule is one the app already applied to transliteration, where it has
  always held that where the spaces fall is a matter of scheme and not of
  knowing the word. It now says the same about the script that scheme
  transliterates.

- **Vietnamese is deliberately left alone.** Every syllable there is its
  own word, so *cảm ơn* run together is not the same kind of slip and is
  still marked as one.

## 0.111 — 14 September 2026

- **"Restore this backup?" was being asked behind the screen that asked
  it.** Upload a backup file, press Restore, and nothing appeared to
  happen: the question was there, underneath the backup screen, and only
  came into view once you had left that screen — by which point it was a
  question about nothing you could still see. Anyone who pressed Restore
  twice, thinking the first press had missed, met it twice.

  The app draws things in layers, and a confirmation is meant to be the
  top one. It was, within the panel it was drawn in — but that panel is
  itself a layer, and the backup screen opens above the whole panel, so
  the confirmation could never climb past it. The confirmation is now
  drawn at the top of the app rather than inside whichever panel asked,
  which is where the screens themselves are drawn. It sits above
  everything, from every part of the app, as it was always meant to.

- **And Escape now answers the confirmation without also closing the
  screen underneath.** One key used to do both.

## 0.110 — 14 September 2026

- **The language menu opened off the side of the screen on a phone.** It
  hung off the switch that opens it, growing leftwards — and the switch
  sits left of the space tabs, which sit left of the menu button in the
  corner. Between them those take about 184 points off the right-hand side,
  so the menu needed a window 444 points wide before it fitted, and every
  phone in portrait is narrower than that. Somebody learning two languages
  who also teaches had it worst, the third tab pushing it further left
  again.

  It now hangs off the right of the window, where the menu in the corner
  already does, so the two line up. It narrows on a small screen rather
  than running off it, and a long list of languages scrolls inside the
  menu rather than off the bottom.

- **And it closes when you open the menu next to it.** The two sat over
  each other in the corner, because each was waiting for a click to reach
  the window and the other was stopping it.

## 0.109 — 14 September 2026

- **Get a card wrong and you get that same card again, not a different
  one.** A card with a hole in it — *My name is {{name}}* — shows a
  different name each time it comes round, so that all of them are met.
  Which name it showed was decided by how many times the card had been
  asked, and a wrong answer counts as an asking. So missing *My name is
  Sarah* got you *My name is Youssef* a moment later: a sentence nobody
  had taught you, turned up by your own mistake. Miss that and the next
  was a third name. You could learn the word on the card long before you
  could ever finish the card.

  It now turns on getting it right. Miss a question and the same question
  comes back until you answer it, which is what asking again is for.
  Answer them all right and you see exactly the variety you did before.

- **The same fix reaches everything that varies between askings**: which
  phrase a word is shown in, which of a card's accepted spellings it asks
  for, and which of its meanings. All of them moved on when you got the
  card wrong, and none of them does now.

## 0.108 — 14 September 2026

- **Learning two languages? Say which you are working on.** A switch at the
  top of Learning, next to the space tabs, lists the languages you have
  cards in with a tick against each. Everything switched on is what the app
  shows you: your cards, your progress, what is ready to practise, and what
  a session is dealt from. Everything starts ticked.

  It is only there if you are learning more than one. One language is not a
  choice, and a switch offering it would be a question with a single
  answer.

  The button itself is an icon and one word, because it lives in the chrome
  where there is room for nothing more — and that word is the state:
  **All** when every language is on, the language's own mark (**AR**,
  **VI**) when only one is, and how many when it is some of them. The rest
  is in the tooltip.

- **The last language on stays on.** An app with no languages in it is a
  blank screen with no way of telling why, so the row holds and says "the
  only one on" rather than refusing without a word.

- **A language you join later is on from the start.** What is stored is
  which languages are switched *off*, so a course in a third language
  arrives in play rather than hidden by a setting written before it
  existed.

- **Starting a session no longer asks which language.** It used to put a
  screen in the way every single time — this one, both, or not now — and
  the answer held for that session only. The switch is the same question
  asked once and kept, and it answers it for the card list and progress
  as well.

## 0.107 — 14 September 2026

- **Progress is the tiles and the cards behind them, and nothing else.**
  Under them stood every deck as a collapsible section, each with its own
  bar, its own "n of m learnt" and its own copy of every card in it — so a
  card appeared once for each deck it was in, and again under whichever
  tile was open. Three views of the same cards on one screen, and the
  tiles are the one that answers what the screen is for.

  The deck sections are gone. What is left is the six tiles and, when you
  press one, its cards grouped by how they are going.

- **A card's tile says which level it is on** when the list is every card
  at once. Under a level it does not: every card there is on that level,
  and the headings say how each is going.

- **The per-card bars have gone with them**, and so has the fraction they
  drew. It was a mean over every exercise of its interval against three
  weeks, which is not something a learner can act on.

- **The Practice button each deck section carried is gone too.** Building
  a session from chosen cards is what the session builder is for, and it
  can pick a deck along with everything else.

- **A card tile can be reached with a keyboard.** They open a card when
  tapped and had no way in from a keyboard at all; the one tile on this
  screen that did was in the deck sections. They now take focus and open
  on Enter or Space, here and in the Cards tab and the teaching space.

## 0.106 — 14 September 2026

- **Open a level in Progress and its cards come out grouped by how they are
  going.** Every card under a level tile is on that level, so what tells
  them apart is the status: **Paused**, then **Learning**, then **Not
  started**, each headed with how many are in it.

  Paused leads because it is the one that means something slipped, and it
  is usually the shortest run — put it last and a learner with a hundred
  cards waiting on a level would never scroll to the two that had gone
  backwards. The list is sorted into that order before it is paged, so a
  run is never half off the end of a page.

  "Cards" is left ungrouped: those are spread over every level, and a run
  of them would mean nothing. "Learnt" is too, because they are all in the
  same state — a heading naming the whole list says nothing.

## 0.105 — 14 September 2026

- **Progress is the ladder now, and says so in words.** A card climbs four
  levels — what it means, which word it is, writing it from a cue, then
  writing it from its meaning alone — and until now no screen showed that
  anywhere. The Progress tab counted cards as New, Learning, Young and
  Mature, which are facts about how long their intervals happen to be, and
  each card carried a percentage that was the average of those intervals
  against three weeks. A card the app had two levels up and was asking to
  be written could read as a third learnt, because eight of its eleven
  exercises had only just opened.

  Both are gone. The tiles at the top of Progress are now one per level,
  plus the cards with nothing left to open, and each card says which level
  it is on and how it is going there:

  - **Not started** — the level has opened and nothing on it has been
    answered yet.
  - **Learning** — some of it has, and not all of it is solid.
  - **Done** — everything under the next level is solid enough to open it.
  - **Paused** — the level had opened and a slip further down has shut it
    again. Nothing is lost, and the card says what has to come back.

- **A card's own screen lists its levels.** Open a card from Progress or
  from Cards and there is a row per level, with the one being worked on
  marked and a count of how much of what has to hold for the next level
  does. It is the answer to "why am I not being asked to write this yet?",
  which the app had never given anywhere.

- **A level a card has no material for is not shown at all.** A
  conversation has nothing on the second or fourth level; a word with no
  recording and no phrase may have nothing on the third. The ladder passes
  those straight through, so listing them would be pointing at work that
  does not exist.

- **One vocabulary, checked against itself.** A level reads *done* exactly
  when the scheduler opens the one above it — the same test, asked once —
  so what a learner is told and what the app deals from are the same
  answer rather than two that can drift. The young-and-mature counting
  stays where it always was, out of sight, because the limit on new cards
  needs a finer distinction than a person does.

## 0.104 — 14 September 2026

Three more changes to how hard the app makes things, from the same audit
of the levels that 0.103 came out of. The numbers quoted are from
simulations run against the app's own scheduler, one session a day with
three exercises per form.

- **A near miss always moves the interval now.** Nearly right — the right
  letters with the wrong tone, the wrong haraka, one letter out —
  stretched the gap before the next review by a fifth, and a fifth of one
  day rounds back to one day. So did a fifth of two. A learner whose
  mistake was always that same small one answered the same word that way
  every day for ever: the interval never grew, so the exercise was never
  mastered, so the level above it never opened, and nothing on the screen
  said why the writing never arrived. A near miss is now worth at least a
  day more than last time. It still costs the card its ease and is still
  counted as wrong; what it cannot do any more is stand still.

- **New cards keep the places they are given.** Everything due ranks
  together and is shuffled, so a new card admitted by "New cards per
  session" was left to take its chance against every card waiting for
  review, and on any day with a queue behind it fell off the end of the
  session. It now goes to the front. Which cards join it, and the order
  they are asked in, are unchanged.

- **A hint no longer counts as knowing the word.** *English → script* and
  *fill the gap* offer the transliteration as a nudge, which on those two
  questions is the answer spelled out another way: reading it turns the
  hardest question in the app into the one a level below. With Hints set
  to On it was opened on every question by itself, and nothing recorded
  that it had been — so a learner with hints on could climb to the top of
  the ladder having never once written a word from its meaning alone.

  On those two questions the nudge now stays closed until you ask for it,
  and an answer written with it open is marked as a near miss and comes
  round again before the session ends. The screen says so rather than
  doing it quietly. Every other hint is unchanged, and how often each
  exercise was answered with its hint up is now kept.

- **The bar each level asks is written down once.** 0.103 put it on every
  exercise — nine copies of one fact, held in step by a test — and it is
  now a four-line table beside them, read off the level an exercise stands
  on. Nothing behaves differently, and there is no longer anything for two
  exercises on a level to disagree about.

- **What was measured and not changed.** A card counts as *learning* while
  any exercise open to it is unanswered, which includes a level that
  opened this morning — and that is what keeps the ten-card limit full and
  holds a learner to about a card every three days. Passing those over was
  tried and measured: it admitted about five more cards over a hundred and
  twenty days and mastered three fewer, because the session budget does
  not grow with them. The limit is doing its job; a longer session is what
  buys more new cards.

## 0.103 — 14 September 2026

- **Writing a word from a cue now opens as soon as you have recognised it,
  not four days later.** Level 3 — {translit} → script, listen → script,
  listen → tone, choose the reply, put a scene in order — asked that every
  recognition exercise below it first reach a four-day interval. That is
  four right answers each, on the app's fastest possible schedule three
  days, and in practice a week or more per card of nothing but choosing
  between four. New cards kept arriving at the bottom while none of them
  climbed, so the deck grew sideways: a lot of words recognised, none of
  them written.

  It now opens on *graduated* — through the learning steps and in review,
  at whatever interval — which is the bar the matching grid has always
  asked. The reasoning is the grid's, too: level 3 is still cued. The
  pronunciation is on the screen, or the word is in your ear. It asks you
  to spell what you have just been given, which is not the same as
  producing it from memory.

- **Writing it from its meaning alone is unchanged.** Level 4 — English →
  script, fill the gap, phrase heard → script — still waits for every
  exercise below it to be mastered, four days of interval and in review. The
  strict bar now stands in one place: where the screen stops telling you
  what the word is.

- **A slip still closes what is above it.** Graduated is false while a card
  is being relearnt, so getting a word wrong takes the writing away until
  the reading is back — as it always did.

- **Every exercise on a level now names that level's bar.** The bar belongs
  to the level, and the app takes the loosest one any exercise on it
  declares — so the matching grid alone had been setting level 2's rule
  while the two beside it said something stricter and were quietly ignored.
  Nothing behaved differently; it simply read as though it did. A test now
  holds every level to one answer.

## 0.102 — 14 September 2026

- **Start session works again on a deck whose cards accept two spellings.**
  Pressing it did nothing whatever: the screen was right, the count of what
  was ready was right, and the button was dead. Which deck you were
  studying decided it, so the same build was fine on one account and unusable
  on another — and there was nothing on screen to say why.

  A second accepted answer has been practised in its own right since 0.99,
  under a schedule of its own that is written the first time it is answered
  and not before. Everything that reads one already allowed for its not
  being there yet; the part that builds a session did not, and stopped on
  the first card that had one. Nothing was wrong with the cards, and nothing
  about them has been changed to fix it.

## 0.101 — 13 September 2026

- **A language with no infinitive now says which form a dictionary lists,
  and that form is no longer learnt twice.** Arabic has no *to eat*: a
  dictionary lists أكل, which is the he-past and so one of the card's own
  cells. The card's word and that cell were the same word asked, marked
  and scheduled as if they were two things to learn.

  Arabic and Hebrew cite the he-past. The card keeps its word — it is what
  the card shows in every list and what carries the meaning *to eat* — and
  the cell is what is practised. Vietnamese cites nothing, because there
  the bare verb is the card's own word and there is nothing to reconcile;
  nothing about it changes.

- **The cited form is met the day the card is.** It sits in the past,
  which is the second row, so it would otherwise have waited behind the
  whole present tense — leaving a learner holding a card that says *to
  eat* and never showing them the word. The rest of its row still waits
  its turn, and the row still has to be mastered in full before the
  command opens.

- **Left blank, nothing is assumed.** A teacher who has not filled the
  cited cell in has a verb whose word is all there is of it, and it goes
  on being practised as itself.

## 0.100 — 13 September 2026

- **`{{word}}` is filled by every word you teach, with nothing written on
  them.** Every other variable is a name you invent and then write on each
  card that stands in it, which is right for a hole with a particular sort
  of thing in it and wrong for the commonest frame there is. Write *I like
  {{word}}* once and it is met with the whole vocabulary, and a word added
  next month joins in without the frame being touched.

  Only words fill it — not a phrase, not a conversation, and never a card
  with a hole of its own, which dropped into another hole would be a
  sentence with a gap where the point was. A card that already fills a
  variable of yours fills both.

- **The counts at the top of Progress open.** New, Learning, Young and
  Mature, and the total beside them, were plain text, so the only way to
  find out which cards were still new was to read down every deck. Press
  one and its cards appear underneath at the smallest size they come in,
  searchable, each opening the card. Press it again to put them away. A
  count with nothing behind it is dimmed rather than hidden, because the
  number is still the answer to how many there are.

## 0.99 — 13 September 2026

- **A second accepted answer is now practised in its own right.** A card
  accepting two words for one meaning was showing them turn about but
  keeping a single record of how they were going, so knowing one counted
  as knowing both. Each now carries its own progress, comes up on its own
  schedule, and holds the card back until it too is known — the same rule
  a verb's table already follows, where every person and tense stands
  alone.

  It applies to the questions that put one word on the screen: reading it,
  telling it apart, hearing it. Writing the word from its meaning stays one
  question with one record, because either spelling answers it, and
  listening does too, since a recording belongs to the card rather than to
  one of its spellings.

- **Nothing already learnt was disturbed.** The first accepted answer keeps
  the record it had, so every card reads back exactly as it did and two
  devices go on agreeing without being told anything new. A card with one
  answer — almost all of them — is untouched in every particular. A second
  answer simply starts fresh, which is the truth about it: it has never
  been practised on its own before now.

## 0.98 — 13 September 2026

- **A question shows one accepted answer, never all of them.** A card that
  accepts two spellings was putting both up, joined by a slash, wherever
  the word itself was on screen. The matching grid was the worst of it —
  both spellings on one tile and both meanings on another, so the longest
  tile in the grid was the answer, given away by its shape rather than by
  what it meant.

  Now every question that shows the word shows one, rotated so that both
  are met, one at a time. That covers the grid's two columns, the word
  above a question, and the four words or meanings a question offers to
  choose between, including the three wrong ones drawn from other cards.

- **What is accepted has not moved.** Asked to write the word in the
  script, every accepted spelling is still right — that is what a second
  accepted answer is for. The rule now has a name in the language table
  and a test that holds it against every exercise there is, so a type
  added later cannot quietly pick the wrong side of it.

## 0.97 — 13 September 2026

- **"English for this row" is gone. Each form's meaning is typed on the
  form.** The box wrote a whole row from one word — *ate* giving *I ate*,
  *she ate* — which saved typing and produced wrong English where it
  mattered most. The present tense came out as *he eat* and *she eat*
  beside *I eat*, and the command offered *I: eat!* for every person it
  does not apply to. Correcting it was work on every regular verb a
  teacher would ever write.

  Knowing better would mean the app knowing that English marks the third
  person, which is exactly the kind of thing the language packs exist to
  keep out of it. So each box says what somebody typed in it, and nothing
  is derived.

## 0.96 — 13 September 2026

- **Every form of a verb can now carry its pronunciation and its own
  recordings.** Each cell of the table has a box for how it is said and a
  microphone beside it, so *she ate* can be heard as well as read — and
  with a recording on it, a cell is asked by ear too, like any other form.

  The pronunciation box appears only where the language writes one that is
  drilled. Huế calls it a note and never asks it, so its table stays at two
  boxes a cell and the note sits on the verb itself, where it always did.

- **The table stayed the same height doing it.** A cell is one line: the
  person, the form, how it is said, what it means, and one microphone that
  lights up once something is recorded. The recordings list and its
  explanation, which every ordinary form gets, would have doubled the
  height of a twenty-one cell table, so a cell gets the button alone and
  the same recording screen behind it. On a phone the boxes fall into two
  short lines rather than three stacked ones.

## 0.95 — 13 September 2026

- **"This is a verb" is now a tick inside The kind of card**, instead of a
  block of its own further down with a button and two paragraphs
  explaining itself. Both questions about what a card is are answered in
  one place, in two lines.

  A tick rather than a third option beside *Word or phrase* and
  *Conversation*, because a verb is not a third kind of card: it is a
  word, with a table as well. It also stays offered on a card that is
  already saved, which the selector beside it is not.

- **The verb copy is gone.** What was explained in sentences is read off
  the screen instead: an empty box in the table is plainly an empty box,
  and each tense says in its own heading when it opens.

## 0.94 — 13 September 2026

- **A verb card's editor now reads as a verb's.** The main form is called
  *The verb* rather than *Form 1*, and says the conjugations are in the
  table above — a block numbered as the first of many, sitting under a
  table of twenty-one forms, read as though the table were forms two
  onwards.

- **"Add a form" is put away on a verb**, behind *Another way to say it*.
  It was the one place the screen invited a mistake: a teacher wanting the
  past tense would reach for it and write a conjugation outside the table,
  where nothing knows its person or tense — so it would never wait for its
  row to open and never agree with a sentence. The door stays open for what
  it is actually for, a second spelling or another dialect, and a card that
  already carries one opens showing it.

## 0.93 — 13 September 2026

- **"Is this a verb?" now sits directly under the kind of card**, instead
  of below the forms where a teacher could write a whole verb without ever
  scrolling to it. Both questions about what a card is are now in one
  place, at the top.

  It stays a control of its own rather than a third option beside *Word or
  phrase* and *Conversation*, because the two questions have different
  lifetimes. What shape a card is settles when it is written — a word
  cannot become a conversation — and that selector is read-only once the
  card exists. Whether a word conjugates is not like that: a verb is often
  written as a plain word and given its table weeks later, when the course
  reaches tenses. Folded into the selector it would inherit the lock, and
  the only way to add a table would be to delete the card, losing its
  recordings and every student's progress on it.

## 0.92 — 13 September 2026

- **Verb cards.** A verb is not one thing to know, and this is the first
  release that says so. Where a language lays its verbs out in a table,
  the card editor offers one: write each form under the person and tense
  it belongs to, and leave a box empty where the language has no such form
  — there is no command for *I* — and it is never asked.

  Each form is drilled in its own right, by the exercises every other form
  already gets, and each keeps its own schedule. A shaky past no longer
  drags the present along with it.

  The rows and columns belong to the language, not the app. Palestinian
  Arabic and Hebrew declare seven persons; Huế declares one, because
  nothing about a Vietnamese verb changes for who is doing it, and its rows
  are the markers in front — *đã*, *đang*, *sẽ*. A language that lays out
  no verbs shows no table at all.

- **One tense of a verb is ever new at a time.** The rows open in the order
  the language teaches them, each waiting until every form in the row above
  it is mastered. The past of a verb is not asked until its present is
  known well, and a lapse in the present closes the rows above it until it
  is recovered — the ladder the app already climbs, turned on its side. A
  row a teacher left blank is passed straight through.

- **A verb agrees with what fills the sentence around it.** A card may
  carry a sentence with its own place marked — `{{name}} {{verb}}
  {{object}}` — and the form that stands there follows whatever fills the
  holes: Sarah makes it *she ate*, Ahmad *he ate*, the children *they ate*.
  Nothing has to be added to a name for this. Its number and gender are
  already on its card, which is what the note on variables in
  `DECISIONS.md` said would make this possible one day.

- **A card may now carry sixty-four forms, up from twelve.** Twelve is
  three fewer than the smallest useful Arabic table, so a teacher would
  have filled in twenty-one forms, saved, and got back the first twelve
  with nothing anywhere saying so.

## 0.91 — 13 September 2026

- **In the verb-card proposal, a verb's sentence agrees with what fills
  it.** A verb card carries a sentence of its own — *{{name}} [verb]
  {{object}}* — and the verb's form follows the number and gender of
  whatever fills the holes, which the app already records on every
  answer: Sarah makes it *she ate*, the children *they ate*. Each
  language says which hole decides which axis; Vietnamese says none does.
  Still a proposal; nothing in the app changes.

## 0.90 — 13 September 2026

- **A simpler plan for verbs and variables in the proposal.** Every cell
  of a verb card fills a hole named for it — *{{she-past}}* takes the
  she · past cell of every verb the learner has met — and that is the
  whole mechanism. A frame with a name hole beside it is kept agreeing
  by the teacher's choice of fillers, not by the app reading a name's
  gender; wanting both *he* and *she* is two frames. Nothing is inferred.
  Still a proposal; nothing in the app changes.

## 0.89 — 13 September 2026

- **The verb-card proposal asks in English, and meets variables.** A
  learner is asked *she ate*, not *to eat · she · past*: a row gets its
  English once and a cell overrides it only where English differs, with
  the pronoun coming from the column. A new section says how a verb fits
  a hole in a card — as the thing in the hole, or following whatever is
  (Sarah makes it *she ate*), with who from the subject and when from the
  frame. Still a proposal; nothing in the app changes.

## 0.88 — 13 September 2026

- **The verb-card proposal now opens tenses one after another.** A verb's
  first row is dealt as soon as the base word is known, and each next row
  waits until the one before it is mastered — so the past of a verb is not
  asked until its present is known well, and the future waits on the past.
  Which row comes first is listed by the language, not decided by the app.
  Still a proposal; nothing in the app changes.

## 0.87 — 13 September 2026

- **A proposal for verb cards**, in `docs/PROPOSAL-verb-cards.md`: one card
  holding a verb's forms in a table whose rows and columns each language
  names for itself, with exercises that ask for a single cell — write the
  form for *she · past*, say who and when a form is, or fill a gap in a
  sentence with the form that fits. Nothing in the app changes yet; this is
  the shape of the thing, for discussion.

## 0.86 — 13 September 2026

- **Two new exercises, both answered by tapping one of four.**
  **Choose the meaning** puts the word up with four meanings under it, and
  **English → choose** gives the meaning and offers four words. Between them
  they are the two halves of knowing a word before you can write it, and
  neither asks you to write anything.

  Choose the meaning is now the first thing a card is ever asked: nothing is
  produced, the answer is on the screen, and all it asks is that the word be
  told from three others. It sits below writing the meaning out. English →
  choose is a level up, beside the matching grid, because it asks for the
  word rather than for what it means — so a card is not asked it until its
  meaning is known.

  Like the grid, both draw their wrong answers from the learner's other
  cards in the same language, and neither is offered on a card with a
  variable in it: a filled-in sentence standing among three bare words is
  the answer given away by its length.

- **Choosing the missing word moved up a level too.** It asks for the word,
  out of four, which is the same thing English → choose asks — so it now
  waits for the meaning to be known rather than being one of the first
  things a card is asked.

- **The ladder is now four levels**, and the word for one of its steps is
  **level** throughout — in the app, in the settings, and in what the
  exercises are called:

  1. What the word means — choose the meaning, {script} → English, listen →
     English, read a scene through.
  2. Which word it is — match the pairs, English → choose, choose the
     missing word.
  3. Write it from a cue — {translit} → script, listen → script, listen →
     tone, choose the reply, put a scene in order.
  4. Write it from its meaning — English → script, fill the gap, phrase
     heard → script.

- **Home counts what is actually waiting.** "Cards ready to practice" now
  counts a card only where something is due on a level it has reached. A
  card whose next review is tomorrow used to be counted because an exercise
  it has not unlocked yet had never been asked.

## 0.85 — 12 September 2026

- **A word is met alone before it is met among others.** Match the pairs
  now has a level of its own on the ladder, above reading a word on its own
  and below producing it: a card joins a grid only once its single-word
  recognition exercises — script → English, listen → English, choose the
  missing word — are through the learning steps and in review. That is the
  graduation bar rather than the four-day one the rest of the ladder asks,
  because the grid is still recognition and a first week without any grid
  would have been the wrong week. The level above the grid — writing from
  the transliteration, from sound — opens only once the grid, too, is
  mastered.

  So a card you have never seen is never dealt into a matching grid, as a
  question or as company. A learner's very first session has no grid at
  all; the second usually does.

## 0.84 — 12 September 2026

- **A card is recognised before it is produced.** Every exercise type now
  stands on a level: recognition (match the pairs, script → English, listen →
  English, choose the missing word, read a scene through), then producing
  the word from a cue (transliteration → script, listen → script, listen →
  tone, choose the reply, put a scene in order), then producing it from its
  meaning alone (English → script, fill the gap, phrase heard → script). A
  card is asked the next level only once every exercise it supports on the
  levels below is mastered — in review, four days of interval or more. Slip
  on the reading and the writing closes again until you have it back.

  Before this, every exercise a card supported was on the table from the
  day it was written, softened only by a preference for recognition on the
  very first outing: a word you had read once could be asked to be written
  from memory the next day.

- **New cards are introduced only while there is room.** On top of "New
  cards per session", nothing new is dealt while ten cards are already
  being learnt, or forty are young and still coming back for review. The
  settings say so under the slider. Sessions built by hand are not
  limited, since you chose the cards.

- **Match the pairs is five questions, not one.** Every word in the grid is
  now asked, marked and scheduled in its own right — a word paired wrong
  shows the meaning it wanted, under it, and comes back the way any missed
  word does. The grid's company is dealt when the session is built: the
  words the session was going to ask anyway, filled out from cards you have
  already met, the most alike first. A word dealt in to fill the grid that
  was not due is credited for a right answer without its schedule moving.
  Nothing you have never met is dealt into a grid, so a grid cannot bring in
  a card the new-card rules did not admit. A grid can be as small as three
  words when fewer have been met — a first session's three new words is
  still a question — and one that cannot be filled to three is not dealt:
  those words are asked something else instead.

- **Progress reads "Learning" for a card met and not done.** A card with
  one exercise answered and another not yet — a level just opened, a plural
  not yet asked — used to count as New, beside a card written this morning.
  New now means never met.

## 0.83 — 12 September 2026

- **Teaching · a filter for the values.** Cards → Filter now has a
  **Variables** group: *Any card*, *Fills one*, or *Fills none*. Pick "fills
  one" and the variables your cards stand in for are listed — `{{name}}`,
  `{{colour}}` — with how many cards fill each, to tick as many as you want.
- It is the filter for both halves of the job. Forty names make a card list
  hard to read, so "fills none" gives you back the material a student is
  actually asked about; "fills one" with `{{name}}` ticked is every name you
  have written, in one screen, to check them over.
- The variables in the list are read off the cards themselves, so one
  appears the moment a card says it fills it and goes when the last card
  filling it does.

## 0.82 — 12 September 2026

- **Match the pairs reads across rather than down.** The words in the
  language you are learning are a column on the left and their meanings a
  column on the right, side by side at every width. They were laid out that
  way already on a wide screen, and stacked into one column under 420px —
  which is most phones, so the shape nearly everybody met was the stacked
  one: five words above seven meanings, with the pair you were considering
  at opposite ends of a scroll.
- What the stacking was protecting against — two columns of script at the
  size a word is held up at — is handled where it belongs: inside a tile the
  script is set smaller than a word asked on its own, smaller again on a
  phone, and a word too long for its column wraps rather than pushing the
  other column off the screen.

## 0.81 — 12 September 2026

- **A new exercise: Match the pairs.** Five words down one side, their
  meanings down the other, tapped together. It is dealt in ordinary practice
  sessions alongside everything else, and it is one of the gentle exercises,
  so "Get started" offers it too.

  It is here because of what it asks of a card, which is nothing. Every other
  exercise needs something extra before it can be set — a recording, a phrase
  the word turns up in, a second accepted answer — and a card that is only a
  word and its meaning could be asked one gentle question, over and over. This
  one works on every card you own, from the first day.

  Two things keep it an exercise rather than a game. There are seven meanings
  against five words, so eliminating never completes and the last pair is
  never free. And the four words standing beside the one being asked are not
  drawn at random: they are the ones most like it, by the same reading of
  "alike" the session builder uses to bring related cards into one sitting —
  telling apart things that resemble each other is the skill a
  one-word-at-a-time question cannot train. The company is redrawn as a card
  comes round again, so a word is not always met beside the same four.

  Only the card being asked is marked. The others are the company that made it
  a question, and a pass that quietly advanced six cards at once would be
  inflating six schedules on the weakest evidence any exercise produces.

  A card is offered it once its language has a few others to stand beside it;
  until then the teaching space says so, in the same place it says which cards
  are waiting for a recording.
- Not offered on a card with a variable in it, and such a card never stands
  in somebody else's grid: only the card being asked has its hole filled, so
  a frame among the five would show the `{{name}}` it left open. The Try
  list says so, in the same place it says why a listening exercise is out.

## 0.80 — 12 September 2026

- **Teaching · a card can leave a word open.** Write `{{name}}` anywhere in
  a card — in every field that has words in it — and make separate cards
  for Raphael, Victor and Sarah, each saying it fills `name`. The question
  a student is asked is then "My name is Raphael", and "My name is Victor"
  the next time it comes round. A frame learnt as one lump is a sentence
  somebody can say once; met as all three it is a sentence they can say
  about anyone.
- Which name comes up turns over as the card comes round again, the way the
  phrase a word is shown in does — nothing is drawn at random, so the
  sentence never changes under you mid-answer, and a card with two holes
  reaches every combination before it repeats one.
- **Every card now says whether it is practised on its own.** A value —
  "Raphael" — is turned off by default: it is there to fill a hole in
  somebody else's sentence, and "what does Raphael mean" is not a question.
  It is a choice on every card, so a name can be drilled as well as
  borrowed if that is what you want.
- Values reach students with every deck whose phrases need them, whatever
  deck they are filed in, and a name added today arrives today.
- Two things a variable costs, both said out loud rather than left to be
  discovered. Listening exercises are not offered on a card with a hole in
  it — the recording says one of the names and the next question wants
  another — and the card can't be practised at all until something fills
  the hole. Both appear under "Try an exercise" with the reason.
- A card whose fields disagree about their holes can't be saved: a frame
  whose English has a hole and whose script has not would ask for a name
  and mark an answer that never contained one.

## 0.79 — 12 September 2026

- **The language's own name is a name again, wherever it is written.** The
  app said "Write in arabic script", "English → arabic script", "No arabic
  script — this form can't be practiced": the pack's label was lowered
  whenever it fell in the middle of a line, which is right for "the
  transliteration" and wrong for Arabic, Vietnamese and Hebrew. Every
  exercise name, instruction, question and "Needs …" line now reads Arabic
  script, in every language.
- The one place it stays lowercase is the importer's example row —
  `english | arabic script | …` — because those are cells to copy, and a
  capital there would read as part of what to type.

## 0.78 — 12 September 2026

- **Learning · the line above a question** no longer says "this card". It is
  "Write in English", "Write in Arabic script", where it was "Write this
  card in English" — the card is the thing on the screen underneath, and
  naming it was two words of furniture on the one line a learner reads at
  every single question.

## 0.77 — 12 September 2026

- **Teaching · one set of controls over every card list.** The Cards tab and
  an open deck showed the same material through two different screens: the
  tab could be sorted and narrowed, a deck could do neither, and its cards
  came in whatever order they arrived. Both now carry the same two rows —
  New card, the search box and a size button on the first; Select, Sort and
  Filter on the second — and the same settings, so a deck opened while the
  list is narrowed opens narrowed the same way.
- Select is a button with its name on it rather than an unlabelled icon
  beside the search box, where it read as another way of finding something.
  Sort and Filter are two buttons rather than one called "Sort and filter",
  each opening its own panel, and only one is open at a time.
- **The size button draws the cards bigger** — three steps, each with fewer
  cards to a row and the word, the meaning and the date all set larger. It
  is remembered on the device, so the size you work at is the size the next
  screen opens at.
- **A new filter: which decks a card is in, or is not in.** Tick any number
  of decks and see the cards in them, or the cards in none of them — which
  is how to find what a deck is missing, and what is in no deck at all and
  so reaches nobody. A mode with nothing ticked narrows nothing.

## 0.76 — 12 September 2026

- **Learning · writing a card from its meaning.** A card may mean more than
  one thing — "office / desk" — and both are still right when the question
  is what the word means. Asked the other way round, the question now shows
  one meaning instead of the pair: before this the prompt read as a single
  English phrase with a slash through the middle of it, and a card that
  meant two things gave away more of itself than the question meant to.
- Which one it shows turns over as the card comes round again, the way the
  phrase a word is shown in does, so a card that means two things is asked
  from both — one at a time. What the app accepts has not changed: the
  answer is the word, and every spelling of it still counts.

## 0.75 — 12 September 2026

- Nothing you can see. The comment above the list of exercise types
  described five conversation exercises "in the order a learner meets
  them" — reading a line, choosing a reply, writing your own turn,
  rebuilding the scene, playing a whole part. Three of those were retired
  releases ago and the list beside it names three, so the comment counted
  exercises no session can ask. It is gone rather than rewritten: each
  exercise's own entry already says what it needs and how it is marked.

## 0.74 — 11 September 2026

- **Teaching · adding cards to a deck.** The deck list now has a New deck
  button, so somewhere to put them can be made on the spot. Before this, a
  teacher who had selected thirty cards and found no deck for them had to
  leave and make one — which threw the selection away, so the way out of
  the screen was to lose the work that got you there. The new deck is
  ticked as soon as it is made, and takes its language from the cards going
  into it.
- **Learning · keeping a session you built.** The last step of Build a
  session is now called Finish, and besides the length it offers to keep
  what you just built. Kept sessions are under a new Saved sessions button,
  beside Build a session.
- What is kept is the description — which cards, which mode, how long — not
  a snapshot, so a card edited since is practised as it now reads. A card
  deleted since simply drops out, and the list says so before you start
  rather than after.

## 0.73 — 11 September 2026

- Selecting cards in Teaching no longer hides the last ones. The bulk
  actions tray floats at the foot of the window, and the list carried on
  underneath it — so the cards you were reaching for were behind the
  buttons acting on them. The list now leaves exactly the tray's own room,
  measured, so it stays right whatever the buttons say and however narrow
  the phone is.

## 0.72 — 11 September 2026

- Nothing you can see; an audit of 0.71. The linter had quietly stopped
  reading the app the moment its files were renamed — its file pattern
  named the old extensions — so the checks it exists for (a hook called
  conditionally, a dependency list that lies) were off for every screen.
  It reads them again, through a parser already in the tree.
- Six imports the conversion left dead are gone, and a cast that let one
  screen name a lookup table where a component was wanted is replaced by
  a type that refuses it.
- An Arabic answer typed in "presentation forms" — the same letters, in
  the encoding some keyboards and most clipboards use, which looks
  identical on screen — was marked wrong in every letter: a flat
  "Incorrect" with no "Very close", for a word that was right or one
  hamza off. The checker now folds those shapes back to letters before
  comparing, in every language.
- The "Hamza and final letters" setting now says everything it does:
  lenient also takes و for ؤ and ي for ئ, which it always did and never
  said — so an answer marked wrong on exactly that letter could not be
  checked against the setting's own description.
- **Hosting: Node 22.18 or newer is now the stated floor** (it was "22").
  The server imports a TypeScript file, and stripping types unflagged
  began at 22.18. Earlier 22s fail at startup. If you deploy this, check
  which 22 you are on.

## 0.71 — 11 September 2026

- Nothing you can see. The migration 0.70 started is finished: every file
  the app is built from is TypeScript now, screens included, rather than
  JavaScript with its types written beside it in comments. It is checked
  the same way it was, by the same command, and still builds and runs with
  no step added.
- What it found, all of it in code nobody was editing. `Verdicts` was being
  read as though it had any number of keys when it has four. `verdictWord`
  took an arbitrary string and had a word for none of them. Several
  components declared props as required that every caller was already
  leaving out, and several more said `Set` where the list they were handed
  to wanted `Set<string>`. Two generics — the item list and the segmented
  picker — had been declared generic in a comment the checker was ignoring,
  so what went in and what came out were unrelated.
- Two shapes the card editor relied on and nothing stated: what a
  confirmation is, and that a draft carries a conversation's speakers and
  lines only when the card is a conversation.
- The reasoning, and what the conversion script got wrong, is in
  DECISIONS.md.

## 0.70 — 11 September 2026

- Nothing you can see. The modules that decide what a learner is asked —
  the scheduler, the exercise table's rules, conversations, accepted
  answers — are written in TypeScript now rather than in JavaScript with
  types in comments. They were checked before and are checked the same way;
  what changed is that the types are in the code rather than beside it.
- It is being done a module at a time from the outside in, with everything
  green at each step. Seven of twenty-one so far, and the reasoning is in
  DECISIONS.md.
- Three real defects fell out of it on the way, all in files nobody was
  editing: two places passing the wrong shape into the card editor, a test
  reading a value that is null on the first line of a conversation, and a
  guard that would have stopped checking a file the moment it was
  converted.

## 0.69 — 11 September 2026

- Gender, number and whatever else a language names now belong to an
  accepted answer rather than to the card over all of them. A card may
  accept two answers that differ in exactly those things — "I'm happy" said
  by a man and by a woman is one thing to know with two right answers — and
  a single "masculine" over the pair described one of them and was wrong
  about the other.
- They are written where they apply: one row per accepted answer holding
  the answer, how it is said, and what it is. The grammar is folded away
  behind its own name, so a card with one answer and the usual values looks
  no busier than before.
- Answering such a card now says which one you wrote. "Correct" was true
  and unhelpful when the card took both the masculine and the feminine.
- Cards you have already written convert themselves the first time they are
  opened. Each answer keeps the values the card carried, which is what they
  meant when there was only one set of them, and a card with one answer —
  almost all of them — comes through unchanged.
- Why it is built this way, and what it cost, is written down in
  DECISIONS.md.

## 0.68 — 11 September 2026

- A conversation is now a run of chat bubbles: the words in a box only as
  wide as it needs to be, with whoever said them named above it.
- Which is also the fix for the bug. A turn was a block the width of the
  page, and a block that wide puts its text at whichever end the text
  itself starts from — so an Arabic line sat hard against the right of its
  column whichever side of the page that column was on, and both speakers
  came out down the right with only their names on opposite sides.
- The same fault was there for a language written left to right, mirrored
  and quieter: the far speaker's words started at the left of their column
  too, so they were nudged over by the indent but never reached the other
  side. Both are gone. A box that hugs its words cannot do it: where the
  words sit is where the box is.
- Each side is tinted the colour of the name above it, so a scene still
  reads as two people at arm's length. Three or four speakers keep one
  column of bubbles, like a group chat — there is still no third side of a
  page.

## 0.67 — 11 September 2026

- Three conversation exercises are gone. Translating one line was the word
  question with a speaker's name over it — what makes a line worth having
  is the turn before it and the turn after. Writing your own next turn
  asked for one particular sentence out of the several that would do and
  marked the rest wrong. Playing a whole part was the longest answer in the
  app and the least forgiving: one missed mark in the third line made the
  whole conversation wrong.
- In their place, the one that asks what a conversation is actually for.
  The whole scene in the language, laid out the way a teacher sees it on
  the card, with how it sounds and what it means each a tap away — taken
  when you need them rather than given. Then it asks whether you could
  follow all of it, and takes your word for it. Nobody else was in the
  room; an app that pretended to check would be marking something it never
  saw.
- What a conversation is asked now: read it through, choose what comes
  next, put it back in order.
- Conversations you have written are untouched. The part a scene names is
  the one thing left with nothing reading it — the picker and the line on
  the card still say whose it is, but no exercise asks for it any more.

## 0.66 — 11 September 2026

- A conversation between two people now reads with one of them down each
  side, everywhere it appears: read through at the start of a session,
  played a part in, put back in order, read on the card, and written in the
  editor. Whose turn it is is something you see rather than something you
  read off a name — which is what made a scene of six turns a thing to
  parse rather than scan.
- The one who opens takes the leading side. Not the student's own part: a
  card may leave that unset and the question then picks a different one
  each sitting, so a scene would reflect itself between them.
- A scene of three or four keeps its list. There is no third side of a
  page, and the names are already doing that work there.
- In the editor each turn also carries its speaker's name in its heading
  and a rule in their colour down its own edge — the block keeps most of
  its width, because a form is fields and half a phone is not enough for
  one.
- It follows the script rather than the screen, so an Arabic or Hebrew
  scene puts its opener where an Arabic or Hebrew reader starts.

## 0.65 — 11 September 2026

- Each accepted answer now carries its own transliteration. A card that
  accepts two spellings is a card with two words on it, each said its own
  way — one transliteration under the pair belonged to one of them and lied
  about the other, and a question built from it could show one
  pronunciation and mark the other spelling right.
- They are written together: one row per accepted answer, holding the
  answer and how that one is said. Adding an answer adds both cells,
  removing one removes both, so the two can never drift apart.
- A question about pronunciation is now a question about one answer. Asked
  how a card sounds, or asked to write it from its sound, you get one
  spelling and one pronunciation — and a card with two is drilled on both,
  one at a time. Asked what a card means, every accepted answer is still
  accepted.
- Nothing to migrate. The pairing is by position in the two lists a card
  already stores, so every card written so far — one answer, one
  transliteration — already reads correctly.

## 0.64 — 11 September 2026

- The bar at the foot of a question reaches both edges of the window. It
  was a 700px column, so on a desktop the painted strip stopped mid-screen
  with the page showing past each end — a card that failed to stretch
  rather than the foot of the screen. The buttons stay in their column,
  centred, and are sized by it rather than by the window.
- Trying an exercise in Teaching no longer counts you through it. One
  question has no "1 / 1" and no bar that can only be empty or full; the
  way out is still there.
- And answering it puts you back on the card you were reading, rather than
  on a screen congratulating you for having looked at your own material.
  Closing it unanswered lands in the same place.
- A conversation is a kind of card, and now says so. It had a button of
  its own for making one — which made it read as a separate sort of thing,
  and meant the Cards tab, with only the one New button, could not make one
  at all. There is one New card, and the first field asks what kind. An
  existing card shows its kind instead of offering it: a word does not
  become a conversation by being edited.
- The editor is called "New card" and "Edit card" whichever kind it holds,
  a conversation is marked as one in the card lists, and the two save paths
  that used to build two different objects are one.

## 0.63 — 11 September 2026

- In context could not see conversations. A scene keeps its words in its
  turns and has no text of its own, so the report read an empty string off
  every one and skipped it: a word taught only through dialogue showed as
  turning up nowhere, the turns using it never came up to confirm, and a
  deck taught entirely through conversation measured at nothing. The
  exercises had been drilling those words inside those turns the whole
  time — the two halves of the app disagreed about what the material
  contained. They agree now.
- A turn is offered as a turn: it says who speaks it, and confirming the
  link writes it onto that line rather than onto the scene, which is where
  the session builder reads it from.
- Words a conversation keeps using and nothing teaches are offered as cards
  worth writing, alongside the ones your phrases use.
- The same blindness in a deck's own In context section is gone too. It
  counts a conversation as the one card it is and matches it as the several
  turns it holds, so the tally now reads "3 words · 1 conversation" rather
  than silently filing a scene under phrases.

## 0.62 — 11 September 2026

- Opening a conversation to edit it put the word editor up: one script box,
  one meaning, and the whole scene out of reach behind it. A stored card
  carries its turns but nothing labelling it a conversation, and every
  teacher's screen was asking for the label rather than looking at the
  turns. The turns are the conversation now, which is how the student's
  copy has always read it. The same fix puts a scene's readout right —
  who spoke and what they said, instead of an empty word card.
- A conversation no longer makes you name whose part the student takes.
  Most scenes are worth holding up from either end, and being asked to pick
  a side before the second line is written is a question with no reason to
  have an answer. "Either" is how a new one starts; name a part where only
  that side is worth producing.
- Left open, the exercise picks — and takes the parts in turn, so a scene
  met twice has been played from both ends. Conversations you have already
  written keep the part they were saved with.

## 0.61 — 11 September 2026

- A card opened in Cards no longer ends with "Where it lives". Which decks
  a card sits in, and which language pack it belongs to, are a teacher's
  questions about their own material; a student opened the card to look at
  the card. The panel is untouched in Teaching and Admin, where it is the
  thing people came for.
- The card's note used to be a row inside that panel, so dropping it would
  have dropped the note with it — and the note is the one line in there
  written for the student to read. It stands on its own now, on both sides.

## 0.60 — 11 September 2026

- In context reads as four tiles rather than one long page, and the
  language it is about is asked at the top instead of underneath the
  numbers it decides. Each of the three lists is one job — a tap, a card to
  write, a phrase to write — so each gets a tile of its own.
- Those lists had quietly inherited the indent and the left rule belonging
  to a deck's context report, because the two screens were sharing a class
  name. They have their own now.

## 0.59 — 11 September 2026

- Trying an exercise now lives where the cards are written. Open one of
  your own cards in Teaching and every exercise it could be asked is listed
  at the foot, one button each; press one and that question runs for real,
  through the screen a student is asked on, using the card you are looking
  at. It was on the student's card screen, which was the wrong side of the
  app: a student is practising, not checking their material.
- Nothing is recorded. The card is your teaching material rather than
  something this device is learning, so no progress is kept, nothing is
  scheduled, and the day's count does not move.
- And leaving asks nothing. A session asks before you abandon it because
  there is work to lose; a trial has none, so the way out is the way out.
- The exercises a card cannot do yet are listed too, out of reach and
  saying what they are waiting for — a recording, the meaning, a phrase
  that uses the word.

## 0.58 — 11 September 2026

- Opening a card now lists every exercise it could be asked, one button
  each, at the foot of the screen. Press one and that single question runs
  on that card — marked, so you see how it is judged, but not scheduled,
  because trying a question out should not move where the card sits in your
  review.
- The exercises the card cannot do yet are listed too, out of reach and
  saying what they are waiting for: a recording, the meaning, a phrase that
  uses the word. A card one field short of two more exercises had nothing
  anywhere that said so.
- Exercises that are not about this shape of card, or that the language
  never drills, are left out rather than shown as impossible — a word card
  is not waiting for a conversation.

## 0.57 — 11 September 2026

- A word is now met inside a phrase before it has to be written into one.
  The gap-fill used to start at the hard half — type the missing word — so
  a learner's first meeting with a word in context was also their first
  chance to get it wrong. There is a gentler question in front of it now:
  the phrase with the word missing and four words offered, one of them
  right, drawn from words the learner has actually met.
- The phrase a word turns up in is shown after any question about that
  word, not only the two questions built out of it. Answer the word on its
  own and the sentence it lives in is there under Learn more, a different
  one each time where there is more than one. Every link a teacher has
  made now pays out on every question about that word.
- Arabic finds a word under what is stuck to the end of it as well as the
  front: كتابك is كتاب. A phrase using a word in the most ordinary way
  there is — with somebody owning it — used to teach that word to nobody.
- A word of more than one syllable can be the word inside a sentence, which
  is most of the Vietnamese vocabulary. The gap covers the whole of it
  rather than half.
- Teaching has a new tab, In context: the phrases that contain a word you
  teach and do not say so, one tap each; the words your phrases keep using
  that no card covers, most used first, each opening a half-written card;
  and the words you teach that turn up in nothing at all. Saving a word
  card now says when phrases you have already written contain it.
- A word and the phrase it appears in are now the most closely related two
  cards the app knows of, so a session that reaches for one brings the
  other with it — the word on its own first, then the word in use.

## 0.56 — 11 September 2026

- Sessions are no longer the same session every time. Leaving one half way
  through and starting another gave back the same questions in the same
  order — and would have gone on doing so, because nothing in the building
  of a session ever rolled a die: it was built out of orderings, and what
  those left equal stayed in the order the cards happened to be added in.
- The orderings still stand; what they call equal is now shuffled. A lower
  rank always comes first — what is due before what is not, the easiest
  first while you are warming up, recognition before production on a card
  you have just met — and chance settles the rest.
- Everything already due now ranks together. A card due last week is not
  more urgent than one due this morning, and ordering by the exact minute
  each fell due was ordering by nothing: it is what made two sessions built
  a minute apart identical down to the last question. With a backlog, a
  session now takes a fair draw from what is due rather than the same
  oldest few every time.
- Which new cards a session opens with, and which exercises a card is
  drilled in, vary the same way — so a card met twice in a week is not met
  the same way twice.

## 0.55 — 11 September 2026

- A card can hold a whole conversation. A teacher writes the scene — what
  it is called, who is in it, and the turns in order — and it reaches a
  student the way every other card does. Each line is practised in its own
  right, keeps its own progress, and counts towards the card being learnt.
- Five things get asked of a scene, and none of them needs a recording:
  what a line means, which reply comes next, writing your own turn, putting
  the lines back in the order they were said, and playing your whole part
  from the first turn to the last. Where a line does have a recording it
  can be heard as well as read; where it has none, nothing is missing.
- A conversation is never opened with a blank. The first time you meet one
  it is simply shown to you, lines and meanings together, with nothing
  marked — and a scene you have already met is not introduced again.
- A scene offers a line or two a session rather than all of itself, so a
  six-line conversation is learnt across a few evenings instead of taking
  an evening over.
- Where a line uses words you are already learning, those words are now
  practised inside it: the gap-fill has real exchanges to put them in,
  which it can only otherwise do with a phrase somebody recorded.
- Both halves of a question are now coloured the way they are read: the
  instruction is grey and the word being asked about carries the ink.

## 0.54 — 10 September 2026

- A right answer typed in full has nothing shown under the verdict — the
  answer is already in the box you typed it into, and repeating it says
  nothing. The praise is then the whole of what the screen came back with,
  so it is now set large enough to be that: about half again the size of a
  verdict that is introducing an answer below it. Everything else about it
  is unchanged, and a verdict with an answer under it is the size it was.
- On a question, the line telling you what to do is grey and the word being
  asked about is in full ink. It was the other way round, which put the
  weight on the sentence that reads the same on every exercise of a kind
  rather than on the one thing that changes from card to card.

## 0.53 — 10 September 2026

- Every deploy reported a crash, and every deploy cut off whatever request
  was in flight. Neither was the deploy failing: the host was starting the
  server through npm, so the signal that says "stop now" reached npm and
  stopped there. The server never heard it, and npm's own death by signal
  is a non-zero exit, which is what the crash notice was reporting.
- The deploy now starts the server directly, which is a one-line file in the
  repository rather than a setting in a dashboard, and the shutdown the
  server has always been careful about actually runs.

## 0.52 — 10 September 2026

- Backing up and restoring are screens of their own now, and both ask what
  the file should hold: people, courses, decks, cards, recordings. All of it
  is the backup to keep; less of it is for the times you want the wording of
  every card without a gigabyte of audio behind it, or one part of a site
  put back without touching the rest.
- A restore offers only the parts the file actually holds, and a file that
  was made without a part is no longer reported as a broken file for not
  having it.
- "Check a file" and "Restore a file" are now "Verify a backup" and "Restore
  a backup", and verifying says what it is for: a download cut short or a
  file half-copied off a laptop looks perfectly good sitting on disk, and
  this is how you find out on a quiet afternoon rather than during a
  recovery.
- Admin → App has a danger zone: clear the site of the same parts a backup
  is made of. It asks for the deploy's admin key as well as an
  administrator's account, and keeps the account of whoever runs it — a site
  nobody can sign in to is not a site anyone can put right.

## 0.51 — 10 September 2026

- Getting onto a newly deployed version took a press of Reload and two
  refreshes. It now takes one refresh, or none: the app puts itself onto
  the new build as soon as the new version has arrived, and Reload does it
  in a single press.
- What was happening: the app's offline copy is kept by a worker that hands
  over as soon as a new one is installed, and installing it is something a
  page load does. So the load that fetched the new version was still
  showing the old one, and only the load after that showed the new — while
  pressing Reload part way through the handover started it again.
- It waits for a moment that isn't in the way: never in the middle of a
  question, and an app left open takes the new version the next time it is
  put away, so coming back to it is coming back to the current one.

## 0.50 — 10 September 2026

- The two recordings on a listening question now split the row two thirds
  to one: the one the card is asking for takes the wider share, the other
  the narrower. Both are the same height and both still say what they are —
  the difference is how much room each has, which holds the same on a small
  phone as on a large one.

## 0.49 — 10 September 2026

- The recording the card is asking for now sits on the left, whichever
  speed it is, and the other one to the right of it. The quieter one is the
  same height as its neighbour again — a short button beside a tall one
  read as a lesser kind of control — and gives up width instead: the
  padding either side goes, so it takes only the room its icon and label
  need.

## 0.48 — 10 September 2026

- Pressing the button while a recording is playing now stops it. It had
  said Pause since the icons went in and started the clip over instead,
  which is the one thing pause cannot mean. Pressing the other recording
  still switches straight to it.
- The recording a card's progress did not ask for is now smaller as well as
  quieter, so which of the two the question is about can be seen without
  reading either label. It is still a full-sized thing to press.

## 0.47 — 10 September 2026

- Which recording a listening question opens with now follows how far along
  the card is. While a word is new, being learnt, or has just been missed,
  the slow one plays and the ordinary one waits quietly beside it; from the
  point the card is being reviewed it is the other way round, because
  hearing the word at the speed it is really said is the thing being
  learnt.
- Both are always there and either can be pressed — the one the card did
  not ask for simply gives up its fill and the colour on its icon, and takes
  them back when you reach for it. Nothing about this changes how an answer
  is marked or when the card comes round again.

## 0.46 — 10 September 2026

- A listening question now offers at most two buttons: the word, and the
  word said slowly. Where a card holds both they sit side by side, told
  apart by their icons — a solid play triangle, and the same triangle in a
  broken circle. The ordinary one is what plays by itself.
- The numbered row of voices under the button is gone with the thing it
  picked. A teacher who recorded a word three times to get it right left
  three takes on the card; ranking them was never a question a learner
  wanted put to them. All of them are still on the card, and the teacher's
  screen still lists every one.

## 0.45 — 10 September 2026

- If you're studying more than one language, Start session now asks which
  one — or offers all of them in a single mixed session. With one language
  it starts straight away, as before. Whichever you pick is what "Keep
  going" carries on with.
- Underneath that, a card now says which language it is in and is treated
  accordingly: how its answer is marked, which exercises it supports, which
  way its script runs, and which keys the answer box offers. Before, all of
  that came from the one language the app was set to, so somebody in two
  courses had half their cards read by the other language's rules.
- Cards already on a device are taken to be in the language the app is set
  to, which is what they were made under; course material says for itself
  from the next time it arrives.

## 0.44 — 10 September 2026

- A card can now hold two kinds of recording: the word at regular speed,
  and the word said slowly. Either, both or neither — a teacher decides per
  form, and each recording says on it which it is.
- Making them has moved off the card editor and onto a screen of its own,
  which comes up from the foot of the window and goes again. The editor
  still lists what a form has and plays it, which is the part you want
  while you are looking at the words.
- On that screen each speed has its own section saying in a line what it is
  for, and each can be recorded on the spot or uploaded from a file.
- A slow recording reaches a learner named as such, beside the ordinary one
  rather than in place of it: a listening exercise still plays the word as
  it is really said.

## 0.43 — 10 September 2026

- On a long report in Admin → Flags, the words now sit directly under the
  title they carry on from, rather than between the question and the small
  facts under it, where they read as a caption on the wrong thing. The
  title takes a shorter run at them — about two lines — so the head of the
  report does not become the report.

## 0.42 — 10 September 2026

- A report in Admin → Flags no longer says the same words twice. Since the
  title took them over, the block underneath only holds what the title
  could not — a long report, or one written over several lines — and a
  short one is said once.

## 0.41 — 10 September 2026

- The flag panel's heading is centred, and under it a line says why it is
  worth the half minute: any issue or feedback you report helps us improve
  the app.
- The box for "Something else" is drawn as the lower half of that option
  rather than as a fourth thing sitting under three — one outline around
  both, and it lights with the option when that is the one chosen.
- Sending one now says "Thank you for the feedback 🫶".
- Admin → Flags heads each report with the words that were typed —
  "Something else: I don't understand how this app works" — so a screen of
  them can be read down rather than opened one at a time. The whole of what
  was written is still set out on the report itself.

## 0.40 — 9 September 2026

- Reporting a problem with a question is one panel now, and it stands on
  top of the bar at the foot rather than floating above it — so Continue is
  no longer live an inch below Send while you are part way through saying
  what was wrong.
- The panel says "Flag a problem" at its top, which is what the button it
  covers said.
- Everything in it is there from the moment it opens: the box for
  "Something else", and Back and Send under the three options. Picking one
  now only picks it — nothing is sent until you press Send, and Send waits
  until something is chosen. Before, picking one of the first two sent the
  report there and then, and the only way to reach a button was to pick
  "Something else".

## 0.39 — 9 September 2026

- Learning → Courses no longer shows a "My courses" heading over nothing
  before you have joined one. Until there is a first course, the screen is
  the line saying what to do and the box to enter the code in.
- The Play button in a listening exercise has a much larger icon and
  slightly larger label. It is the one thing you press on that screen and it
  was the size of a full stop.
- A deck's line in Teaching and in Admin now says "Available to students in
  the course *Arabic 101*" — naming one course or several — instead of
  "Students see it in".
- Teacher join codes are gone from the Teaching space; a course there shows
  its student code only. A teacher code hands over control of the material,
  so who holds one is the administrator's decision, and Admin is where it is
  handed out.

## 0.38 — 9 September 2026

- Saving a card could fail if somebody deleted one of its decks at the same
  moment. The save re-read the deck to pick up the change and got nothing
  back, then tried to use it anyway. It now keeps the copy it already had.
  Rare, and the sort of rare that happens on the one afternoon two people
  are tidying decks together.
- Everything else in this release is under the floor: the code is now read
  by a type checker as well as by the linter and the tests, a file at a
  time, starting with the ones where the app and the server hand things to
  each other. It found the bug above. `README.md` says how it works, for
  anyone working on the code.

## 0.37 — 9 September 2026

- Reports in Admin → Flags named the wrong card, which showed up in two
  ways. Some were marked "the learner's own card" — about course material
  the learner did not make and cannot change, and in a version of the app
  where making your own cards is switched off, so there is no such thing.
  Others offered **Open card** and then said the card no longer existed,
  about cards sitting untouched in a deck.
- One cause behind both: course material reaches a device under its own
  local name, and the report carried that rather than the card's name on
  the site, so nothing could ever be found under it. The app now reports
  the card's own id, and the server recognises the local form as well, so
  the reports already sent are readable rather than lost.
- A report about a card the site genuinely does not hold now says "No card
  on the site" rather than claiming it belongs to the learner — and it is
  kept apart from "Card deleted", which means the card was there when the
  report was sent and has gone since.
- A report made before this recorded what it needed no longer guesses. It
  says nothing about whether the card has been edited, because it cannot
  know, and its Open card button works.

## 0.36 — 9 September 2026

- Admin → Flags gives each report the full width of the screen. They were
  laid out in the grid the card list uses, which is right for a word and
  its meaning and wrong for four lines of somebody's own words: every
  report wrapped into a narrow column and none of them could be skimmed.
- Each one says **Submitted by** in front of the name. A bare name beside a
  date, on a screen full of other people's cards, reads as easily as whose
  card it was as who reported it.
- **Open card** on a report shows the card as it stands now — the word,
  every other form, the recordings, the decks it is in. Admin lists decks
  rather than cards, so until now a report was something you had to go
  hunting for in the teaching space.
- And a report says what has become of its card since it was sent: *Card
  edited since* when it has been saved at least once — it may already be
  fixed — or *Card deleted* when there is nothing left to open. A card the
  learner made for themselves is marked as theirs, because it lives on
  their device and the site does not hold it.

## 0.35 — 9 September 2026

- Flagging a bad question now asks what was wrong in a way that can be
  answered. The four one-line options are three cards, each with a title
  and a line saying when to pick it: "My answer should have been
  accepted", "The card's data is incorrect", and "Something else" — which
  opens a box to say what happened in your own words. Two of the old
  labels described the machinery rather than the complaint, and the
  reports that came back were guesses as often as not.
- What you send now reaches somebody who can act on it. Admin has a Flags
  tab listing every report — what was wrong, the question it was about,
  the words the person added, who sent it and when — newest first,
  searchable, and cleared once the card is fixed. Until now a flag was
  only a private mark on your own copy of the card, which nobody else
  could ever see.
- A flag carries a copy of the question rather than a pointer to the card,
  so it still reads months later, after the card has been edited or
  withdrawn. Nothing else about your practice is sent.
- The hint button on a question is drawn like the "I don't know" beside
  it — an outline rather than a filled block. The two are the same sort of
  thing, and the filled one read as the louder of the pair.

## 0.34 — 8 September 2026

- Sync now brings every space you belong to up to date, not just your own
  cards and the courses you study. An administrator pressing it gets the
  latest of everything in Admin — who has signed in, who has practiced,
  what has been made — and a teacher gets their courses, decks and cards.
  Before, sync knew nothing about those screens: they refreshed
  themselves every forty-five seconds and when the window came back, and
  there was no way to ask for them now short of reloading the whole app.
- It reaches the spaces you are not looking at as well, so the one you
  switch to next is already current rather than fetching on arrival. If
  the space is on screen, it updates in place — no second request.
- The dot in the corner covers all of it: it stays amber until every part
  has finished, and turns red if any part failed. "Up to date" now means
  everything, not just the part sync used to cover.

## 0.33 — 8 September 2026

- Switching between Learning, Teaching and Admin no longer flashes
  "Working…". Two things caused it. The app threw away everything it knew
  about a space the moment you left it, so coming back meant fetching the
  whole site again from nothing; and it announced that wait the instant it
  began, however short it turned out to be. Now each space keeps what it
  was last showing and puts it straight back on screen, checking for
  changes quietly behind it — the same check that already runs every
  minute or so. Switching is instant after the first visit.
- When there is a real wait — a slow connection, a first visit — the app
  says so only after about half a second, and says it in the same place
  confirmations appear, floating clear of the page. Nothing on screen
  moves for it. Before, the message was a line above the tabs that shoved
  the whole page down and pulled it back a moment later.

## 0.32 — 8 September 2026

- Tapping anything on a phone no longer flashes a grey square. The flash
  was the browser's own, drawn as a rectangle over the whole button
  whatever shape the button actually was, so a round icon button, a pill
  and a rounded card all lit up as blocks. The app now draws the press
  itself: a light tint that takes the shape it is pressing, on buttons,
  pills, tabs, cards and the rows that open something. Text-only buttons
  like "Report this" get a rounded press area of their own, and holding a
  button no longer selects its label.
- A filled button no longer stays brightened after being tapped. On a
  touchscreen the hover look sticks to the last thing you touched, and
  this one had been left out of the rule that turns hover off there, so a
  Create or Save button looked busy long after it had finished.

## 0.31 — 8 September 2026

- A person's courses in Admin > People are grouped by what they do in
  them. "Teacher in" once, then the courses they teach; "Student in"
  once, then the courses they study. They used to be a run of badges with
  the role repeated in front of every course, so somebody in six courses
  meant reading the word "Student" six times to reach the six names —
  which are the part that differs. Each course now says what it teaches
  underneath its title, the way it does in the list you pick a course
  from, and somebody in none of them says "In no course" rather than
  showing nothing. Admin stays a badge: it is something a person is, not
  a course they are in.

## 0.30 — 8 September 2026

- Admin > Decks has a filter beside the search box: one button, which
  opens a list of everyone who has made a deck, with how many each of
  them made. Picking a name shows their decks and nothing else. Search
  already matched the maker's name, but only if you knew whose name to
  type, which is the thing you don't know when you are looking at decks
  made by six different people. Anything selected is dropped when the
  filter changes, so a bulk delete can never reach a deck the filter has
  taken off the screen.
- A person's card in Admin > People now says when they were last seen,
  when they last practiced, and when they last made or changed a card or
  a deck — each with the date and the time. They are three different
  questions: somebody who opens the app every morning and never practices
  looks exactly like a diligent student under one "last active" line, and
  a teacher whose course has gone quiet looks like a teacher who is still
  writing cards.
- Practising is recorded on the server the way nothing else about it is:
  the app says "some learning happened" and the server keeps the moment.
  What was practiced and how it went stay in the document on the device,
  which the server cannot read. The app says so at most once a quarter of
  an hour, so a long session is one small message rather than one per
  answer.
- The "Hasn't signed in yet" pill has gone from a person's card. The line
  underneath it says the same thing, beside the two questions it belongs
  with.

## 0.29 — 8 September 2026

- When you type a word correctly but without its vowel marks, the app
  says well done and adds "The harakat are above — worth a look." The
  marks were not above: because the answer was right, the app did not
  show the word, so the only thing on screen was the unmarked spelling
  you had just typed and the nudge pointed at nothing. The properly
  marked spelling is now shown, with the nudge directly under it. The
  same fix reaches the tone marks in Vietnamese and the niqqud in Hebrew,
  which say the same thing.
- Nothing about marking changes: typed marks still have to be right, and
  a course that requires them still marks a bare answer wrong.

## 0.28 — 8 September 2026

The people in a course are now one list rather than two.

- **Everyone appears once.** Teaching and studying are separate things
  someone can hold, and the old screen showed one list of teachers and
  one of students end to end — so a person doing both was listed twice,
  with two identical rows.
- **Each person's roles are two switches** rather than two badges you can
  only read. Switching one off drops just that role. Switching off the
  last one is the way out of the course, and it is the only thing that
  asks first.
- **Fixed: removing someone from one role removed them from both.** Both
  of those duplicate rows had a remove button, and both took the person
  out of the course entirely — so dropping a teacher silently unenrolled
  them as a student, with nothing in the confirmation to say so.
- **One way in.** "Assign a teacher" and "Enrol a student" were two
  buttons opening two pickers, neither showing what the person already
  was. There is one "Add someone" now, offering only people who are not
  in the course, and the role you switch on is the one they arrive with.
- **A new person can be created as both at once**, instead of being made
  with one role and then edited to add the other.
- Making someone a teacher does not quietly enrol them as a student. If
  they want the course's cards in their own practice, that is the second
  switch.

## 0.27 — 8 September 2026

- A course can be renamed. In Admin, open a course and its name now sits
  at the top with a Rename beside it. Only the name changes: the join
  codes, the people in it and the decks attached to it are all held
  against the course itself, not its title, so nothing has to be handed
  out again and nobody loses access.

## 0.26 — 8 September 2026

Nothing here changes what the app does. All three are about making the
next change less likely to break it, which an audit said was the weakest
thing about the code.

- **The tests now run themselves.** Every push and every pull request
  runs the linter, the tests, the harness that renders the app, and the
  build. Before this nothing ran unless someone remembered — and the one
  check that opens a session and answers a question was not even part of
  the test command, so it could go a week without running.
- **A linter, and the 130 things it found.** Among them: a key defined
  twice in the server, so one of the two had never done anything; a whole
  CSV export nothing offered; a deck filter left reading as though it
  still worked when nothing could set it; and a card-selection feature
  wired to nothing. All removed. Twenty-one hooks were reading values
  they had not declared — every one turned out to be deliberate, and each
  now says why in a sentence, so the next one that isn't will stand out.
- **The scheduling maths can be tested.** The part that decides when a
  card comes back had no tests and could not have any: it lived inside
  the screen file and read the clock as it went. It is now its own piece
  with the clock passed in, and thirty tests hold it to exact numbers —
  a good answer on a ten-day card gives twenty-five days, ease never
  falls below 1.3, a forgotten card is halved and comes back in ten
  minutes. Each was checked by breaking the maths on purpose and
  confirming the tests noticed.
- **What happens when two devices disagree.** The sync tests only ever
  merged things that did not conflict. There are now tests for a phone
  and a laptop editing the same card: which edit wins, what is kept, and
  — written down plainly rather than glossed — what is lost. The list of
  exercise types those tests ran against had been copied by hand and had
  been wrong by two for months; it is taken from the real list now.

## 0.25 — 8 September 2026

- In the menu in the top right, "Sync now" is a button with a stroke, and
  it is the only part of that row you can tap. The whole row used to
  start a sync, so reading how sync was getting on — which is what the
  row is there for — meant risking the thing it was reporting.
- The app's name in the top left no longer looks like a button. It sat
  between two real buttons wearing the same pill, the same stroke and the
  same shadow, so it read as the third control in the row. It keeps a
  soft ground behind it, because a fixed name over a scrolling page is
  unreadable without one, but nothing else.

## 0.24 — 8 September 2026

- The English meaning and the romanisation are now sized as the Latin
  they are, rather than at sizes meant for Arabic. Every size in the app
  was chosen by eye against Arabic, which spends part of its height on
  the harakat above and the tails below; Latin puts nearly all of its
  height on the line, so the same number came out looking bigger. The
  meaning was reading louder than the word being learnt, which is
  backwards. It now takes the same reduction Vietnamese already takes —
  Vietnamese being Latin — so in a Vietnamese course the word and its
  meaning come out at one size again, as they should.
- The word being taught does not move by a pixel, in any language.
- The question still sits exactly as far below its instruction as it did,
  whichever field fills it. A smaller line has less space above it, so a
  smaller meaning would have crept upward; it is given that space back.

## 0.23 — 8 September 2026

- The stylesheet no longer knows what Arabic is. Where a piece of the
  taught script was drawn, the stylesheet used to name an Arabic typeface
  and right-to-left as what to use if the language had not reached it.
  Arabic was the only language for a long time, so that read as a
  sensible safety net; with three languages it means anything the
  language fails to reach still looks finished, and looks Arabic. It now
  falls back to the interface typeface reading left to right, so a
  language that goes missing looks like the fault it is. A test refuses
  any new fallback, so the old shape cannot come back quietly.
- Fixed: the app's own name at the top of the sign-in screen — مُفْرَدات
  — was being drawn in the typeface of whatever language you were
  learning, so a Vietnamese learner saw an Arabic word rendered in a
  Latin face, and it changed size with the language too. It is the
  product's name rather than anything you are studying, so it now keeps
  its own face at its own size whatever you are learning.
- Fixed: the box you type your answer into was aligned to the right,
  which is where Arabic and Hebrew begin but where Vietnamese ends — so
  Vietnamese was typed into a right-aligned field. It now aligns to
  wherever the language you are learning begins, which leaves Arabic and
  Hebrew exactly as they were.
- Fixed: the internal component gallery drew its sample card with no
  typeface of its own and relied on that same Arabic safety net. It uses
  the real Arabic language description now, like the app does.

## 0.22 — 8 September 2026

- Each language now renders at a size tuned to its script. A font size
  sets the box a letter sits in, not the height of the letter, and how
  much of that box a script fills differs — Arabic leaves room above for
  harakat and below for the tails of ب and ج. Every size in the app was
  tuned by eye against Arabic and then shared with every language, so
  Vietnamese came out oversized. Each language now says how much to
  multiply by: Arabic is 1, so nothing about it moves by a single pixel,
  and Vietnamese is 0.78. Hebrew says nothing and so renders unchanged,
  which is also the proof that adding a language never means touching the
  stylesheet.
- Fixed: in the learner's own card editor, the preview of the word was
  drawn in the interface typeface at the size of a statistic, instead of
  in the script's own face at its own size.

## 0.21 — 7 September 2026

- In a practice session, the question and the verdict are now grey rather
  than full-strength text — the same grey the app already uses for
  secondary writing. The verdict's green and red are gone with it: the
  words say which it was, and a wrong answer no longer meets a wall of red
  at the moment it is least wanted.
- The question sits closer under its instruction, and the answer sits
  further below the box you typed in.
- The on-screen keyboards keep their layout at any width. A row of letters
  never folds in half now — the keys share the row and the type steps down
  to fit, so the top row of an Arabic or Hebrew keyboard is where anyone
  who has used one would look for it. The row of word-labelled keys —
  space, clear, hide — still wraps, because "space" cannot shrink to the
  width of a letter.
- Admin → App has a new section, "A question and an answer": every named
  piece of the two practice screens, with what it is and an example of
  what it holds. Naming the piece is the quickest way to ask for a change
  to either screen. A test keeps the list and the screens in step, in both
  directions.

## 0.20 — 7 September 2026

- "Israeli Hebrew" is now called "Modern Hebrew" wherever the language is
  named.
- The selected tab — Home, Progress, Cards, Courses, and the tabs in the
  Teaching and Admin spaces — carries a dark grey outline, so which one
  is current reads at a glance rather than by shade alone. The stylesheet
  had asked for this outline all along, but in a colour that was never
  defined, and a border in a colour that does not exist is quietly thrown
  away. That is why it kept not appearing. The colour exists now.
- The same mistake had also taken the highlight off the select-mode button
  and picked tiles, and left fifteen other rules naming an "ink" colour
  that inherited whatever was around them. All three colours are defined
  now, and a check fails the build if any colour the stylesheet uses is
  ever left undefined again.

## 0.19 — 7 September 2026

- Tapping "I don't know" no longer says "Incorrect. The correct answer
  is:" — nothing was offered to be incorrect. It says "The answer is:",
  in the ordinary text colour rather than the red of a miss.
- The verdict always fits on one line. "Incorrect. The correct answer
  is:" is 496px wide at full size and a phone's column is 288px, so the
  verdict now takes its size from the screen — about 16px on the narrowest
  phone, 20px at 390px, the full 28px from 540px up — and every verdict on
  a given screen is that one size.
- The box you type an answer into is one height whichever language you
  are typing: 64px, a little over what the English box was, and well under
  the 102px the script box was. Each script keeps its own type size.
- Editing a card: the taught-language field and the English field each
  have a + at the end to add another accepted answer, and a − to take one
  away. Several answers are still stored the way they always were — with
  a slash between them — so the checker and every existing card are
  untouched; the slash is simply no longer something a teacher types.

## 0.18 — 7 September 2026

- **Hebrew.** The app now teaches Modern Hebrew alongside Palestinian
  Arabic and Huế Vietnamese. A teacher can make a Hebrew course, deck and
  cards; a student who joins one is switched to Hebrew and sees it right
  to left in a Hebrew typeface, with the standard Israeli keyboard and a
  separate row of niqqud. Marking works the way Arabic's does: type the
  bare letters or the fully pointed spelling and either is accepted, but
  niqqud you do type have to be right. A beginner who types כ at the end
  of a word is not marked wrong for ך — that's a leniency a teacher can
  tighten. After an answer, "Built on the same root" gathers the family:
  כָּתַב shows כּוֹתֵב, מִכְתָּב and כְּתִיבָה.
- The Marking settings in App preferences now belong to the language you
  are learning. They were Arabic's two, written out by hand and shown to
  everyone — a Vietnamese learner was asked about harakat, and Vietnamese's
  own tone-marks setting had no control at all. Each language now shows
  its own; Hebrew's are niqqud and final letters.
- Importing cards: a table headed with a language's own column names
  ("Hebrew", "Pronunciation note") is read as a table — only "Arabic" used
  to be recognised — and the worked example and placeholder are in the
  language you are learning. The importer also asks the language which
  cell holds the word, rather than checking for Arabic letters.
- The card editor and the bulk-import screens no longer say "Arabic"
  where they meant whichever language you are learning.
- The course-language picker in course settings fits a third name on a
  phone: it now wraps onto a second row instead of running off the
  screen.

## 0.17 — 7 September 2026

- The foot of an exercise screen no longer has a line across its middle:
  "Can't listen right now" and "Flag a problem" sit on the same ground as
  the buttons below them, with one edge at the top of the whole foot. Both
  now carry an icon — a crossed-out speaker and a flag — and both sit
  centred between that edge and the buttons.
- New wording after an answer. A miss says "Incorrect. The correct answer
  is:" and hands over to the answer below it. A hit rotates through
  "Correct!", "Good job!", "Nicely done!" and "Great!" in order, so a long
  session does not say the same word twenty times.
- The verdict is large again — 28px — and the same size in every exercise.
- What else is worth knowing about a card now opens on a tap. Under the
  answer there is a small "Learn more" with a chevron; the box was open by
  default and put five blocks of context between you and the Continue
  button. It opens closed on every new question.

## 0.16 — 7 September 2026

- "Can't listen right now" is now plain text with no outline or fill, like
  "Flag a problem", and sits pinned just above the buttons at the foot of
  the question screen. It used to be a bordered button in the middle of
  the page, which read as a fourth thing to do with the question rather
  than a way past it.
- "Flag a problem" moves to that same place on the answer screen: pinned
  above the Continue bar instead of trailing below the answer, where a
  long answer meant scrolling to reach it. Its menu now opens upward.
- The verdict — "That's right", "Not quite — here it is" — is smaller, and
  is now always smaller than the answer it introduces. At its old size it
  was bigger than the answer in four of the five shapes an answer takes.

## 0.15 — 7 September 2026

- In a practice session, the question is now asked at the same size and
  the same distance below the instruction whatever the exercise is. It
  used to be sized by whichever field the exercise happened to put there:
  the same card was asked at 44px as a word to translate, 25px as a
  meaning to write out, and 19px in grey as a romanisation — the size and
  colour of a hint, for the one thing on the screen that is the question.
  The gap under the instruction moved with it, between 18px and 33px.
- A listening question's Play button now starts exactly where a written
  question's first letter does, so switching between the two no longer
  shifts the screen.
- The size still gets smaller on a narrow screen and smaller again with
  the phone keyboard up. Those are about the room available, not about
  the exercise.

## 0.14 — 7 September 2026

- Card tiles on the Progress tab now open the card when you tap one — the
  same full-screen card the Cards tab shows. They were the one place in
  the app where a small card told you how well you knew it and then had
  nothing to say when you asked to see it. The tiles in Learning → Cards,
  Teaching → Cards and inside a deck already opened, and still do.
- Those progress tiles are also reachable with a keyboard now: Tab to one,
  press Enter.

## 0.13 — 7 September 2026

- The Cards tab, in both Learning and Teaching, now shows the same small
  tile the progress screen uses: the word, its meaning, and the date it was
  added — nothing else. The deck names, the number of forms, the number of
  recordings and the language are gone from the tile; they are all still on
  the card itself when you open it. Three tiles fit on a row on an ordinary
  phone, two on a very narrow one, where one and a half used to.

## 0.12 — 7 September 2026

- In Admin → App → the components, "where it's used" now names screens
  instead of files: "App preferences", "Editing a card", "The menu in the
  top right", grouped under Learning, Teaching and Admin. The file names
  and line numbers are gone, and a place that turns up several times on
  one screen is one line with a count.

## 0.11 — 7 September 2026

- Reload works on the first press. It used to reload the page while the
  old copy of the app was still in charge, so the old version came back
  and only a second press got you the new one. It now waits for the new
  version to take over — and says "Reloading…" while it does, so the
  press does not look like it did nothing.

## 0.10 — 7 September 2026

- A picker now comes in two widths that mean different things. The
  compact one takes only the width its labels need, with every option as
  wide as the longest — it is what Appearance, Sounds and the rest of the
  settings use. The full-width one fills the space it is given, for a
  picker in a narrow column or a menu.
- The chosen option is a flat fill. Its translucent green edge read as a
  glow around it rather than as an edge.

## 0.9 — 7 September 2026

- Picking between two or three options now looks like one control: a
  track holding the options side by side with the chosen one filled in,
  rather than three separate buttons of which one happened to be green.
  Everywhere one is used — Appearance, Sounds, Hints, on-screen keys, the
  sort-and-filter bar, the teaching screens.
- The sort-and-filter bar puts each label above its picker instead of
  beside it, so the options have room to sit in one row.

## 0.8 — 7 September 2026

- Loud is louder, and the four sounds you hear in a session — right,
  wrong, "I don't know", and moving to the next question — are longer and
  easier to notice. The next-question tick was a 45ms blip at the top of
  the register and was inaudible over almost anything; it is now a short
  two-note turn.
- The Test button in App preferences is a normal-sized button with a play
  icon, and it plays a right answer followed by a wrong one — the two you
  actually hear — rather than ending on the end-of-session fanfare.
- Appearance in the top-right menu is now three options side by side with
  the current one lit, instead of one button that cycled through them and
  made you tap twice to go back one.
- Every component in Admin → App → the components carries a number, and
  each specimen under it carries that number and its own — 12, 12.1, 12.2
  — so a change can be asked for by number.
- "Hide the components" now sits exactly where "Show the components" was,
  rather than at the far end of fifty components.
- A row of buttons that cannot fit on one line now puts the last one on a
  second row instead of running off the edge of the screen, with each
  button's own label still on a single line. The bar in a practice
  session is the exception: it shrinks its type as before, because it is
  pinned to the foot of the screen with a measured amount of room
  underneath it.

## 0.7 — 6 September 2026

- "Practice" is spelled the same way everywhere in the app.
- In Teaching → Decks, editing a deck: ticking a course now updates the
  tick straight away instead of waiting until you leave the screen and
  come back, and nothing is shared with a course until you press Save. The
  screen says how many courses are waiting to be added or removed.

## 0.6 — 6 September 2026

- Opening a tab or a screen now starts at the top of it. Reading halfway
  down a list and then moving somewhere else used to hand you the new
  place already scrolled into its middle, past whatever it opens with.

## 0.5 — 6 September 2026

- A student who is in a course that has no cards is no longer told to join
  a course. All three screens that can be empty — Home, Progress and Cards
  — now say *"You're in 1 course, but there are no cards in it yet"*,
  counting the courses they are actually in, and the Join a course button
  appears only for someone who is not in one.

## 0.4 — 6 September 2026

- The version line in the top-right menu has a **Check** button. It asks
  the server there and then, so after a merge you can sit on the menu and
  press it rather than closing and reopening the menu, which was the only
  way to re-check before. If a newer build turns up, the line says so and
  the button becomes Reload; if not, it tells you you're on the latest.

## 0.3 — 6 September 2026

- On the answer screen, everything that is not the answer — where the word
  turned up, how it's written, how it's pronounced or what it means, how it
  sounds, and the words built on the same root — now sits together in one
  inset box instead of trailing down the page. "This is how it sounds" used
  to be three blocks below its own siblings; it has joined them.
- Nothing animates when the answer appears. The question and the answer box
  used to shrink and fade over a quarter of a second; they now stay exactly
  as they were.

## 0.2 — 6 September 2026

- In a practice session, Continue moved to the bar pinned to the foot of
  the screen — the same one that carried the hint, "I don't know" and
  Check a moment earlier. A long answer can no longer push the way on out
  of reach.
- The three buttons in that bar sit closer together and closer to the
  edges, and the room that buys goes into the buttons themselves, which
  are now a size or so larger on every phone.

## 0.1 — 6 September 2026

The first numbered release. Everything before it was identified only by its
commit, which is still shown underneath the number.

- The version line in the top-right menu now leads with a release number
  instead of a commit hash. The hash stays beneath it, because it is the
  only thing that can tell you whether a deploy has actually reached your
  device — and the menu still offers Reload when it has not.
- A practice session lost its card: the question and answer sit directly on
  the page, and the answer bar is pinned to the bottom of the screen, above
  the device keyboard.
- The hint button stays put after it is tapped, so a hint can be hidden
  again.
- Feedback sounds are louder, and preferences now offer loud, soft or off.
- Buttons never wrap onto a second line: a crowded row shrinks to fit.
- Words are taught in the phrases you recorded — fill the gap, and hear it
  in a phrase — and Arabic words built on the same root are shown together
  after an answer.
- Cards can be sorted and filtered by recordings, number of forms, when
  they were added and when they were last changed.
- Saving a card, deck or course says so.
