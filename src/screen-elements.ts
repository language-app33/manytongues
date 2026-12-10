/*
 * The elements of a question and an answer.
 *
 * Every named piece of the two practice screens, with what it is and what
 * it looks like filled in. It exists so a change can be asked for by name
 * — "make question-prompt-text bigger" — instead of by description, which
 * is how "the big word at the top" came to mean three different things in
 * three different rounds.
 *
 * The names are the data-el attributes the screens actually carry, and
 * tests/screen-elements.test.mjs fails if this list and the screens
 * disagree in either direction: a name here that no longer exists, or an
 * element added to a screen and never written down.
 *
 * Plain data in a plain module, so the test can read it without a build
 * step and the gallery can render it.
 */

export const BOTH = "On both screens";
export const QUESTION = "The question screen";
export const ANSWER = "The answer screen";
export const END = "The screen at the end";
export const SPACES = "Learning, for someone in more than one space";

/* [name, what it is, an example of what it holds] */
export const SCREEN_ELEMENTS: [string, [string, string, string][]][] = [
  [BOTH, [
    ["card", "The whole exercise block — everything between the progress bar and the buttons at the foot.", ""],
    ["leave-session", "The ✕ at the top left, which offers to end the session.", ""],
    ["trial-strip", "Across the top of a teacher's Practise as a student, the end screen included: what it is, and Exit, which goes back to teaching (0.787; worded so since 0.791; Exit since 0.793).", "Practising as a student · nothing is recorded"],
    ["session-count", "How far through you are, or the clock in a timed session.", "3 / 20 · 4:35"],
    ["session-progress", "The bar beside it, which fills as the session goes on.", ""],
    ["session-pause", "The small button after the bar in a timed session, which stops the clock and starts it again.", ""],
    ["session-paused", "What stands in for the question while a timed session is paused, with the way to carry on.", "Paused · Carry on"],
  ]],
  [QUESTION, [
    ["question-instruction", "The line telling you what to do. The same shape in every exercise.", "Write in English"],
    ["question-form-tag", "Which form is being asked, only where the question could not otherwise say — written from its meaning, or with another form of the card among the tiles: only what tells it from the others, in whole words.", "feminine plural"],
    ["question-clue", "Which card the question means, where another card the learner studies shows the same word or the same meaning: the teacher's clue, or the other card's answer ruled out.", "not patience"],
    ["question-fill-tag", "What a word dropped into a sentence is, where its English could be more than one form of it. Only then; nothing on most sentences.", "Your name: plural"],
    ["set-caption", "Under a personal set's picture, when the question asks for the learner's own word for it (0.631): the name of whoever is in the picture.", "Lan"],
    ["set-voice", "Under the play button, where the teacher said who is speaking on the recording (0.631): one name, or two where a word and a name were recorded by different people.", "Recorded by Mai"],
    ["question-prompt", "The block being asked about. A word, a phrase with a gap in it, a play button, or a conversation, depending on the exercise.", ""],
    ["question-prompt-text", "The words inside it, when it is words. One size in every exercise.", "كِتاب"],
    ["question-prompt-meaning", "Under a scene's sentence with a word missing: what the sentence means — as the clue while the word is typed, and once answered whichever way it was asked, where it stays. Only where the sentence has its English.", "I went to school today"],
    ["verb-tense", "On a verb practice: one tense of the verb laid out by person — on the left the whole form in English, who it is about included; on the right the whole form in the language, its pronoun included, with how it is said under it. One row a person, two forms spelt the same included.", ""],
    ["verb-row-english", "In a row of the tense (0.652): the whole form in English, who it is about included.", "She writes"],
    ["verb-row-form", "In a row of the tense (0.652): the whole form in the language, its pronoun from the Pronouns screen included where there is one.", ""],
    ["verb-reveal", "On Read the forms: a form's pronunciation, blurred until tapped — or, for a form with a recording and no pronunciation written, Play to check (0.661).", "btaakul"],
    ["verb-recording", "On Read the forms, once a form is uncovered: its recording, to hear how it is said (0.661).", ""],
    ["verb-read-mark", "On Read the forms, once a pronunciation is uncovered: whether you had read that form right. Each form is marked on its own.", "Read it right · Misread"],
    ["verb-read-before", "On Read the forms come back for the forms misread: under each form read right the first time, which is shown and not asked again (0.806).", "Read right last time"],
    ["verb-tiles", "On Fill the row: the forms as tiles, one a person, to put beside each person in the table above.", ""],
    ["question-verb-person", "On Change the person: who to write the form for, under the form you start from.", "Now for: she"],
    ["scene", "The conversation, on a dialog question: as much of it as the question shows.", ""],
    ["scene-line", "One turn in it — who spoke, and what they said.", ""],
    ["scene-speaker", "Whose turn it is. One colour per speaker, for the whole scene.", "Layla"],
    ["scene-line-text", "The line itself, in the language being taught.", "السَّلامُ عَلَيْكُم"],
    ["scene-line-said", "How that line sounds. On a scene read through, once its line is tapped (0.797).", "as-salaamu 3alaykum"],
    ["scene-line-meaning", "What that line means. On the answer, and on a scene read through once its line is tapped (0.794) — never while a line is being asked.", "Peace be upon you"],
    ["scene-text", "A text, on a scene question that is one: its sentences as one paragraph, in the language being taught, with nobody's name over them.", "الكتاب كبير"],
    ["scene-text-said", "How the whole text sounds, or the sentence's. On a read-through once the text or sentence is tapped (0.797).", "il-kitaab kbiir"],
    ["scene-text-meaning", "What the whole text means, or the sentence's. On a read-through once the text or sentence is tapped (0.794).", "The book is big."],
    ["scene-text-recordings", "A button for each sentence of the text that has a recording. Absent where none has.", ""],
    ["scene-turn", "The gap where your turn goes, on the question that asks for it.", ""],
    ["answer-order", "The scrambled lines, on the question that asks for the scene in order. Tap them into place.", ""],
    ["answer-holes", "The whole text with the words its teacher hid taken out and numbered, on the two questions that ask for them back.", ""],
    ["answer-hole-tile", "One missing word of a text with holes, as a tile. Tapped, it fills the next hole.", ""],
    ["answer-hole-input", "The box a missing word of a text with holes is typed into, one word at a time, with Next word beside it.", ""],
    ["answer-holes-shown", "A text with holes once answered: every hole holding the right word, and a missed one followed by what was given, struck through.", ""],
    ["question-marks-tip", "Under a word or sentence shown without its harakat, in the learner's first three sessions with one: says that tapping a word puts them back.", "Tap a word to see its harakat"],
    ["word-bare", "A word shown without its harakat, once its meaning is known, or in any sentence. Tapping it puts them back for this question, which then counts as a near miss.", "كتاب"],
    ["word-marks-lent", "A word whose harakat were put back by tapping it. They stay for the rest of the question.", "كِتاب"],
    ["word-new", "A word in a sentence that another module teaches and the learner has not learnt yet, underlined with dots. Tapping it opens what its card says; before answering, that counts as a hint.", "a word, underlined"],
    ["word-new-sheet", "The sheet a tap on such a word opens: the word, how it is said, its English, its description and its picture, whichever the card has.", "A word from another module"],
    ["word-new-lat", "How the word is said, in the sheet.", "ktiir"],
    ["word-new-en", "What the word means, in the sheet. Not where the course shows no English.", "a lot"],
    ["word-new-note", "The teacher's description of the card, in the sheet.", "Very, or much; after the word it describes."],
    ["reveal-marks", "Over options that are shown without their harakat: puts them back on every option at once, and the question counts as a near miss. Only where the hint button already holds another nudge — none does today; elsewhere the hint button does this.", "Show the harakat"],
    ["song", "The player above a text that has a song: play, back and forward ten seconds, and a bar to drag.", ""],
    ["song-line", "One line of a text timed to its song, a line to a row: lit while it is sung, and tapped while the song plays, the song goes to it.", ""],
    ["scene-tap-hint", "Under the heading of a scene read through (0.794): says what tapping a line, a sentence or the text shows — once for how it sounds, again for what it means (0.797). Absent where there is nothing behind a tap.", "Tap a line once for how it sounds, again for what it means"],
    ["scene-line-play", "Beside a line of a scene that has a recording, towards the middle of the page (0.797): plays it, and never opens the line.", ""],
    ["answer-match", "The matching grid: the words on one side, the meanings on the other.", ""],
    ["match-word", "One word in it, waiting to be paired.", "كِتاب"],
    ["match-meaning", "One meaning in it. Two of them match no word at all.", "book"],
    ["match-sound", "In the grid of recordings, the play button standing where a word would. A target of its own, drawn long: tapping it only plays the word, and tapping the rest of the tile pairs it like any other tile.", ""],
    ["match-form-tag", "On a tile, which form of its card it is. Only where two forms of one card are in the grid, and on both the word and the meaning.", "plural"],
    ["answer-self", "The two answers to \"could you follow all of it\". Nobody else was in the room, so the reader marks it.", ""],
    ["question-verb-meaning", "On Who is it?: what the verb means, with nobody in it — the card's own meaning, so it does not give the person away.", "to keep"],
    ["question-context-meaning", "On a gap-fill, what the phrase means — up from the start when choosing, behind the nudge when typing, and there once answered either way. Heard rather than read, the word's own meaning.", "book"],
    ["hint-button", "The question-mark button in the bar at the foot. Reveals the nudge, and puts it away again. Where the options or tiles are shown without their harakat, the nudge is the harakat on every one of them, and the question counts as a near miss.", "Show meaning"],
    ["hint-value", "The nudge, once revealed.", ""],
    ["hint-value-text", "The nudge itself — whichever field the exercise reveals.", "kitaab"],
    ["quiet-button", "The way past a question you cannot hear. Only on listening questions.", "Can't listen right now"],
    ["answer-box", "The block you answer in. One height whichever language you are typing.", ""],
    ["answer-input", "The field inside it, declared as the language being typed.", ""],
    ["numeral-pad", "Under the field, where the answer is written in the language's own figures: a key for each of the ten, and a colon for a clock.", "٠١٢٣٤٥٦٧٨٩"],
    ["answer-choices", "The picker that replaces it when the answer is one of a few.", ""],
    ["dont-know-button", "Gives up on the question and shows the answer.", "I don't know"],
    ["check-button", "Marks what you typed.", "Check"],
  ]],
  [ANSWER, [
    ["verdict", "What happened. Rotating praise when right; one fixed line when not. Larger when the praise is all the screen has to show.", "Nicely done! · Incorrect. The correct answer is: · The answer is:"],
    ["verdict-reason", "Why it was marked that way, when there is something worth saying.", "Right letters, wrong harakat"],
    ["verdict-typo", "Says a right answer in English was one letter out, above the spelling it should have had.", "One letter out — counted as right. It is spelt:"],
    ["verdict-usual", "Says a right answer was written the textbook's way where people usually say it another way — in Palestinian Arabic, \"in\" or \"at\" before \"the\" — and gives the everyday form.", "Right. People usually say أنا بالشغل."],
    ["verdict-article", "Says a word card's answer was right with the article where the card has none, or without it where the card has it, and shows how the card has it.", "Right. The card has it as كتاب."],
    ["verdict-hinted", "Says so when a right answer was written with the nudge up, on the questions whose nudge is the answer said another way.", "Right — but the transliteration was on screen, so this one counts as a near miss and comes round again."],
    ["verdict-meaning-lent", "Says so when a right answer's meaning was opened on the answer, in a course with little translation: it counts as a near miss.", "Right — but the meaning was shown, so this one counts as a near miss and comes round again."],
    ["reveal-answer-meaning", "In a course with little translation, the English meaning on the answer is behind this tap. Opening it makes a right answer a near miss.", "Show the meaning"],
    ["verdict-word-lent", "Says so when a right answer was given after looking up a word from another module in the sentence.", "Right — but you looked up a word from another module, so this one counts as a near miss and comes round again."],
    ["verdict-marks-lent", "Says so when a right answer was given after putting back the harakat on a word being read without them.", "Right — but the harakat were shown, so this one counts as a near miss and comes round again."],
    ["answer-value", "The right answer. Shown only when you got it wrong or asked to see it — except on choosing a missing word, where the options themselves show it.", ""],
    ["question-prompt-filled", "On a missing word once answered: the word put back in the sentence, highlighted in green.", ""],
    ["answer-choice-right", "On choosing a missing word once answered: the tick on the right option, which turns green.", "✓"],
    ["answer-choice-wrong", "The cross on the option picked, where it was wrong; that option turns red.", "✗"],
    ["answer-value-text", "The right answer itself, in whichever language was asked for.", "كِتاب"],
    ["answer-person", "On Who is it?: every person the form is about, once answered — every one of them is to be ticked, two where two persons are spelt the same.", "you (m) · she"],
    ["also-heading", "The tap that opens everything else worth knowing, closed on every new answer (0.678).", "Learn more"],
    ["also", "The box under it: whichever of the blocks below the card has.", ""],
    ["also-row", "Two of the short blocks side by side — how it is pronounced beside how it sounds.", ""],
    ["also-context", "Where the word turned up, with its label and the phrase.", ""],
    ["also-context-label", "The small line naming that block.", "Where it turned up"],
    ["also-context-text", "The phrase the word appeared in, as the teacher recorded it.", "الكتاب كبير"],
    ["also-context-meaning", "What the phrase means.", "the book is big"],
    ["also-phrase-said", "On a question with a gap in a phrase or sentence, once answered: how the whole of it is pronounced, not only the missing word.", ""],
    ["also-phrase-said-label", "The small line naming that block.", "How the whole phrase is pronounced"],
    ["also-phrase-said-text", "The phrase or sentence in Latin letters.", "il-kitaab kbiir"],
    ["also-script", "How it is written, when the question was heard rather than read.", ""],
    ["also-script-label", "The small line naming that block.", "How it's written"],
    ["also-script-text", "The word written out, for a question that was only heard.", "كِتاب"],
    ["also-hint", "The field the question never showed — the hint's, where the exercise offers one, and otherwise whichever of the three the prompt and the answer did not use.", ""],
    ["also-hint-label", "Its label, which names the field.", "How it's pronounced"],
    ["also-hint-text", "The field itself — the meaning, or how it is pronounced.", "kitaab"],
    ["also-figures", "A number in the digits the language writes it in, on a number question, where they are not the ones on the screen — or, asked from those, in the digits English uses.", ""],
    ["also-figures-label", "The small line naming that block.", "In Eastern Arabic numerals"],
    ["also-figures-text", "The number in those digits.", "٤٧"],
    ["also-audio", "How it sounds, with a play button.", ""],
    ["also-audio-label", "The small line naming that block.", "How it sounds"],
    ["related-words", "Words related to this one — sharing a root, or told apart only by tone.", ""],
    ["related-words-label", "What the language calls that relation.", "Built on the same root"],
    ["related-word", "One of those words, with what it means.", "كُتُب — books"],
    ["answer-form-tag", "Which form of the card was asked, on every question about a card with more than one form, in whole words. The question says it only where it has to.", "feminine"],
    ["answer-fill-tag", "The same, beside the answer: what the word dropped into the sentence was, where its English could be more than one form of it.", "Your name: plural"],
    ["answer-grammar", "Which of the accepted answers they wrote, where the card takes more than one and they differ in something the language names.", "You wrote the feminine one."],
    ["bare-note", "A nudge when a right answer was typed without its marks, only where the box cannot show the word with them (it normally does, from 0.802).", "The harakat are above — worth a look."],
    ["card-note", "The teacher's own note on the card, if there is one.", ""],
    ["flag-button", "Opens the list of what can be wrong with the question, and closes it again.", "⚑ Flag a problem"],
    ["flag-menu", "The screen it opens, titled Flag a problem: one card per kind of problem, each with a line saying when to pick it, the box for saying more, and Send at the foot.", ""],
    ["flag-menu-lede", "The line at the top of that screen, saying why reporting one is worth the half minute.", "Any issue or feedback you report helps us improve the app."],
    ["flag-note", "Tell us what happened — under the four options, for whichever is picked.", ""],
    ["flag-note-need", "Beside that heading: Optional, or Required when Something else is picked.", "Optional"],
    ["flag-note-input", "The box you type it into. Something else is not sent until there is something in it.", ""],
    ["continue-button", "The way on, in the bar at the foot.", "Continue"],
  ]],
  [END, [
    ["what-moved", "The cards this sitting moved up a level, cleared, or learnt, each with its little level bar and tonight’s steps lit, and what was just done and what is next; the count of them leads the line under the score (0.837). Left out altogether when none moved.", "key — got the meaning ✓ · next: spotting it"],
    ["keep-going-button", "Starts another session the way this one was started — the same deck, unit or prep, practice, weak spots or not seen lately, or the same cards, kind and length built by hand — dealt afresh. Above Done, and only when that session would have something to ask.", "Keep going"],
    ["done-button", "Back to the home screen.", "Done"],
    ["back-to-teaching", "In place of Keep going and Done at the end of Practise as a student: back to the deck or course it was started from (0.787).", "Back to teaching"],
  ]],
  [SPACES, [
    ["show-first-steps", "In the You menu, in Teaching only: brings a teacher's first steps back to Home, with their ticks, once they were hidden or finished (0.789).", "Show first steps"],
    ["where-you-are", "The button at the right of every tab's title, and of the app's name on Home (0.601, 0.670): the place, the mode and the languages once some are off; on a phone the languages are left to the sheet. It opens the sheet that changes them. Not there for someone with nothing to choose.", "Lingua · Teaching · Arabic only"],
    ["where-place", "A row of the sheet behind where you are: Super admin, All your spaces, or one of your spaces. Beside each space's name, Learn, Teach and Admin, as far as you can do each there; a space where you only learn has none, and its name takes you to learn there.", "Main · Learn Teach"],
    ["stranded", "The page someone sees when they have no space to open: suspended in, removed from or gone from each of theirs, with a box for an invitation link or a course code.", "You're suspended in Lingua."],
    ["path-home", "On Home, above the card and Practice (0.617): one line per course with a path — the course, its current unit and that unit's stages. It opens the unit.", "Arabic 101 · Unit 3 of 8 · Family · Words 4/6 · Sentences 1/5"],
    ["progress-path", "On Progress, above the module tiles: each course's units in order, each Finished, Current, Locked or Opened by your teacher.", "1. Greetings · Finished"],
    ["set-waiting", "On Home, above the card and Practice (0.630): how many pictures of a personal set still wait for the learner's answer, with Answer to give them.", "3 pictures in Our family are waiting for your answer."],
    ["focused-training", "On Home, at the right of Practice (0.650): the dumbbell, which opens Focused training — Weak spots, Not seen lately, Build a session, Set a goal (Prep mode from 0.671 until 0.681) and the sessions you kept. From the student's second day of practice (0.667).", ""],
    ["training-intro", "At the top of Focused training (0.668): one short line saying what the screen is for (the dumbbell drawing over it went in 0.675). Under it since 0.671, Weak spots and Not seen lately side by side, then Build a session and Set a goal (Your goal once one is set), side by side since 0.681 and full width before; each with a line saying what it is and, since 0.675, an icon (beside its name since 0.681). Under them since 0.680, a rule and the heading Saved sessions over the tiles of the sessions kept, where a Saved sessions button opened a screen of them.", "Practise with a goal in mind."],
    ["home-fact", "On Home, under the progress ring (0.664): the card with a shape in the logo's style and a fact about a dialect or regional language, ending in an icon that opens the fact's source. It turns after every finished session. It had a small title until 0.665, and is not there while a prep is set (0.673). Until the student's second day of practice it holds the logo's loops and a welcome instead (0.666).", "By one estimate, only 2.5% of Italians spoke standard Italian when Italy unified in 1861."],
    ["practice", "On Home, under the card (0.664): the main button, Practice, with a play symbol and a short line inside it saying what it will deal. It was Start session.", "Practice · 6 to review · 3 in progress"],
    ["unit-page", "The top of a unit's page: where it stands, its stages, and Practise this unit where it is open, or where a link the teacher shared opened it (0.845).", "Current · Words 4/6 · Sentences 1/5"],
    ["module-page", "The top of a deck's page, opened from Progress or from a link the teacher shared (0.845): Practice this module, a session over its cards.", "Practice this module"],
  ]],
];

/* The naming scheme, stated once where the names are listed. */
export const NAMING = [
  ["<name>", "the block — what moves, and what spacing belongs on"],
  ["<name>-label", "the small line above it, where there is one"],
  ["<name>-text", "the words inside, where they are words"],
];

