
type Node = React.ReactNode;

/* One place a component is used, as `npm run components` records it. */
interface Use {
  file: string;
  line: number;
  where: string;
}
/*
 * The component gallery.
 *
 * Every reusable piece in shared.tsx, rendered for real and labelled with
 * the name you would type to ask for it. Written against the live
 * components rather than described in prose, so it cannot quietly go out of
 * date the way a written list does: rename a prop and this stops looking
 * right, which is the point.
 *
 * It is a reading tool, not a test. Nothing here talks to the server, and
 * every handler is local, so clicking about in it changes nothing.
 */

import React, { useState } from "react";
import { COMPONENT_USES } from "./component-uses.js";
import { SCREEN_ELEMENTS, NAMING } from "./screen-elements.ts";
import { TEXT_STYLES, TYPE_SCALE } from "./text-styles.ts";
import type { TextStyle } from "./text-styles.ts";
import { LANGUAGES, scriptVars } from "./languages.ts";
import {
  Button,
  CardReadout,
  CardTile,
  CheckList,
  ChipPick,
  ClipList,
  ConfirmModal,
  Empty,
  Field,
  FilterBar,
  FilterMenu,
  MoreMenu,
  Help,
  Icon,
  IconButton,
  ItemList,
  KeysButton,
  LanguageRadio,
  LanguageTag,
  Lede,
  Meta,
  ModeSelector,
  Notice,
  PlayButton,
  SearchBox,
  Section,
  Segmented,
  Stat,
  Switch,
  TabPanels,
  Tabs,
  TileChoice,
  Tile,
  TileNote,
  plural,
  useSnackbarState,
  ReachBar,
} from "./shared.tsx";

/* Every icon the set has, so a name can be picked by eye. Kept in step with
   Icon itself: a name missing from here renders as a blank square, which is
   visible rather than silent. */
const ICON_NAMES = [
  "add", "search", "close", "delete", "edit", "tune", "filter", "english", "englishLittle", "sort", "size", "check",
  "back", "save", "folder", "cards", "person", "group", "key", "download",
  "verify", "play", "pause", "view", "select", "school", "copy", "refresh",
  "mic", "remove", "chevronDown", "chevronUp", "menu", "help", "theme",
  "language", "lock", "unlock", "image", "camera",
];

/* One list of forms, the card's own word first — a card as the app has
   held one since 0.138. Whatever a language declares about a word sits on
   the form that word is, not on the card. */
const SAMPLE_CARD = {
  id: "sample", note: "", lang: "ar-PS", tags: ["Lesson 1"],
  forms: [
    {
      id: "g1", ar: "كِتَاب", en: "book", lat: "kitaab", clips: [],
      number: "singular", gender: "masculine", classifier: "",
    },
    { id: "g2", ar: "كُتُب", en: "books", lat: "kutub", clips: [] },
  ],
};

/* The same card with a different word in front, for the specimens that
   want one. */
const sampleWord = (word: Record<string, unknown>) => ({
  ...SAMPLE_CARD,
  forms: [{ ...SAMPLE_CARD.forms[0], ...word }, ...SAMPLE_CARD.forms.slice(1)],
});
/* The real pack, not a hand-written stand-in. A specimen with no font
   stack used to inherit an Arabic one from the stylesheet; nothing
   does now, so a specimen that wants the script has to name a
   language like the app does. */
const SAMPLE_LANG = LANGUAGES["ar-PS"];

/*
 * Where a component is used, in the app's own words.
 *
 * The generator records the file and the function a use sits inside,
 * which is the truth but not an answer to "where would I see this?".
 * This table turns each of those into the screen or section you would
 * open to look at it, grouped by the part of the app it belongs to.
 *
 * A name missing from here still appears — its function name, spaced out
 * and sentence-cased — under the part its file belongs to. That is worse
 * than a real name but better than a gap, and it means adding a screen
 * does not silently drop it from this list.
 */
const LEARN = "Learning — the student's app";
const TEACH = "Teaching";
const ADMIN = "Admin";
const START = "Signing in";
const PARTS = "Inside another component";

const PLACES: Record<string, [string, string]> = {
  /* The learner's app */
  ArabicTrainer: [LEARN, "The app around everything else"],
  host: [LEARN, "Every screen · the bar saying there's no connection"],
  AccountPanel: [LEARN, "Account settings"],
  OwnEmail: [LEARN, "Settings · your account's email"],
  AccountSettings: [LEARN, "Account settings"],
  DeviceMedia: [LEARN, "Account settings · Recordings and pictures on this device"],
  CloseAccount: [LEARN, "Account settings · Closing your account"],
  ClaimAdmin: [LEARN, "Account settings · Becoming the administrator"],
  AppPreferences: [LEARN, "App preferences"],
  SettingsScreen: [LEARN, "Settings"],
  SetQuestions: [LEARN, "A personal set · the list to learn from, the question asked once for each picture, and your answers in Settings"],
  AppVersion: [LEARN, "Settings · the version and the check for a newer one"],
  CornerMenu: [LEARN, "The menu behind your initial, in the bar at the foot of the window"],
  PlacePicker: [LEARN, "Choosing the space and the languages, in the menu behind your initial"],
  Guide: [LEARN, "How it works"],
  AfterAnswer: [LEARN, "A practice session · after answering"],
  ReportScreen: [LEARN, "Flag a problem, and Share feedback in the You menu"],
  FeedbackScreen: [LEARN, "You menu · Share feedback"],
  ShotPicker: [LEARN, "Flag a problem and Share feedback · adding screenshots"],
  ShotThumbs: [ADMIN, "A report's screenshots, small, and one full size"],
  AlsoBox: [LEARN, "A practice session · what else is worth knowing"],
  AudioPrompt: [LEARN, "A practice session · playing a recording"],
  Scene: [LEARN, "A practice session · a conversation"],
  NewWordSheet: [LEARN, "A practice session · a word from another module, tapped in a sentence"],
  Field: [LEARN, "A practice session · several right answers, one under the other"],
  SceneOrder: [LEARN, "A practice session · putting a scene in order"],
  TextHoles: [LEARN, "A practice session · putting the missing words back into a whole text"],
  TextSong: [LEARN, "A practice session · the song above a whole text that has one, read through or answered with holes"],
  MaybeSong: [PARTS, "The song above a whole text, where the question shows one"],
  LineClip: [LEARN, "A practice session · hearing one line of a song: play it, again, or slower"],
  WhoSays: [LEARN, "A practice session · the word for \u201cI\u201d and the word for \u201cyou\u201d, each put in its place"],
  WordOrder: [LEARN, "A practice session · putting the words of a line in the order they were sung"],
  SongBar: [PARTS, "The player of a text's song: play, ten seconds back or forward, and a bar to drag"],
  ReadSong: [PARTS, "A text's song on its card's page: its name, its length and a player"],
  HolesAnswer: [LEARN, "A practice session · a whole text with holes, answered: the right words where they stood"],
  ScenePart: [LEARN, "A practice session · playing a part"],
  TextChoices: [LEARN, "A practice session · choosing an answer from a few"],
  MatchGrid: [LEARN, "A practice session · matching pairs"],
  ManualSessionSheet: [LEARN, "Building a session by hand"],
  FocusedTrainingSheet: [LEARN, "Focused training · behind the dumbbell on Home: weak spots, not seen lately, building a session, prep mode, and the sessions you kept"],
  TrainingChoice: [LEARN, "Focused training · one of its choices, with its icon, its name and a line saying what it is"],
  SheetAction: [PARTS, "One row of a three-dots panel: a saved session's Start or Delete, a module's Export"],
  SavedTiles: [LEARN, "Focused training · the sessions you kept, one row each, with what each is, how much of it is learnt (or for a Catch up how much is due, or a tick when nothing is), and a panel to start, see its progress, edit, pin to Home or delete it; and on Home, the pinned ones, the same rows with a play mark and a shorter line, and a hold to unpin"],
  HomeCard: [LEARN, "Home · the card under the progress ring: a shape in the logo's style and a fact about how language varies, with its source"],
  BrandMark: [LEARN, "The app's logo: on its tile in light mode, its loops alone in dark mode"],
  TabTitle: [LEARN, "The title at the top of each tab, with the app's logo beside it"],
  ItemsTab: [LEARN, "The Cards tab"],
  ItemSheet: [LEARN, "The Cards tab · one card's details"],
  CardScreen: [LEARN, "Opening a card from a tile"],
  CardLadder: [LEARN, "Opening a card from a tile · where it is on the ladder"],
  SessionResult: [LEARN, "The end of a practice session · what moved, under the score"],
  TenseLadder: [LEARN, "Opening a verb from a tile · where each of its tenses is"],
  ProgressTab: [LEARN, "The Progress tab"],
  Lately: [LEARN, "The Progress tab · what moved today and this week"],
  ModuleScreen: [LEARN, "The Progress tab · one module, with when it could be learnt"],
  UnitScreen: [LEARN, "A course's path · one unit, its words and sentences"],
  SavedRing: [LEARN, "Focused training and Home · the ring at the start of a saved session's row: how much of it is learnt, how many are due for a Catch up, or a tick when none are"],
  PathHomeLine: [LEARN, "Home · a course's current unit"],
  PrepScreen: [LEARN, "Focused training · Set a goal (Prep mode until 0.681), getting modules learnt by a date"],
  PrepLine: [LEARN, "The home screen · how long is left to prep, and whether your pace gets you there"],
  ReviewItem: [LEARN, "The Progress tab · one card"],
  StudentCourses: [LEARN, "The Courses tab"],
  ArabicField: [LEARN, "Writing in the language you are learning"],
  RecordingsField: [LEARN, "The recordings on a card"],
  ClipPlayer: [LEARN, "Playing a recording"],
  BulkAddSheet: [LEARN, "Adding several cards at once"],
  ChunkFallback: [LEARN, "While a screen is still loading"],

  /* Teaching */
  TeachSpace: [TEACH, "The Teaching space"],
  TodoSection: [TEACH, "Teaching\u2019s Home \u00b7 To do, what is waiting on you"],
  CoursesPage: [TEACH, "Teaching\u2019s Home, under To do, and a learner\u2019s Courses"],
  CourseSettings: [TEACH, "Course settings"],
  NewModule: [TEACH, "Making a new module"],
  OpenRow: [TEACH, "New module \u00b7 each kind, with its picture and what it is"],
  CardTile: [PARTS, "A card's tile \u00b7 what stands for a missing meaning, a picture or a recording"],
  ExportScreen: [TEACH, "Exporting cards or modules"],
  ImproveScreen: [TEACH, "Improve \u00b7 held on a module's Quality tab: a text for an LLM, and its answer checked"],
  ImproveCheck: [TEACH, "Improve \u00b7 the LLM's cards, each accepted, edited or rejected, and the score they would give"],
  ImproveEdit: [TEACH, "Improve \u00b7 one of the LLM's cards, edited in a short form"],
  ImportScreen: [TEACH, "Importing cards or modules"],
  LockMark: [TEACH, "A locked module's padlock"],
  CardEditor: [TEACH, "Editing a card"],
  WordEditor: [TEACH, "Editing a card · a word or phrase"],
  VerbEditor: [TEACH, "Editing a card · a verb"],
  NounEditor: [TEACH, "Editing a card · a noun"],
  AttachedEditor: [TEACH, "Editing a card · a word with attached pronouns"],
  TableEditor: [TEACH, "Editing a card · a word with a table of its forms beside it"],
  SceneEditor: [TEACH, "Editing a card · a conversation"],
  NewCardKind: [TEACH, "Making a card · which of the three kinds it is (no longer opened)"],
  KindBlock: [TEACH, "Editing a card · the Content tab: what kind of card it is"],
  WordKind: [TEACH, "Editing a card · what kind of word it is"],
  WordGrammar: [TEACH, "Editing a card · what is true of the word itself"],
  NounKindRow: [TEACH, "Editing a noun · whether it works like a book, grapes or water"],
  ListenerRow: [TEACH, "Editing a sentence · who it is said to"],
  WordGrammarRow: [TEACH, "Editing a card · what is true of the word itself, shut to its answer"],
  NameBlock: [TEACH, "Editing a card · what to call a verb"],
  TableBlock: [TEACH, "Editing a card · the table a card carries"],
  SceneBlock: [TEACH, "Editing a card · the scene"],
  TurnBlock: [TEACH, "Editing a card · one line of a scene"],
  SceneKindField: [TEACH, "Editing a card · whether a scene is a conversation or a text"],
  CastChoice: [TEACH, "Editing a card · who each blank of a line is"],
  WhoseName: [TEACH, "Editing a card · whose name a name in a sentence is"],
  CastBlock: [TEACH, "Editing a card · who is who in a scene"],
  SentencePicker: [TEACH, "Editing a card · picking a sentence card as a line"],
  CapitalsLine: [TEACH, "Editing a card, In sentences · the tick for whether its English keeps its capital letters in a sentence"],
  BasicBlock: [TEACH, "Editing a card · the Basic tab: the name, the box for an advanced card, the word and its modules"],
  CardHero: [TEACH, "A card being read · the card itself at the top: its word, how it is said, what it means"],
  DescriptionBlock: [TEACH, "Editing a card · Basic, or More on an advanced card · the word's description in the language itself, and its English"],
  MeaningsBlock: [TEACH, "Editing a card · More · the other cards with the same word or meaning, the clue, and adding another"],
  CarryAsk: [TEACH, "Editing a card · on saving, whether a spelling or recording fix also goes onto the cards with the same word and a different meaning"],
  OtherCard: [TEACH, "Editing a card · another card shown inside a question or note: its picture, word, English and modules"],
  LooksLike: [TEACH, "Creating a card · the note under the word that it looks like a card you already have"],
  HoleWords: [TEACH, "Editing a text, or Add cards · A text · the words of a sentence to hide in the whole text with holes"],
  PlainOffer: [TEACH, "Creating a card, or Add cards · under a word typed with its article, the offer to save it without"],
  FormBlock: [TEACH, "Editing a card · one form"],
  PronounTable: [TEACH, "Editing a card · the pronouns on the end of a form"],
  AddFormButton: [TEACH, "Editing a card · adding a form"],
  NothingAsked: [TEACH, "Editing a card · the warning that none of it is drilled"],
  SentenceEditor: [TEACH, "Editing a card · a sentence"],
  ReadForms: [TEACH, "Reading a card · a word's forms as a table: each form's words, English and recordings"],
  TabPanel: [TEACH, "Reading a card · the line at the foot of a tab naming what is not filled in, with Add them"],
  BlanksBlock: [TEACH, "Editing a card · the In sentences tab (Blanks on a sentence): its groups, its exact name, a sentence's blanks"],
  BlankChip: [TEACH, "Editing a card · one blank, and the words that fill it"],
  BlankBar: [TEACH, "Editing a card · putting a blank into a field"],
  BlanksGuide: [TEACH, "Editing a card \u00b7 how blanks work, under a sentence with two of them"],
  BlankScreen: [TEACH, "Editing a card · choosing which blank to put in"],
  RangeTicks: [TEACH, "Editing a card · choosing which number ranges a blank covers"],
  IdBox: [TEACH, "Editing a card · the ID it answers to"],
  TagList: [TEACH, "Editing a card · its tags"],
  TagSheet: [TEACH, "Editing a card · the sheet custom tags are chosen in"],
  PickSheet: [TEACH, "Editing a card · the sheet a kind of word or a card's modules are chosen in"],
  RenameAsk: [TEACH, "Editing a card · renaming an ID or a tag"],
  StripAsk: [TEACH, "Editing a card · taking a tag off every card"],
  RecordingOverlays: [TEACH, "Editing a card · recording a form"],
  ModuleSwitch: [TEACH, "Editing a card · which modules it is in"],
  ModulePickScreen: [TEACH, "Putting cards in modules · a card being written, or selected cards"],
  Nudge: [TEACH, "An empty part of a module, course or card, inviting you to fill it"],
  Heed: [TEACH, "A module or course · something to put right, in one line and a dotted button"],
  ChoiceSwitch: [TEACH, "Editing a card · its kind of word, and a built session's mode"],
  BlankNameBox: [TEACH, "Editing a card · naming a blank nobody has named yet"],
  VerbTable: [TEACH, "Filling in a verb's forms"],
  Alternatives: [TEACH, "Editing a card · several accepted answers"],
  ScriptAnswers: [TEACH, "Editing a card · each answer and how it is said"],
  WordsUsed: [TEACH, "Editing a card · the words a phrase teaches"],
  ScriptInput: [TEACH, "Editing a card · writing in the language"],
  Recordings: [TEACH, "Editing a card · its recordings"],
  RecordingScreen: [TEACH, "Editing a card · making a recording"],
  ClipDrop: [TEACH, "Editing a card · making a recording · dropping files"],
  SpeakerLine: [TEACH, "Making a recording · who is speaking, and Change"],
  SpeakerSheet: [TEACH, "Making a recording · choosing or adding who is speaking, and their accent"],
  RecordingsTab: [TEACH, "Material · Recordings, the voices and accents of the space"],
  VoiceScreen: [TEACH, "Material · Recordings · one voice: their name, accent and recordings"],
  RecordingRun: [TEACH, "Recording a module's missing words, one after another"],
  FillInScreen: [TEACH, "Cards · Select · Fill in, card by card: the boxes to tick, then each card, then its sentences · and Add cards, for new ones"],
  FillCard: [TEACH, "Fill in cards · one card, with the boxes that were ticked"],
  FormHere: [TEACH, "Fill in cards · one form of the card, with the boxes that were ticked"],
  RecordHere: [TEACH, "Fill in cards · recording a word where it stands"],
  ModuleRecordings: [TEACH, "A module's recordings · what is missing, what is recorded, and recording the rest"],
  AskSheet: [TEACH, "A module's recordings · asking somebody without an account to record"],
  LinkScreen: [TEACH, "Recordings · what came back through a link, to hear and keep"],
  GuestRecording: [LEARN, "What somebody sent a link to record sees"],
  AccentSheet: [TEACH, "Material · Recordings · naming an accent"],
  ImageScreen: [TEACH, "Editing a card · adding a picture"],
  AddCardsScreen: [TEACH, "Add cards · new cards one after another, or a text"],
  SongTiming: [TEACH, "Timing a text's lines to its song: the song plays and each line is tapped as it begins · inside the song's field"],
  SongScreen: [LEARN, "A song the learner has heard, to listen to again with each line's meaning · Home, under Your songs"],
  ReadAgainRow: [LEARN, "Home · Read again, the texts and conversations finished"],
  ReadAgainScreen: [LEARN, "A finished text or conversation, to read again · Home, under Read again"],
  PracticeDaysScreen: [LEARN, "Settings · Practice days, and the one quiet reminder"],
  QuickRound: [LEARN, "Focused training · Quick round: a minute of hearing learnt words"],
  WaysScreen: [LEARN, "The questions about how you like to learn, after signing up or once on opening the app"],
  WayPicture: [LEARN, "The questions about how you like to learn: the icon beside each answer"],
  SavedProgress: [LEARN, "Focused training · a saved session, Progress: where its cards stood over time, by days, weeks or months"],
  SongField: [TEACH, "A text's song, to add, hear, replace or remove · Add cards, A text, and the text's editor"],
  TextCheck: [TEACH, "Add cards · A text · its lines, its new words and what still needs you, before Publish"],
  InviteClass: [TEACH, "A course's People · Invite your class"],
  ShareModule: [TEACH, "A module's three dots · Share with a student"],
  FirstStepsBlock: [TEACH, "Teaching's Home · first steps for a new teacher"],
  PictureViewer: [TEACH, "Reading a card · its pictures full screen, swiped through"],
  PictureRow: [TEACH, "Reading a card · a row of its pictures, each opening full screen"],
  HeroKind: [TEACH, "Reading a card · the grey line under the word: what it is and its grammar"],
  HeroSentence: [TEACH, "Reading a card · a sentence in the box at the top, its blanks as chips"],
  PillText: [TEACH, "Reading a card · a sentence's words with its blanks as chips"],
  StoredImage: [TEACH, "Editing a card · a picture on a form"],
  ModuleQuality: [TEACH, "A module's quality · the score, and what would raise it"],
  QRow: [TEACH, "A module\u2019s quality \u00b7 one card under a suggestion, and what it lacks"],
  CourseModules: [TEACH, "A course · its units and decks, in one Modules list"],
  MoveUnits: [TEACH, "A course · putting its units in order, saved on Apply"],
  AddSheet: [TEACH, "A panel of things to add: decks to a course, or a unit to courses"],
  PracticeSection: [TEACH, "A course · which exercises its students are asked"],
  CourseWordSets: [TEACH, "A course · whose numbers and pronouns its students get"],
  SetSection: [TEACH, "A personal set: its wording, the decks of words to choose from, words said with the name and what is asked"],
  PronounsEditor: [TEACH, "A language's pronouns, written once"],
  PeopleEditor: [TEACH, "Who says what to whom, in a language whose \u201cI\u201d and \u201cyou\u201d depend on both"],
  EndingsEditor: [TEACH, "A language's attached pronouns, written once, and the words they are practised on"],
  NumberSystemEditor: [TEACH, "A language's number system"],
  ReviewLine: [TEACH, "A card · where its sentences stand with review (slim, as one line, while the card is read)"],
  ReviewScreen: [TEACH, "Reviewing a card's sentences"],
  SentenceText: [TEACH, "Reviewing a card's sentences · one sentence"],
  OverCeiling: [TEACH, "Reviewing a card's sentences · too many to read"],
  NarrowBlank: [TEACH, "Reviewing a card's sentences · narrowing a blank"],
  ReportsScreen: [TEACH, "Reports from students"],
  NumbersTab: [TEACH, "A language's number system · its parts, the clock, and the way to corrections"],
  DoneTick: [TEACH, "A language's number system · the tick on a finished part"],
  FetchingSystems: [TEACH, "A language's number system · while it is fetched"],
  FixScreen: [TEACH, "A language's number system · correcting how a number is said"],
  SampleRows: [TEACH, "A language's number system · numbers as a student will be asked them"],
  PartBlock: [TEACH, "A language's number system · a section of a part's screen"],
  ConnectingScreen: [TEACH, "A language's number system · the words between a number's pieces"],
  PartScreen: [TEACH, "A language's number system · one part, on a screen of its own"],
  WordGrid: [TEACH, "A language's number system · the words a part is built out of, a panel per number"],
  GrammarToggles: [TEACH, "Editing a card · what is true of the whole word, as toggles"],
  TwoWordsBlock: [TEACH, "A language's number system · choosing one word before a noun where two were written"],
  CountedSection: [TEACH, "A language's number system · the noun cards a part counts with"],
  PartModules: [TEACH, "A language's number system · the modules that hold a part"],
  PartTags: [TEACH, "A language's number system · the tags a part fills blanks under"],
  TimesTab: [TEACH, "A language's number system · telling the time"],
  PeriodsSection: [TEACH, "A language's number system · the parts of the day"],
  AgreementFields: [TEACH, "Editing a card · the forms a word takes beside a noun"],
  FormFields: [TEACH, "Editing a card · one form, under its name"],
  FormsSection: [TEACH, "Editing a card · the section its forms live in"],
  CellFields: [TEACH, "Editing a card · one cell of a table, in the fewest boxes"],
  ExampleFields: [TEACH, "Editing a verb · the examples its subjunctive is practised in"],
  TenseExampleFields: [TEACH, "Editing a verb · the examples its other tenses are practised in"],
  SubjunctiveEnglish: [TEACH, "Editing a sentence · the English for a verb blank that takes the subjunctive"],
  ReferenceField: [TEACH, "Editing a card · what is kept about a word and never asked"],
  PracticeList: [TEACH, "Editing a card · Exercises · what is practised, form by form"],
  WrittenOutScreen: [TEACH, "A language's number system · one number written out by hand"],
  TryItScreen: [TEACH, "A language's number system · checking a number"],
  InContext: [TEACH, "The In context tab"],
  ModulesOrCards: [TEACH, "Material and My space · Modules or Cards, and which side you are in"],
  MeaningSplits: [TEACH, "The Cards tab · cards with more than one meaning, to split or keep"],
  TryExercises: [TEACH, "A card · trying an exercise on it"],
  CodeBox: [TEACH, "A code to hand out"],

  /* Admin */
  AdminSpace: [ADMIN, "The Admin space"],
  SpacesTab: [ADMIN, "Super admin · Spaces"],
  EveryonePeople: [ADMIN, "Super admin · People in every space"],
  EveryReport: [ADMIN, "Super admin · Reports from every space"],
  DailyCounts: [ADMIN, "Super admin · App · how many people"],
  OutOfPlace: [ADMIN, "Super admin · App · people on a course of a space they aren't in"],
  TeacherUsage: [ADMIN, "Super admin · App · how teachers use the app"],
  Figure: [ADMIN, "Super admin · App · a figure with its name"],
  OwnSpace: [ADMIN, "People · deleting your space"],
  SpaceFace: [ADMIN, "People · your space's name, logo and address"],
  SpaceStorage: [ADMIN, "People, and a space's own screen · how full it is"],
  StorageMeter: [ADMIN, "How full a space is"],
  BeforeInviting: [ADMIN, "Around every invitation · what to do before the first one"],
  NightlyLine: [ADMIN, "Super admin · Backup · whether the nightly copy is working"],
  PersonActions: [ADMIN, "The People list · a person's new key, suspending and removing"],
  PersonFold: [ADMIN, "Lists of people · one person, folded under their name"],
  NewKeyNote: [ADMIN, "Lists of people · a new sign-in key, shown once in the person's tile"],
  ReportList: [ADMIN, "The Reports tab · learners' reports about cards"],
  useConfirm: [ADMIN, "Admin · the question asked before something is done"],
  InviteLink: [ADMIN, "The People tab · the space's invitation link"],
  FormerMembers: [ADMIN, "The People tab · Former members"],
  OthersWork: [TEACH, "Deleting a module or card someone else made"],
  LeaveSpace: [LEARN, "Settings · leaving your space"],
  SpaceScreen: [ADMIN, "The Spaces tab · one space"],
  SpaceExtras: [ADMIN, "The Spaces tab · a space's storage and export"],
  SpaceLine: [LEARN, "The You menu · the space you are in"],
  SpaceBadge: [LEARN, "A space's logo or initials, in a small square"],
  PlaceButton: [LEARN, "Where you are · the line at the top of every page"],
  WhereSheet: [LEARN, "Where you are · the sheet: places, modes and languages"],
  JoinSheet: [LEARN, "The home screen · joining a course with a code or an invitation link"],
  StrandedPanel: [LEARN, "Signed in with no space to open: suspended, removed or left"],
  BackupScreen: [ADMIN, "App · backing up and restoring"],
  RestoreResult: [ADMIN, "App · what a restore did"],
  BackupFlow: [ADMIN, "App · backing up and restoring"],
  ClearScreen: [ADMIN, "App · clearing the site"],

  /* Before you are signed in */
  Onboarding: [START, "Signing in and joining a course"],
  SignInFrame: [START, "The sign-in page · its top and foot"],
  SignInPage: [START, "The sign-in page"],
  NewRow: [START, "The sign-in page · the ways in for somebody new"],
  BackLink: [START, "The sign-in page · the way back"],
  TeacherSignUp: [START, "The sign-in page · a teacher opening a space"],
  CodeEntry: [START, "Anywhere an email is confirmed · typing the six-digit code"],

  /* Components built out of other components. Where you see them depends
     on where that one is used, which its own entry answers. */
  Button: [PARTS, "A button"],
  StatusMenu: [PARTS, "A card's status"],
  IconButton: [PARTS, "An icon button"],
  PlayButton: [PARTS, "A play button"],
  ClipRow: [PARTS, "A recording in a list"],
  CardReadout: [PARTS, "A card's details"],
  ReadSound: [PARTS, "A card's details · how it sounds"],
  ReadBlanks: [PARTS, "A card's details · the blanks it leaves"],
  ItemList: [PARTS, "A searchable list"],
  SearchBox: [PARTS, "A search field, with a cross to clear it"],
  FilterBar: [PARTS, "What Sort or Filter opens onto"],
  SortSheet: [PARTS, "A list's Sort panel, which waits for Apply"],
  FilterMenu: [PARTS, "One filter, in the toolbar"],
  TileChoice: [PARTS, "One of a few, as tiles with a picture · a course's How much English"],
  MoreMenu: [PARTS, "Three dots, opening a menu of actions"],
  ModeSelector: [PARTS, "Choosing a mode · drawn nowhere yet"],
  TabPanels: [PARTS, "What is under a row of tabs, one tab at a time"],
  Tabs: [PARTS, "A row of tabs"],
  Screen: [PARTS, "A full screen"],
  SpaceFrame: [PARTS, "The Teaching and Admin frame"],
  Snackbar: [PARTS, "The message that appears and goes"],
  useSnackbarState: [PARTS, "The message that appears and goes"],
  ReachBar: [PARTS, "No connection, with Retry"],
  ReachSnackbar: [PARTS, "No connection, with Retry, then You're back online!"],
};

/* Not in the table: say something readable rather than nothing, and put
   it under whichever part of the app its file belongs to. */
const FILE_PART: Record<string, string> = {
  "ArabicTrainer.tsx": LEARN,
  "spaces.tsx": TEACH,
  "card-editor.tsx": TEACH,
  "number-system-editor.tsx": TEACH,
  "clock.tsx": LEARN,
  "shared.tsx": PARTS,
  "gallery.tsx": ADMIN,
};

export function placeOf(use: Use) {
  const known = PLACES[use.where];
  if (known) return { part: known[0], name: known[1], known: true };
  const spaced = String(use.where || "")
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/^./, (c) => c.toUpperCase());
  return { part: FILE_PART[use.file] || LEARN, name: spaced || "Somewhere in the app", known: false };
}

/* Every place it is used, gathered by part of the app. Several uses in
   one place become one line with a count, because "six times on the
   preferences screen" is the useful shape, not six identical rows. */
function groupUses(uses: Use[]) {
  const byPart: Map<string, Map<string, number>> = new Map();
  for (const use of uses) {
    const { part, name } = placeOf(use);
    if (!byPart.has(part)) byPart.set(part, new Map());
    const places = byPart.get(part) || new Map();
    places.set(name, (places.get(name) || 0) + 1);
  }
  /* A fixed order, so the list reads the same way every time and the
     student's app comes first. */
  const order = [LEARN, TEACH, ADMIN, START, PARTS];
  return order
    .filter((part) => byPart.has(part))
    .map((part) => ({
      part,
      places: [...(byPart.get(part) || new Map()).entries()]
        .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
        .map(([name, count]) => ({ name, count })),
    }));
}

function Uses({ name }: { name: string }) {
  const uses = COMPONENT_USES[name];
  /* Hooks and helpers have a row but no call sites gathered for them. */
  if (!uses) return null;
  if (!uses.length) {
    return <Meta>Nothing uses it yet.</Meta>;
  }

  return (
    <details className="at-galuses">
      <summary>
        Where you'll see it <span className="at-galcount">{uses.length}</span>
      </summary>
      {groupUses(uses).map((group) => (
        <div className="at-galpart" key={group.part}>
          <div className="at-galpartname">{group.part}</div>
          <ul className="at-galwheres">
            {group.places.map((place) => (
              <li key={place.name}>
                <span className="at-galwhere">{place.name}</span>
                {place.count > 1 ? <span className="at-galtimes">{place.count}</span> : null}
              </li>
            ))}
          </ul>
        </div>
      ))}
    </details>
  );
}

/*
 * Numbers to point at.
 *
 * Every entry gets one, and every specimen inside it gets the entry's
 * number and its own — 12, 12.1, 12.2 — so a change can be asked for by
 * number instead of by describing which of four buttons is meant.
 *
 * Counted during the render rather than written down beside each entry:
 * hand-numbered, inserting one component in the middle would renumber
 * everything below it by hand, which is the kind of edit that gets done
 * wrong once and then trusted. The counter is made fresh at the top of
 * each render, so a second render counts from one again and the numbers
 * are the document order every time.
 */
/* The running numbers for a row and the specimens inside it. */
interface Tally {
  /** Which row, counting from the top of the gallery. */
  row: number;
  /** Which specimen inside that row. */
  n: number;
}

const GalleryCount = React.createContext<Tally | null>(null);

function Row({ name, what, note, children }: { name: string; what?: Node; note?: Node; children?: Node }) {
  const uses = COMPONENT_USES[name];
  const tally = React.useContext(GalleryCount);
  const id = tally ? (tally.row += 1) : 0;
  /* Specimens number within their entry, so the count restarts here — and
     it has to be a new object every render, not a remembered one: kept,
     it carried on counting from wherever the last render left it, and the
     first specimen was numbered 1.3 after two re-renders. */
  const spec = { n: 0, row: id };
  return (
    <div className="at-galrow" id={`c${id}`}>
      <div className="at-galhead">
        <span className="at-galid">{id}</span>
        <code className="at-galname">{name}</code>
        {uses ? <span className="at-galtotal">{plural(uses.length, "use")}</span> : null}
      </div>
      {what ? <Help className="at-mb2">{what}</Help> : null}
      <GalleryCount.Provider value={spec}>
        <div className="at-galdemo">{children}</div>
      </GalleryCount.Provider>
      {note ? <Meta>{note}</Meta> : null}
      <Uses name={name} />
    </div>
  );
}

/* A labelled specimen inside a row, so a variant can be pointed at by
   name rather than by position. */
function V({ label, children, wide }: { label?: Node; children?: Node; wide?: boolean }) {
  const spec = React.useContext(GalleryCount);
  const id = spec && spec.row ? `${spec.row}.${(spec.n += 1)}` : "";
  return (
    <div className={`at-galv${wide ? " wide" : ""}`}>
      <div className="at-galvlabel">
        {id ? <span className="at-galid sub">{id}</span> : null}
        {label}
      </div>
      <div className="at-galvbody">{children}</div>
    </div>
  );
}


export function ScreenElements() {
  return (
    <div className="at-els">
      <Lede>
        Every named piece of a question and an answer. Ask for a change by
        name — “make question-prompt-text bigger” — rather than by
        description.
      </Lede>
      <div className="at-elnaming">
        {NAMING.map(([k, what]) => (
          <p key={k}>
            <code>{k}</code> {what}
          </p>
        ))}
        <p className="at-hint">
          A block holding something other than words names what it holds
          instead: answer-box holds answer-input, never an answer-box-text.
          Names describe the role, not the wording, so rewriting a sentence
          leaves its name alone.
        </p>
      </div>
      {SCREEN_ELEMENTS.map(([screen, rows]) => (
        <section className="at-elgroup" key={screen}>
          <p className="at-elscreen">{screen}</p>
          {rows.map(([name, what, example]) => (
            <div className="at-elrow" key={name}>
              <code className="at-elname">{name}</code>
              <p className="at-elwhat">{what}</p>
              {example ? <p className="at-elexample">{example}</p> : null}
            </div>
          ))}
        </section>
      ))}
    </div>
  );
}

/*
 * The text styles, drawn at the size they are drawn at in the app.
 *
 * A specimen is the real class on a real element, so the sizes on this
 * screen are the app's sizes rather than a picture of them — and the
 * number beside each one is measured off that specimen rather than
 * copied out of the stylesheet, which is what makes a token, a calc and
 * a script's own scale all answer in pixels.
 */

/* The pack the script specimens are laid out with — the real one, as the
   trainer lays a question out. */
const TEXT_LANG = LANGUAGES["ar-PS"];

function Specimen({ style }: { style: TextStyle }) {
  const Tag = (style.tag || "p") as "p";
  const body = (
    <Tag className={style.cls} data-ts={style.name}>
      {style.example}
    </Tag>
  );
  const inner = style.wrap ? <div className={style.wrap}>{body}</div> : body;
  if (!style.script) return inner;
  /* The same three things the trainer sets on the app root, so a script
     size resolves here exactly as it resolves there. The face as well as
     the scale: a rule that takes its font-family from an inline style in
     the app — a card's word, a tile's script — would otherwise be drawn
     in the interface face and read as the wrong thing entirely. */
  return (
    <div
      className="at-tsscript"
      style={{
        "--sfont": TEXT_LANG.fontStack,
        "--sdir": TEXT_LANG.direction || "ltr",
        ...scriptVars(TEXT_LANG),
      } as React.CSSProperties}
    >
      {inner}
    </div>
  );
}

export function TextStyles() {
  const host = React.useRef<HTMLDivElement | null>(null);
  const [sizes, setSizes] = useState<Record<string, string>>({});

  React.useLayoutEffect(() => {
    const root = host.current;
    if (!root || typeof window === "undefined" || !window.getComputedStyle) return;
    /* Nothing worth measuring where the app's own stylesheet has not been
       applied — a test renderer, or the moment before the CSS lands. Every
       element would answer with the browser's own default and the list
       would read 16px all the way down, which is worse than no number at
       all. The token is the proof the stylesheet is in scope. */
    if (!window.getComputedStyle(root).getPropertyValue("--fs-md").trim()) return;
    const found: Record<string, string> = {};
    for (const el of root.querySelectorAll("[data-ts]")) {
      const name = el.getAttribute("data-ts");
      const px = parseFloat(window.getComputedStyle(el).fontSize);
      /* A tenth of a pixel, because a calc against a script's scale lands
         between whole ones and rounding it away would make two different
         sizes read as one. */
      if (name && px) found[name] = `${Math.round(px * 10) / 10}px`;
    }
    setSizes(found);
  }, []);

  return (
    <div className="at-ts" ref={host}>
      <Lede>
        Every size a person actually reads, drawn here at the size it is
        drawn at in the app. Ask for a change by the name in{" "}
        <code>code</code> — “at-hint is too small” — rather than by
        describing which grey paragraph is meant.
      </Lede>
      <Help>
        The number beside each name is measured off the specimen next to it,
        so it is the size on this screen rather than what the stylesheet was
        written to say. Where the two are written differently — a named
        size, or a calculation against the script's own scale — the
        stylesheet's own words are underneath.
      </Help>

      <p className="at-eyebrow at-mt5">The named sizes</p>
      <Help className="at-mb3">
        The scale the stylesheet declares at the top. Much of the app writes
        its size out in pixels instead, which is why the list below is
        longer than these six.
      </Help>
      <div className="at-tsscale">
        {TYPE_SCALE.map(([token, size]) => (
          <div className="at-tsscalerow" key={token}>
            <code className="at-tsname">{token}</code>
            <span className="at-tssize">{size}</span>
            <span className="at-tsruler" style={{ fontSize: `var(${token})` }}>
              Aa
            </span>
          </div>
        ))}
      </div>

      {TEXT_STYLES.map(([group, styles]) => (
        <section className="at-tsgroup" key={group}>
          <p className="at-eyebrow">{group}</p>
          {styles.map((style) => (
            <div className="at-tsrow" key={style.name}>
              <div className="at-tshead">
                <code className="at-tsname">{style.name}</code>
                <span className="at-tssize">{sizes[style.name] || style.size}</span>
              </div>
              {/* The stylesheet's own words, where they are not simply the
                  number already shown — there is nothing to add by
                  printing 14px twice. */}
              {(sizes[style.name] || style.size) !== style.size ? (
                <code className="at-tsdecl">{style.size}</code>
              ) : null}
              <p className="at-tswhat">{style.what}</p>
              <div className="at-tsspec">
                <Specimen style={style} />
              </div>
            </div>
          ))}
        </section>
      ))}
    </div>
  );
}

export function ComponentGallery() {
  /* Its own, not the app's: a snackbar raised from here should behave
     exactly like a real one — appear at the foot of the screen, be
     replaced by the next, and go on its own — without any of it being
     mistaken for something the app actually did. */
  const demo = useSnackbarState();
  const [keys, setKeys] = useState(false);
  const [order, setOrder] = useState("added");
  const [orderDown, setOrderDown] = useState(true);
  const [picks, setPicks] = useState<Set<string>>(() => new Set());
  const [only, setOnly] = useState("any");
  const [maker, setMaker] = useState("");
  const [seg, setSeg] = useState("on");
  const [chip, setChip] = useState("any");
  const [chips, setChips] = useState<string[]>(["word"]);
  const [switched, setSwitched] = useState(true);
  const [tiled, setTiled] = useState("with");
  const [segBig, setSegBig] = useState("b");
  const [checked, setChecked] = useState(["one"]);
  const [tab, setTab] = useState("first");
  const [lang, setLang] = useState("ar-PS");
  const [mode, setMode] = useState("learn");
  const [modalOpen, setModalOpen] = useState(false);
  const [listItems] = useState(() =>
    ["Lesson 1", "Lesson 2", "Lesson 3"].map((t, i) => ({ id: `d${i}`, title: t })),
  );

  /* Fresh every render, so the numbers are always document order. */
  const tally = { row: 0, n: 0 };

  return (
    <GalleryCount.Provider value={tally}>
    <div className="at-gallery">
      {modalOpen && (
        <ConfirmModal
          title="A confirm modal"
          confirmLabel="Do it"
          danger
          body={<p>Nothing happens — this is the gallery.</p>}
          onCancel={() => setModalOpen(false)}
          onConfirm={() => setModalOpen(false)}
        />
      )}

      <Help>
        Every reusable component, rendered live. The name in <code>code</code> is what to
        call it when asking for a change — “put it in a Section with a Help under it” is
        unambiguous in a way that “a heading and some grey text” is not.
      </Help>

      {/* ---- text ---- */}
      <p className="at-eyebrow at-mt5">Text</p>

      <Row name="Lede" what="The intro paragraph under a title.">
        <V label="default"><Lede>Learn a language a card at a time.</Lede></V>
      </Row>

      <Row name="Help" what="Helper text under a control. The workhorse.">
        <V label="default"><Help>Shown once, and never readable again.</Help></V>
      </Row>

      <Row
        name="Meta"
        what="Small print beside content."
        note="Unused in the app. Available rather than established — its API is the most likely to need something adding."
      >
        <V label="default"><Meta>Taken 3 March, 09:41</Meta></V>
      </Row>

      <Row
        name="Notice"
        what="Errors, warnings, success and busy lines."
        note="Renders nothing when its children are empty, so it is safe to leave in the tree unconditionally."
      >
        <V label='kind="info"'><Notice kind="info">Something worth knowing.</Notice></V>
        <V label='kind="error"'><Notice kind="error">That sign-in key isn't recognised.</Notice></V>
        <V label='kind="warn"'><Notice kind="warn">This cannot be undone.</Notice></V>
        <V label='kind="ok"'><Notice kind="ok">Saved.</Notice></V>
        <V label='kind="busy"'><Notice kind="busy">Working…</Notice></V>
      </Row>

      <Row
        name="Snackbar"
        what="A sentence that appears, is read, and goes."
        note="Raised with useSnackbar() from anywhere under a SnackbarProvider, or with useSnackbarState() by whichever component renders it. It never asks for anything and losing it costs nothing — a message that must be acknowledged is a ConfirmModal, and one that must stay is a Notice."
      >
        <V label="press one, and watch the foot of the screen" wide>
          <div className="at-row">
            <Button size="sm" onClick={() => demo.show("Kitaab saved", "good")}>
              good
            </Button>
            <Button size="sm" onClick={() => demo.show("That card is locked", "warn")}>
              warn
            </Button>
            <Button size="sm" onClick={() => demo.show("Nothing new", "info")}>
              info
            </Button>
          </div>
        </V>
      </Row>

      {/* ---- controls ---- */}
      <p className="at-eyebrow at-mt5">Controls</p>

      <Row
        name="Button"
        what="Every button in the app."
        note="Pass icon= rather than an <Icon> child, so the spacing stays consistent. disabled and off look identical: disabled swallows the press, for a button whose reason is already on the screen beside it; off lets it through, so the handler can answer with a line saying why nothing happened."
      >
        <V label='variant="default"'><Button>Default</Button></V>
        <V label='variant="primary"'><Button variant="primary">Primary</Button></V>
        <V label='variant="ghost"'><Button variant="ghost">Ghost</Button></V>
        <V label='variant="danger"'><Button variant="danger">Danger</Button></V>
        <V label='size="sm"'><Button size="sm">Small</Button></V>
        <V label='icon="add"'><Button icon="add">With icon</Button></V>
        <V label="disabled"><Button disabled>Disabled</Button></V>
        <V label="off">
          <Button off onClick={() => demo.show("Nothing to do here just now")}>
            Off
          </Button>
        </V>
        <V label="wide" wide><Button wide>Wide</Button></V>
      </Row>

      <Row
        name="IconButton"
        what="An icon on its own."
        note="label is required — it is the only name a screen reader has to go on. ghost is the same outline-without-fill as Button's, for an icon standing in a row beside ghost buttons — the hint button beside “I don't know”."
      >
        <V label="default"><IconButton icon="edit" label="Edit" /></V>
        <V label="danger"><IconButton icon="delete" label="Delete" danger /></V>
        <V label="ghost"><IconButton icon="help" label="Show meaning" ghost /></V>
      </Row>

      <Row
        name="SearchBox"
        what="A search field. Once something is typed, a cross at its right end empties it."
        note="Every box that narrows a list is one of these, ItemList's included, so they all clear the same way. The cursor stays in the box after clearing. className goes on the input, boxClassName on the wrapper, for its place in a row."
      >
        <V label="empty"><SearchDemo start="" /></V>
        <V label="typed in"><SearchDemo start="kitab" /></V>
      </Row>

      <Row
        name="FilterBar"
        what="The pickers a list's Sort or Filter panel holds: how to order it, or what to leave out."
        note="What the Filter panel holds since 0.735: each group full width, its choices ChipPick chips, with no Any — the group's `quiet` option is not drawn, and pressing the lit chip goes back to it. ItemList draws these itself, in the panel from the foot of the screen — pass its filter prop the groups and it owns the button, the panel and the chips under the bar. narrowing() counts the groups away from `quiet`, for the button's number. `chip` is what the group's chip under the list says while it narrows, and `onReset` takes that one off. A group with `custom` draws that instead of the chips, for a choice a few chips cannot say. Sort no longer uses this: its panel is RadioGroup rows and a Segmented Order."
      >
        <V label="two groups" wide>
          <FilterBar
            note="3 of 12"
            groups={[
              {
                key: "status",
                label: "Status",
                value: order,
                onChange: setOrder,
                quiet: "added",
                options: [
                  { value: "added", label: "Any" },
                  { value: "changed", label: "Published" },
                  { value: "waiting", label: "Waiting to publish" },
                ],
              },
              {
                key: "only",
                label: "Recordings",
                value: only,
                onChange: setOnly,
                quiet: "any",
                options: [
                  { value: "any", label: "Any" },
                  { value: "with", label: "With" },
                  { value: "without", label: "Without" },
                ],
              },
            ]}
          />
        </V>
      </Row>

      <Row
        name="FilterMenu"
        what="One filter, narrow enough to sit beside a search box."
        note="Goes in ItemList's narrow slot, at the end of the search row, where it takes the width of an icon until it is pressed; pressed, it opens the app's one panel (the sheet MoreMenu opens), a row per choice with the chosen one ticked. FilterBar is the answer when a list wants several pickers at once; this is the answer when it wants one and the choices are a list rather than a few — every teacher who has made a deck, say, which Segmented would wrap into four rows. `quiet` is the value that means everything, and the button lights while anything else is picked."
      >
        <V label="press it">
          <FilterMenu
            icon="person"
            label="Filter by who made it"
            value={maker}
            onChange={setMaker}
            options={[
              { value: "", label: "Anyone", note: "12 modules" },
              { value: "sara", label: "Sara", note: "7 modules" },
              { value: "omar", label: "Omar Haddad", note: "5 modules" },
            ]}
          />
        </V>
      </Row>

      <Row
        name="MoreMenu"
        what="Three dots that open the app's one context menu: a sheet of actions, named for what it acts on."
        note="For the less used actions on a tile or a list — a module's Export and Delete, a list's Import — out of the way of the one it is for. The sheet is the one a saved session's dots open: up from the foot of a phone, in the middle of a wide screen, a SheetAction per row. title heads it; items is [{ label, icon, danger, note, disabled, onClick }]; anything falsy is left out. Its clicks stop at it, so a tile it sits on does not open too."
      >
        <V label="press it">
          <MoreMenu
            label="More for this module"
            title="Lesson 1"
            items={[
              { label: "Export", icon: "download", onClick: () => {} },
              { label: "Delete", icon: "delete", danger: true, onClick: () => {} },
            ]}
          />
        </V>
      </Row>

      <Row
        name="KeysButton"
        what="Opens the on-screen keys, from inside the field it types into."
        note="Positioned by .at-inputwrap, which also reserves the room for it — put it inside one, next to the input. It sits at the end of the line, so add rtl to the wrapper for a right-to-left script and the button moves to the left with the padding."
      >
        <V label="left-to-right — the button takes the right" wide>
          <div className="at-inputwrap">
            <input className="at-input" defaultValue="house" readOnly />
            <KeysButton on={keys} onClick={() => setKeys((v) => !v)} />
          </div>
        </V>
        <V label='right-to-left — add "rtl" to the wrapper' wide>
          <div className="at-inputwrap rtl">
            <input className="at-input" defaultValue="كِتَاب" dir="rtl" readOnly />
            <KeysButton on={keys} onClick={() => setKeys((v) => !v)} />
          </div>
        </V>
      </Row>

      <Row
        name="Segmented"
        what="Pick one of a few."
        note="For picking several this is the wrong component — use CheckList."
      >
        <V label='size="sm" (default)' wide>
          <Segmented
            options={[{ value: "off", label: "Off" }, { value: "on", label: "On" }]}
            value={seg}
            onChange={setSeg}
            label="A choice"
          />
        </V>
        <V label="size={null} — full-width" wide>
          <Segmented
            options={[{ value: "a", label: "One" }, { value: "b", label: "Two" }, { value: "c", label: "Three" }]}
            value={segBig}
            onChange={setSegBig}
            size={null}
            label="A bigger choice"
          />
        </V>
        <V label="disabled" wide>
          <Segmented
            options={[{ value: "a", label: "One" }, { value: "b", label: "Two" }]}
            value="a"
            onChange={() => {}}
            disabled
            label="Unavailable"
          />
        </V>
      </Row>

      <Row
        name="Field"
        what="A labelled control."
        note="spaces.tsx imports it as Field; the trainer imports it as FormField, because the trainer has an unrelated Field of its own."
      >
        <V label="label + children" wide>
          <Field label="Their name">
            <input className="at-input" defaultValue="Sara" readOnly />
          </Field>
        </V>
        <V label="hint + optional" wide>
          <Field label="A note" hint="Only you see this." optional>
            <input className="at-input" placeholder="Anything" readOnly />
          </Field>
        </V>
      </Row>

      <Row
        name="ChipPick"
        what="Rounded chips in ordinary letters, wrapping as they need: one of a few, or several."
        note="The Filter panel's choices (0.735). One at a time: value, onChange and `quiet`, the value meaning none, which is not drawn — pressing the lit chip goes back to it. Several: chosen and onToggle(value, wasOn). An option's note (a count) is drawn small after its label. label is what a screen reader says for the group."
      >
        <V label="one at a time, quiet left out" wide>
          <ChipPick
            label="Recordings"
            quiet="any"
            value={chip}
            onChange={setChip}
            options={[
              { value: "any", label: "Any" },
              { value: "with", label: "With" },
              { value: "without", label: "Without" },
              { value: "lost", label: "Missing" },
            ]}
          />
        </V>
        <V label="several, with counts" wide>
          <ChipPick
            label="Kind"
            chosen={chips}
            onToggle={(v, on) => setChips((c) => (on ? c.filter((x) => x !== v) : c.concat([v])))}
            options={[
              { value: "word", label: "Word or phrase", note: 42 },
              { value: "sentence", label: "Sentence", note: 17 },
              { value: "scene", label: "Scene", note: 3 },
            ]}
          />
        </V>
      </Row>

      <Row
        name="Switch"
        what="On or off, as one sliding switch."
        note="A course's Exercises tab under Custom (0.735), where it replaced an OFF / ON pair. role=switch with aria-checked; label names it. The button is padded to a 44px target around a 46×28 track."
      >
        <V label="press it">
          <Switch on={switched} onChange={setSwitched} label="Match the pairs" />
        </V>
        <V label="disabled">
          <Switch on={false} onChange={() => {}} label="Unavailable" disabled />
        </V>
      </Row>

      <Row
        name="TileChoice"
        what="One of a few, as tiles with a picture, a name and a line, and a tick on the chosen one."
        note="The New module panel's look, as a real radio group (0.738). For a choice that changes something at once, where each option is worth reading before it is tapped: a course's How much English. options are { value, label, note, icon }; label is what a screen reader says for the group. RadioGroup is the plainer rows, for a form."
      >
        <V label="value + onChange" wide>
          <TileChoice
            label="How much English"
            value={tiled}
            onChange={setTiled}
            options={[
              { value: "with", label: "With translation", note: "Students see English in questions and answers.", icon: "english" },
              { value: "little", label: "Little translation", note: "Students see English only where a card needs it.", icon: "englishLittle" },
              { value: "none", label: "No translation", note: "No English: only pictures, sound and the language itself.", icon: "image" },
            ]}
          />
        </V>
      </Row>

      <Row name="CheckList" what="Pick several.">
        <V label="options + chosen" wide>
          <CheckList
            options={[
              { id: "one", title: "Lesson 1", note: "12 cards" },
              { id: "two", title: "Lesson 2" },
            ]}
            chosen={checked}
            onToggle={(id) =>
              setChecked((c) => (c.includes(id) ? c.filter((x) => x !== id) : c.concat([id])))
            }
            empty="Nothing to choose."
          />
        </V>
      </Row>

      <Row name="LanguageRadio" what="A proper radio list of languages.">
        <V label="languages + value" wide>
          <LanguageRadio
            languages={{
              "ar-PS": { id: "ar-PS", name: "Arabic" },
              "vi": { id: "vi", name: "Vietnamese" },
              "he-IL": { id: "he-IL", name: "Hebrew (Modern)" },
            }}
            value={lang}
            onChange={setLang}
            name="gallery-lang"
          />
        </V>
      </Row>

      <Row name="ModeSelector" what="A drop-down of the spaces." note="Nothing calls it — the app uses the icon strip in the corner instead. Its labels are a fixed map inside shared.tsx, so it only knows learn, teach and admin.">
        <V label="modes" wide>
          <ModeSelector mode={mode} modes={["learn", "teach", "admin"]} onChange={setMode} />
        </V>
      </Row>

      {/* ---- layout ---- */}
      <p className="at-eyebrow at-mt5">Layout and frames</p>

      <Row name="Section" what="A titled block. Replaces a hand-built eyebrow and lede.">
        <V label="title + lede + count + action" wide>
          <Section
            title="People"
            count={3}
            lede="Everyone with an account on this site."
            action={<Button size="sm" icon="add">Add</Button>}
          >
            <Help>Whatever the section holds goes here.</Help>
          </Section>
        </V>
      </Row>

      <Row name="Tabs" what="The tab strip, and TabPanels under it. Handles role, aria-selected and aria-current; a swipe across the panels changes tab.">
        <V label="tabs = [key, label, icon]" wide>
          <Tabs
            tabs={[["first", "First", "school"], ["second", "Second", "folder"], ["third", "Third", "tune"]]}
            value={tab}
            onChange={setTab}
            label="A tab strip"
          />
          <TabPanels value={tab} render={(k) => <Help>{`What the ${k} tab shows. Swipe across it on a phone: the next tab's comes in with the finger.`}</Help>} />
        </V>
      </Row>

      <Row
        name="Screen"
        what="The one full-screen shell: portals to the app root, owns Escape, hides the app chrome while open."
        note="Not shown live — it would cover this page. Props: title, onBack, action, footer, backLabel, children."
      >
        <V label="what it looks like" wide>
          <div className="at-galfake">
            <div className="at-galfakehead">
              <span><Icon name="back" size={16} /> Back</span>
              <strong>Edit card</strong>
              <Button size="sm" variant="primary">Save</Button>
            </div>
            <Help>…the screen's children…</Help>
          </div>
        </V>
      </Row>

      <Row
        name="SpaceFrame"
        what="The Teaching and Admin shells: full-bleed screen, dialog slot, error line, busy line, tabs, contents."
        note="You are inside one right now. Props: tabs, tab, onTab, error, busy, label, dialog, children."
      />

      <Row name="Empty" what="The nothing-here state.">
        <V label="title + children + action" wide>
          <Empty title="No modules yet" action={<Button size="sm" icon="add">New module</Button>}>
            A module is something you hand a course to learn from.
          </Empty>
        </V>
      </Row>

      <Row name="Stat" what="One big number.">
        <V label="default"><Stat value="128" label="Cards" /></V>
        <V label="big"><Stat value="12" label="Due today" big /></V>
      </Row>

      {/* ---- lists and tiles ---- */}
      <p className="at-eyebrow at-mt5">Lists and tiles</p>

      <Row
        name="Tile"
        what="The generic deck and course tile."
        note="Moved into shared.tsx — it used to live in spaces.tsx, so the one library the docs point at did not actually hold it."
      >
        <V label="title + meta + actions + footer" wide>
          <Tile
            title="Lesson 1"
            meta="12 cards"
            onOpen={() => {}}
            actions={<IconButton icon="edit" label="Edit" />}
            footer={<TileNote live>In Arabic 101</TileNote>}
          />
        </V>
      </Row>

      <Row name="TileNote" what="The line under a tile: whether anyone can see it.">
        <V label="live"><TileNote live>In Arabic 101</TileNote></V>
        <V label="not live"><TileNote>Personal — not in a course</TileNote></V>
      </Row>

      <Row name="CardTile" what="One card tile, for the learner's list and the teacher's alike.">
        <V label="card + lang + meta" wide>
          <CardTile card={SAMPLE_CARD} lang={SAMPLE_LANG} meta="Lesson 1" showLat />
        </V>
        {/* A card the teacher has named — a verb, whose own word is the
            form a dictionary lists and names one cell of its table rather
            than the verb. The name is the headline, in the interface face
            rather than the script's, and it stands in for the meaning
            underneath rather than sitting above it. */}
        <V label="card with a name of its own" wide>
          <CardTile
            card={{ ...sampleWord({ ar: "أكل", en: "he ate", lat: "akal" }), name: "to eat" }}
            lang={SAMPLE_LANG}
            meta="Lesson 1"
            showLat
          />
        </V>
        {/* And a tile in a list about progress: Learning → Progress → a
            level, where each card says how far it has got on that level.
            The number is written out and the bar draws it. */}
        <V label="card + bar" wide>
          <CardTile card={SAMPLE_CARD} lang={SAMPLE_LANG} bar={{ pct: 40 }} />
        </V>
      </Row>

      <Row name="CardReadout" what="A card and everything it holds, read-only — see card-facts.ts, which is what it draws. `reader` is who is looking: a teacher sees which decks carry it and what other cards call it, a student the card itself. Falls back to the default language pack when lang is left off.">
        <V label="card + lang" wide>
          <CardReadout card={{ ...SAMPLE_CARD, decks: ["d1"] }} modules={[{ id: "d1", title: "Lesson 1" }]} />
        </V>
      </Row>

      <Row
        name="ItemList"
        what="The standard list frame: one bar — New, the search box, Filter and three dots holding Select — and a quiet line under it with the count, the order and the view switch. Sort and Filter open in the panel from the foot of the screen; filters in force are chips; while selecting, a slim bar at the foot opens the Actions panel. Empty state, and paging at 120."
        note="match is (item, lowercasedQuery) => boolean. more is the three dots' items after Select, [{ label, icon, danger, onClick }] — Import, where a list has it; with nothing in more, Select is an icon of its own. tools is the screen's worded button, on a row of its own above the bar; narrow a FilterMenu at the end of the bar. sort is { value, down, options, onApply } — each option { value, label, down, up, saysDown, saysUp }, and the panel waits for Apply. filter is { groups, onClear }, FilterBar's groups, taking hold as they are ticked. total is how many there are before the caller's own filters, for “5 of 12”. bulkActions is [{ label, icon, danger, onClick(ids) }] — rows of the Actions panel, danger last. views adds the view switch — grid or table — with { key, columns, row(item) } saying what a table row shows; key is where the list remembers its view. A finger held on a tile starts selecting."
      >
        <V label="sort + filter + bulk actions" wide>
          <ItemList
            noun="deck"
            plural="decks"
            items={only === "any" ? listItems : listItems.slice(0, 1)}
            total={listItems.length}
            itemKey={(d) => d.id}
            match={(d, q) => d.title.toLowerCase().includes(q)}
            size="small"
            views={{
              key: "gallery",
              columns: [{ key: "title", label: "Title" }],
              row: (d) => ({ cells: { title: d.title } }),
            }}
            onNew={() => {}}
            more={[{ label: "Restore from a backup file", icon: "upload", onClick: () => {} }]}
            sort={{
              value: order,
              down: orderDown,
              options: [
                { value: "added", label: "Added", down: "Newest first", up: "Oldest first", saysDown: "Newest added", saysUp: "Oldest added" },
                { value: "changed", label: "Changed", down: "Newest first", up: "Oldest first", saysDown: "Newest changes", saysUp: "Oldest changes" },
              ],
              onApply: (v, down) => {
                setOrder(v);
                setOrderDown(down);
              },
            }}
            filter={{
              groups: [
                {
                  key: "only",
                  label: "Shown",
                  value: only,
                  onChange: setOnly,
                  quiet: "any",
                  chip: "The first only",
                  onReset: () => setOnly("any"),
                  options: [
                    { value: "any", label: "All" },
                    { value: "first", label: "The first only" },
                  ],
                },
              ],
              onClear: () => setOnly("any"),
            }}
            selected={picks}
            onSelectedChange={setPicks}
            bulkActions={[
              { label: "Export", icon: "download", onClick: () => {} },
              { label: "Delete", icon: "delete", danger: true, onClick: () => {} },
            ]}
            renderItem={(d) => <Tile title={d.title} meta="12 cards" />}
            empty={<Empty title="No modules">Nothing here yet.</Empty>}
          />
        </V>
      </Row>

      {/* ---- dialogs and audio ---- */}
      <p className="at-eyebrow at-mt5">Dialogs and audio</p>

      <Row
        name="ConfirmModal"
        what="Asking before something irreversible."
        note="confirmWord makes the person type a word before the button enables. Prefer this over window.confirm."
      >
        <V label="open it"><Button onClick={() => setModalOpen(true)}>Show the modal</Button></V>
      </Row>

      <Row
        name="PlayButton"
        what="Playback control for one recording."
        note="No direct uses — it is what ClipList renders inside. States: idle, loading, playing, missing."
      >
        <V label='state="idle"'><PlayButton state="idle" onClick={() => {}} /></V>
        <V label='state="loading"'><PlayButton state="loading" onClick={() => {}} /></V>
        <V label='state="playing"'><PlayButton state="playing" onClick={() => {}} /></V>
      </Row>

      <Row
        name="ClipList"
        what="A list of recordings with playback."
        note="Uses useClipPlayer, which owns the Audio element and revokes its object URL — build one of these rather than a new Audio()."
      >
        <V label="one clip — its audio is not in this gallery" wide>
          <ClipList clips={["a".repeat(64)]} onChange={() => {}} load={async () => null} />
        </V>
        <V label="no clips"><Meta>Renders nothing at all when the list is empty.</Meta></V>
      </Row>

      {/* ---- odds and ends ---- */}
      <p className="at-eyebrow at-mt5">Odds and ends</p>

      <Row
        name="Icon"
        what="Every icon in the set. Use these rather than glyph characters."
        note={`${ICON_NAMES.length} names. Pass name and an optional size (20 by default).`}
      >
        <V label="all names" wide>
          <div className="at-galicons">
            {ICON_NAMES.map((n) => (
              <div key={n} className="at-galicon">
                <Icon name={n} />
                <code>{n}</code>
              </div>
            ))}
          </div>
        </V>
      </Row>

      <Row name="LanguageTag" what="Naming a language, including the case where there isn't one.">
        <V label="a language">
          <LanguageTag languages={{ "ar-PS": { name: "Arabic" } }} id="ar-PS" />
        </V>
        <V label="not set"><LanguageTag languages={{}} id="" /></V>
      </Row>

      <Row
        name="plural(n, noun)"
        what="Counting, in one place."
        /* Quoted on purpose: the note shows the code this helper replaces. */
        // eslint-disable-next-line no-template-curly-in-string
        note="Use it instead of writing ${n} card${n === 1 ? '' : 's'}."
      >
        <V label="0 / 1 / 3">
          <Help>
            {plural(0, "card")} · {plural(1, "card")} · {plural(3, "card")}
          </Help>
        </V>
      </Row>

      <Row
        name="useSnackbar()"
        what="The way anything under a SnackbarProvider raises one: show(message, kind)."
        note='A hook. Outside a provider it is a no-op rather than a crash — which is why the buttons above use useSnackbarState() instead, so they work wherever this gallery is read.'
      />

      <Row
        name="useSnackbarState({ dwell })"
        what="The state behind the pill, for whichever component hosts it: { show, dismiss, node, current }."
        note="A hook. Render node once, near the end of the tree; the trainer does, and passes show down through SnackbarProvider."
      />

      <Row
        name="ReachBar"
        what="No connection, with Retry. Large, and it stays until Retry works, the connection comes back, or it is closed."
        note="Never drawn by hand: ReachSnackbar, beside the app in main.tsx, draws the one bar. A screen takes part with useReach() — caught(error, retry) on a failure, ok() when it works — or useReachHold(retry) for a failure found elsewhere. When it is over, ReachSnackbar says “You're back online!” in the ordinary green snackbar (0.799). Shown here still, in the page."
      >
        <V label="first" wide><ReachBar still onRetry={() => {}} onDismiss={() => {}} /></V>
        <V label="with a line of its own" wide>
          <ReachBar still detail="Setting up needs a connection. Once you're set up, the app works without one." onRetry={() => {}} />
        </V>
        <V label="retrying" wide><ReachBar still retrying onRetry={() => {}} /></V>
        <V label="after a retry that failed" wide><ReachBar still again onRetry={() => {}} onDismiss={() => {}} /></V>
        <V label="a sync that failed (0.655)" wide>
          <ReachBar still title="Sync failed" detail="Your work is saved on this device." onRetry={() => {}} onDismiss={() => {}} />
        </V>
      </Row>

      <Row
        name="useLiveRefresh(fn, everyMs)"
        what="Refresh on focus, on visibility change, and on an interval."
        note="A hook, so nothing to show. Default interval is 45 seconds."
      />

      <Row
        name="useClipPlayer(load)"
        what="Owns the Audio element, the object URL, and the loading and playing states."
        note="A hook. Revokes its URL on unmount — the leak it exists to prevent is one object URL per clip."
      />

      {demo.node}
    </div>
    </GalleryCount.Provider>
  );
}

/* SearchBox holds no text of its own, so the gallery holds it. */
function SearchDemo({ start }: { start: string }) {
  const [q, setQ] = useState(start);
  return <SearchBox placeholder="Search cards" aria-label="Search cards" value={q} onChange={setQ} />;
}
