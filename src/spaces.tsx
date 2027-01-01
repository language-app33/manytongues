/* The teaching screens' own styles, which arrive with them (0.580) — see
   scripts/css-split.mjs. */
import "./teaching.css";
import React, { Fragment, useState, useEffect, useCallback, useMemo, useRef } from "react";
import * as API from "./courses-api.ts";
import type { Card, Course, Module, Feedback, Flag, Form, Lang, LangId, User } from "./types.ts";
import type { CardRow, CardViews, FilterGroup, ListFilter, ListSort, MoreItem, Node } from "./shared.tsx";
import { CardEditor, HoleWords, ImageScreen, LooksLike, PlainOffer, ScriptInput, SongField, translitHint } from "./card-editor.tsx";
import { readVoices, setNamesUsed, setVoicesHere, voicesHere } from "./speakers.ts";
import { countOf, namesUsed } from "./recorded.ts";
import { ModuleRecordings, RecordingsTab, groupOf } from "./recordings-tab.tsx";
import { RecordingScreen } from "./recording-screen.tsx";
import { flushSync } from "react-dom";
import { blankRow, hasWord, keptKey, nextDeckTitle, readKept, rowHas, rowHeard, rowName, rowReady, rowToCard, rowsFromPaste, worthKeeping } from "./add-cards.ts";
import type { Row } from "./add-cards.ts";
import { MAX_TEXT_CHARS, MAX_TEXT_LINES, canPublish, draftFrom, joinLines, lineCard, needs, partTitle, partsOf, removeLine, setLineText, songGroups, splitLine, textCard, withSong, wordCard } from "./text-cards.ts";
import type { DraftLine, DraftWord, TextDraft } from "./text-cards.ts";
import { longSentenceOf, wordCount } from "./sentence-words.ts";
import { MIN_PAIR_MATES } from "./chance.ts";
import { trialCards } from "./try-as-student.ts";
import { dayOf, hasClass, shows as firstStepsShow, stepsFor } from "./first-steps.ts";
import type { Kept as FirstStepsKept } from "./first-steps.ts";
import { BackLink, BeforeInviting, SignInFrame, SignInPage, TeacherSignUp, useDoors } from "./email-screens.tsx";
import { DESC_MAX } from "./description.ts";
import { courseInviteLink, keyFromLink, moduleShareLink, signInLink } from "./sign-in-link.ts";
import type { CardShape } from "./card-editor.tsx";
import { formsOf, leadOf, standIn, wordOf } from "./cards.ts";
import { cardMatches } from "./search.ts";

/*
 * Whatever is waiting on a yes: the confirmation to show, and what to do
 * if the answer is yes. Assembled at the call site rather than declared as
 * a component's props, because only one of these can be on screen at a
 * time and every screen builds its own.
 */
interface Pending {
  title?: Node;
  body?: Node;
  confirmLabel?: string;
  confirmWord?: string;
  closeAfter?: boolean;
  kind?: string;
  ids?: string[];
  card?: Card;
  action: () => any;
}

/* How a backup or a restore is going. */
interface Progress {
  state: string;
  done?: number;
  total?: number;
  note?: string;
  counts?: Record<string, number>;
  file?: any;
  manifest?: any;
  takenAt?: number;
}

/* Loaded only when the gallery is opened: it is a reference an
   administrator reads occasionally, not part of running the site. */
const ComponentGallery = React.lazy(() =>
  import("./gallery.tsx").then((m) => ({ default: m.ComponentGallery })),
);
const ScreenElements = React.lazy(() =>
  import("./gallery.tsx").then((m) => ({ default: m.ScreenElements })),
);
const TextStyles = React.lazy(() =>
  import("./gallery.tsx").then((m) => ({ default: m.TextStyles })),
);
import {
  dimValues,
  exOf,
  LANGUAGES,
  DEFAULT_LANGUAGE,
  categoriesOf,
  answerShape,
  levelOf,
  LEVEL_NAME,
  scriptVars,
  TYPES,
  plainWordOf,
  hasArticle,
  verbOf, attachedOf, kindOf as wordKindOf } from "./languages.ts";
import {
  PRACTICE_MODES,
  readPractice,
  switchOf,
  untaughtWithoutEnglish,
  usesEnglish,
  withoutQuestions,
} from "./course-practice.ts";
import type { CoursePractice, PracticeMode } from "./course-practice.ts";
/* Personal sets (0.632): the teacher's section reads and checks the set. */
import { emptySet, pairText, readSet, setGaps } from "./sets.ts";
import type { SetConfig } from "./sets.ts";
import { isDialog, linesOf, pickedFrom, sceneKindOf } from "./dialogs.ts";
import { asMeaning, cardRef, droppedIn, fillNames, hasPronounBlank, hasSlots, isSentence, MAX_FILLS, refClash, renamedIn, slotName, slotsOf, taggedIn } from "./variables.ts";
import { fillersFor, groupPronouns, isEndingGroup, isPronounCard, isPronounGroup, isSetCard, isTwinPronoun, madeLine, pickedCardIds } from "./card-facts.ts";
import type { PronounGroup } from "./card-facts.ts";
import { linkReport, pairsIn } from "./context-links.ts";
import { anotherMeaningOf, anotherWordDraft, cardsLike, carryWordChanges, duplicateOf, holdsRecordings, meaningsOnCard, splitByMeaning } from "./meanings.ts";
import { buildContextIndex } from "./context-index.ts";
import { offersFor } from "./offers.ts";
/* A language's numbers and its clock, written on one screen. Reached
   through the registry, never by naming a language — see src/numbers/. */
import { NumberSystemEditor } from "./number-system-editor.tsx";
import { PronounsEditor, hasPronouns } from "./pronouns-editor.tsx";
import { PeopleEditor, hasPeople } from "./people-editor.tsx";
import { PEOPLE_GROUPS, isPersonOff, peopleGroupName, peopleStepOf } from "./people.ts";
import { EndingsEditor } from "./endings-editor.tsx";
import { endingSlotsOf, endingsWritten, hasEndingsSet, isEndingCard, practisesEndings } from "./endings.ts";
import type { NumberSystem, TimeSystem } from "./numbers/types.ts";
import { partName, partsNow, shortPartName } from "./numbers/types.ts";
import { cardSentences, needsReview, stateFrom, toReview } from "./review.ts";
import type { PartSentences } from "./review.ts";
import { moduleQuality, FIXES_SHOWN, fixesShown, qualityTone, qualityShown, SENTENCES_FOR_WORD, UNTAUGHT_FIXES, WRITE_STEPS } from "./module-quality.ts";
import type { TaughtBy } from "./module-quality.ts";
import { follow, followingOf, keepFollowing } from "./following.ts";
import { moduleKind, moduleKindCap } from "./modules.ts";
import type { ModuleKind } from "./modules.ts";
import type { Quality } from "./module-quality.ts";
import { settled } from "./improve.ts";
import type { ImproveContext, Result as ImproveResult } from "./improve.ts";
import { ImproveScreen } from "./improve-screen.tsx";
import { countingCards, deleteUnitLine, drawsFrom, isLiveIn, isPathUnit, pathUnits } from "./path.ts";
import { todoHidden, todoShown } from "./todo-list.ts";
import { inPlayWith, langsToMakeIn, teachingChoices } from "./lang-choice.ts";
import type { LangChoice } from "./lang-choice.ts";
import type { ReviewState } from "./review.ts";
import { ReviewLine, ReviewScreen } from "./review-sheet.tsx";
import { composerFor, timeComposerFor } from "./numbers/index.ts";
import { emptyNumberSystem, emptyTimeSystem, readNumberSystem, readTimeSystem } from "./numbers/schema.ts";
import { fillerCards } from "./numbers/generate.ts";
import { rangeChecks } from "./numbers/range.ts";
import { pronounPersonsOf, setColumnSwitches } from "./verbs.ts";
import { extraBlank, tenseExamplesOf } from "./tense-examples.ts";
import { countedNouns, withNouns } from "./numbers/nouns.ts";
import { isOffline, noConnection, SAVED_FOR_LATER, watchNet } from "./net.ts";
import { CARD_OUTBOX, keep as keepPending } from "./outbox.ts";

import { dismissDropped, droppedCards, lockedNote, sendCardMedia as sendWaitingMedia, sendWaitingCards, watchDropped } from "./send-waiting.ts";
import { buildDialogIndex } from "./dialogs.ts";
import { feedbackToText, flagsToText } from "./flag-export.ts";
import { ShotThumbs, useCopyReports } from "./report-shots-ui.tsx";
import { IMPORTED_STATUS, matchImport, mediaOf, mentions, readImportFile, remapIds, tickedAtFirst, toSave } from "./imports.ts";
import { songOf } from "./song.ts";
import type { CardMatch, ModuleMatch, ImportFile } from "./imports.ts";
import { freshStates, unitsOf } from "./scheduler.ts";
import {
  APP_BUILD,
  Button,
  CardReadout,
  CardTile,
  CARD_KINDS,
  cardKindOf,
  cardKindLabel,
  cardWords,
  clipped,
  CheckList,
  ChipPick,
  ClipList,
  voicedClips,
  clipHashes,
  ConfirmModal,
  RadioGroup,
  Switch,
  TileChoice,
  Field,
  formHasAudio,
  FilterMenu,
  MoreMenu,
  flagTitle,
  feedbackTitle,
  Help,
  Icon,
  IconButton,
  ItemList,
  Pressable,
  SearchBox,
  LanguageRadio,
  Lede,
  Notice,
  Nudge,
  Heed,
  Empty,
  TeaArt,
  Screen,
  Section,
  Segmented,
  SpaceFrame,
  Tabs,
  Tile,
  TileNote,
  TopBanner,
  cardToItem,
  dateTime,
  languageName,
  localIdFor,
  plural,
  moduleSize,
  notReaching,
  shortDate,
  pullAdmin,
  pullTeaching,
  cardLostRecordings,
  recordingsOfCard,
  setLostRecordings,
  recallSpace,
  rememberSpace,
  useFreshSpace,
  useLiveRefresh,
  useSnackbar,
  usePicture,
  useCopy,
  useRun,
  useReach,
  useReachHold,
  ModuleSwitch,
  ModulePickScreen,
  PickSheet,
  SheetAction,
  TabPanels,
  switchesOf,
} from "./shared.tsx";
export { Icon, CheckList, Screen, LanguageRadio, ClipList, ItemList, CardReadout };
export { LanguageTag, languageName } from "./shared.tsx";

/* What a screen says in place of what it could not load when the server
   was out of reach. The snackbar says why and offers Retry (0.636); this
   only keeps the screen from looking empty for no reason. */
const LOAD_UNREACHED = "Couldn't load the latest.";
export { ConfirmModal, useLiveRefresh, cardToItem, localIdFor };

/*
 * Getting started, and the administrator's screens.
 *
 * Nothing here asks anyone to run a command. Making an account, becoming
 * the administrator, creating a course, assigning a teacher and handing
 * out a join code all happen on screen.
 */

/* ------------------------------------------------------------------
   First run
   ------------------------------------------------------------------ */

/*
 * Where Onboarding is shown (0.543): the space whose address is open, if
 * any, what that address turned out to be, a code an invite link brought,
 * and why the device was just signed out.
 */
export interface OnboardingPlace {
  org?: API.OrgCard & { logoData: string; closed: boolean };
  /** The address names no space. */
  unknown?: boolean;
  /** From an invite link, `?join=`. */
  joinCode?: string;
  /** From a button on the public pages, `?start=` (0.939). */
  start?: "" | "teach" | "signin";
  /** From a sign-in link, `#key=` (0.638). */
  linkKey?: string;
  /** The address's space is known (or there is none), so the link can be tried. */
  linkReady?: boolean;
  /** Told when the link did not sign anyone in (0.848), so what it was to open is dropped. */
  onLinkFailed?: () => void;
  /** Said once at the top: a closed space, a suspended account. */
  notice?: string;
}

export function Onboarding({ onDone, place = {} }: {
  onDone: (account?: User & { key: string }) => void;
  place?: OnboardingPlace;
}) {
  const org = place.org;
  const [step, setStep] = useState(
    place.linkKey ? "link" : place.joinCode && !(org && org.closed) ? "new" : place.start === "teach" ? "teacher" : "choose"
  ); // link | choose | new | key | teacher
  /* The key's box in place of the email's (2b). */
  const [withKey, setWithKey] = useState(false);
  const keyBox = useRef<HTMLInputElement>(null);
  const doors = useDoors();
  const [name, setName] = useState("");
  const [key, setKey] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [made, setMade] = useState<User & { key: string } | null>(null);
  const [showKey, setShowKey] = useState(false);
  /* An invitation or a course code: what decides which space a new account
     is in (24b). Pre-filled from an invite link. */
  const [signupCode, setSignupCode] = useState(place.joinCode || "");
  /* The space a key or code turned out to belong to, when it isn't this
     address's (53b): said, with the way there. */
  const [elsewhere, setElsewhere] = useState<API.OrgCard | null>(null);

  /*
   * The app's general wording for a request that could not be made is
   * "Can't reach the server" — said by the snackbar, with Retry (0.636).
   * Here it is the one thing standing between a person and the app, so
   * the snackbar carries a line saying so and what to do about it.
   */
  const reach = useReach({ detail: "Setting up needs a connection. Once you're set up, the app works without one." });

  async function create() {
    setBusy(true);
    setError("");
    try {
      const r = await API.signUp(name.trim(), signupCode.trim(), org ? org.id : "");
      const account = { ...r.user, key: r.key };
      API.saveAccount(account);
      setMade(account);
      setStep("key");
      reach.ok();
    } catch (e) {
      const there = otherSpace(e);
      if (there) setElsewhere(there);
      else if (!reach.caught(e, create)) setError(API.explain(e));
    } finally {
      setBusy(false);
    }
  }

  async function signIn(given = key.trim(), viaLink = false) {
    setBusy(true);
    setError("");
    try {
      /* At a space's address, land there if the account is in it; anywhere
         else, in the space last used on this device. A key from a space
         this address isn't is no longer refused: it lands in its own
         (memberships). The invitation followed lets an account with no
         open space back in. */
      const r = await API.whoAmI(given, org ? org.id : API.lastSpace(), place.joinCode || "", viaLink);
      const account = { ...r.user, key: given };
      API.saveAccount(account);
      if (!r.user.admin && r.user.org) API.rememberSpace(r.user.org.id);
      /* An account someone else made, signed in to for the first time, is
         asked to save its key before anything else (18a). */
      if (r.user && r.user.keySaved === false) {
        reach.ok();
        if (viaLink) {
          /* Arriving by link is not stopped to save the key (0.638): it stays
             on their account page, with the link. */
          API.keySaved().catch(() => {});
          onDone({ ...account, keySaved: true });
          return;
        }
        setMade(account);
        setStep("key");
        return;
      }
      reach.ok();
      onDone(account);
    } catch (e) {
      if (reach.caught(e, () => signIn(given, viaLink))) return;
      const why = String(e && (e as Error).message);
      if (viaLink) {
        setWithKey(true);
        setStep("choose");
      }
      if (viaLink && place.onLinkFailed) place.onLinkFailed();
      setError(
        viaLink && why === "bad-key"
          ? "This sign-in link no longer works. Ask your teacher or your space's admin for a new one, or type your sign-in key."
          : API.explain(e)
      );
    } finally {
      setBusy(false);
    }
  }

  /* A sign-in link (0.638): tried once, when the address's space is known. */
  const linkStarted = useRef(false);
  useEffect(() => {
    if (!place.linkKey || !place.linkReady || linkStarted.current) return;
    linkStarted.current = true;
    void signIn(place.linkKey, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [place.linkKey, place.linkReady]);

  const keyForm = (
    <>
            {/* A password manager only offers to fill something it recognises as
                a sign-in: a real form, a password field, and a username field to
                hang the entry on. The handle isn't known yet, so the site itself
                stands in for it. */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (busy) return;
                if (!key.trim()) {
                  keyBox.current?.focus();
                  return;
                }
                const pasted = keyFromLink(key);
                if (pasted) void signIn(pasted, true);
                else void signIn();
              }}
            >
              <input
                type="text"
                name="username"
                autoComplete="username"
                value="mufradat"
                readOnly
                tabIndex={-1}
                aria-hidden="true"
                className="at-hiddenuser"
              />
              <label className="at-label" htmlFor="signin-key">Your sign-in key</label>
              <div className="at-inputwrap">
                <input
                  ref={keyBox}
                  className="at-input"
                  type={showKey ? "text" : "password"}
                  name="password"
                  id="signin-key"
                  autoComplete="current-password"
                  placeholder="The five words you were given"
                  value={key}
                  autoFocus={withKey}
                  onChange={(e) => {
                    setKey(e.target.value);
                    setError("");
                  }}
                />
                <button
                  type="button"
                  className="at-showkey"
                  onClick={() => setShowKey((v) => !v)}
                >
                  {showKey ? "Hide" : "Show"}
                </button>
              </div>
              <Notice kind="error">{error}</Notice>
              <Button variant="primary" wide
                className="at-mt4"
                type="submit"
                disabled={busy}
              >
                {busy ? "Checking…" : "Sign in"}
              </Button>
            </form>
    </>
  );

  const closed = !!(org && org.closed);
  const title = step === "link" ? "Signing you in…" : "Sign in";

  return (
    <SignInFrame org={org}>
        {place.notice ? <Notice kind="warn">{place.notice}</Notice> : null}
        {elsewhere ? (
          /* A key or code from another space (53b): whose it is, and the two
             ways forward. */
          <>
            <Notice kind="warn">
              {`This code belongs to the space ${elsewhere.name}.`}
            </Notice>
            <Button variant="primary" wide className="at-mt3"
              onClick={() => {
                const join = step === "new" && signupCode.trim() ? `?join=${encodeURIComponent(signupCode.trim())}` : "";
                window.location.assign(`/${elsewhere.slug}${join}`);
              }}
            >
              Go to {elsewhere.name}
            </Button>
            <Button variant="ghost" wide className="at-mt3"
              onClick={() => {
                setElsewhere(null);
                setSignupCode("");
                setStep("new");
              }}
            >
              Make a new account here
            </Button>
          </>
        ) : null}
        {!elsewhere && step === "link" && (
          <>
            <h1>{title}</h1>
            <Button variant="ghost" wide onClick={() => setStep("choose")}>
              Sign in another way
            </Button>
          </>
        )}

        {!elsewhere && step === "choose" && (
          <SignInPage
            doors={doors}
            withKey={withKey}
            onWithKey={(v) => {
              setWithKey(v);
              setError("");
            }}
            onKey={(k) => signIn(k)}
            error={error}
            notices={
              <>
                {place.unknown ? (
                  <Notice kind="warn">
                    <span>There's no space at this address. <a href="/">Go to the home page</a>.</span>
                  </Notice>
                ) : null}
                {closed ? <Notice kind="warn">This space is closed.</Notice> : null}
              </>
            }
            keyForm={keyForm}
            onJoin={closed || place.unknown ? null : () => { setError(""); setStep("new"); }}
            onTeach={org || place.unknown ? null : () => { setError(""); setStep("teacher"); }}
          />
        )}

        {!elsewhere && step === "teacher" && (
          <>
            <TeacherSignUp doors={doors} onKey={(k) => signIn(k)} onBack={() => setStep("choose")} />
            <Notice kind="error">{error}</Notice>
          </>
        )}

        {!elsewhere && step === "new" && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (name.trim() && !busy) void create();
            }}
          >
            <h1>Join with a code</h1>
            <Field label="Your code" lede="From your teacher or your school." htmlFor="join-code">
              <input
                id="join-code"
                className="at-input"
                autoCapitalize="none"
                autoComplete="off"
                spellCheck={false}
                value={signupCode}
                autoFocus={!signupCode}
                onChange={(e) => {
                  setSignupCode(e.target.value);
                  setError("");
                }}
              />
            </Field>
            <Field label="Your name" lede="Your teachers and classmates see this. You can change it later." htmlFor="join-name">
              <input
                id="join-name"
                className="at-input"
                autoComplete="name"
                placeholder="Sara"
                value={name}
                autoFocus={!!signupCode}
                onChange={(e) => setName(e.target.value)}
              />
            </Field>
            <Notice kind="error">{error}</Notice>
            <Button variant="primary" wide className="at-mt4" type="submit" disabled={!name.trim() || busy}>
              {busy ? "Joining…" : "Join"}
            </Button>
            <BackLink onClick={() => { setError(""); setStep("choose"); }} />
          </form>
        )}

        {!elsewhere && step === "key" && made && (
          <>
            <h1>Save your sign-in key</h1>
            <Lede>
              It is the only way back into your account. Keep it in a password manager or write it down.
            </Lede>
            <CodeBox label="Your sign-in key" code={made.key} />
            <Help>
              {made.keyOnly === false && made.linkKey
                ? "Your sign-in link and handle are in Settings."
                : "Your handle is in Settings."}
            </Help>
            {/* Submitting a form that holds the key is what prompts a password
                manager to offer to remember it, which is much the best place
                for it to live. */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                /* Recorded, so the reminder isn't shown again; carrying on
                   doesn't wait for it. */
                API.keySaved().catch(() => {});
                onDone({ ...made, keySaved: true });
              }}
            >
              <input
                type="text"
                name="username"
                autoComplete="username"
                value="mufradat"
                readOnly
                tabIndex={-1}
                aria-hidden="true"
                className="at-hiddenuser"
              />
              <input
                type="password"
                name="password"
                autoComplete="new-password"
                value={made.key}
                readOnly
                tabIndex={-1}
                aria-hidden="true"
                className="at-hiddenuser"
              />
              <Button variant="primary" wide className="at-mt4" type="submit">
                I've saved it
              </Button>
            </form>
          </>
        )}
    </SignInFrame>
  );
}

/* ------------------------------------------------------------------
   Confirming something that can't be undone

   A dialog that has to be read rather than dismissed. Where the action
   destroys something, the thing's own name has to be typed out: it is the
   one prompt that can't be answered by reflex.
   ------------------------------------------------------------------ */


/* ------------------------------------------------------------------
   Shared pieces
   ------------------------------------------------------------------ */


/* A name in a roster, marked when it is the person reading it. */
 /** @param props  `me` is the handle to compare against, so the row can say "(me)". */
export function PersonName({ name, handle, me }: { name?: string; handle?: string; me?: string }) {
  return (
    <>
      {name || handle}
      {handle && handle === me ? <span className="at-me"> (me)</span> : null}
    </>
  );
}

/* One "when this last happened" line on a person's card. The date carries
   the time with it: an administrator checking whether somebody has opened
   the app since being asked to wants the hour, not the day. Never having
   happened is said in words rather than left as a dash, because a dash and
   a value that failed to load look the same. */
function WhenRow({ label, at, never }: { label?: Node; at?: number; never?: Node }) {
  return (
    <div className="at-whenrow">
      <span className="at-whenlabel">{label}</span>
      <span className={`at-whenvalue${at ? "" : " never"}`}>{dateTime(at) || never}</span>
    </div>
  );
}

/* Where a person belongs, one role at a time: "Teacher in" and the courses
   under it, then "Student in" and the courses under that. It used to be a run
   of badges, each repeating the role in front of the course — someone in six
   courses meant reading the word "Student" six times to reach the six names,
   which are the part that differs. The role is said once, and the courses are
   a list you scan.

   A fragment rather than a row of its own, so both labels and every course
   sit in the one grid the block declares and line up down two columns.

   Courses arrive as `{ title, language }`; older payloads sent bare titles,
   so a plain string is still read as one. The language rides along because a
   course name doesn't say what is being taught, which is what an
   administrator looking for somebody to cover a class actually wants. A
   course with none set says nothing here rather than "Language not set" —
   the course's own tile is where that gets fixed. */
function BelongRow({ label, tone, courses, languages }: {
  label?: Node;
  tone?: string;
  courses?: { title: string; language?: LangId }[];
  languages: Record<LangId, Lang>;
}) {
  const list = (courses || []).map((c) => (typeof c === "string" ? { title: c } : c));
  if (!list.length) return null;
  return (
    <>
      <span className={`at-belonglabel ${tone}`}>{label}</span>
      <span className="at-belonglist">
        {list.map((c) => (
          <span className="at-belong" key={c.title}>
            {c.title}
            {c.language ? <i>{languageName(languages, c.language)}</i> : null}
          </span>
        ))}
      </span>
    </>
  );
}


/* Pick the language a new deck or card belongs to. Shown only when the person
   teaches more than one, since otherwise there is nothing to decide. */
/* ------------------------------------------------------------------
   One list, everywhere

   Courses, decks, people and cards are different things, but looking
   through a list of them is the same act every time. So the frame is
   shared and only the tile inside it differs: a "New …" button and a
   search box on one row, a select toggle under them, tiles that open on
   tap and carry their own edit and delete, and a bar that rises from the
   bottom once something is ticked.

   Anything not passed simply doesn't appear — a list with no bulk
   actions omits the select toggle rather than showing a dead one.
   ------------------------------------------------------------------ */



/*
 * One person's actions on a People list: a new sign-in key, suspending or
 * reactivating them, and taking them off a space (0.580). Admin's People
 * and Super admin's Everyone had a copy each, which had drifted apart in
 * what they said; this is the one, in Admin's words. `org` names the space
 * where the screen acts in a space other than its own (Super admin);
 * without it the words say "this space". Anything only one screen offers
 * comes after, as children.
 */
/* Asking before a new sign-in key is made, from Admin's People tab and
   from a course's People tab in Admin (0.785): the same question in both. */
function newKeyAsk(
  u: { handle: string; displayName: string },
  onNewKey: (made: { name: string; handle: string; key: string }) => void,
  keyOrg?: string,
): Pending {
  return {
    title: `New sign-in key for ${u.displayName}?`,
    confirmLabel: "Issue a new key",
    body: (
      <p>
        Their current key, and their sign-in link if they have one, stop working the moment you
        do this, on every device they use. Their handle, courses and progress are untouched.
        You&apos;ll see the new key once.
      </p>
    ),
    action: async () => {
      const r = await API.reissueKey(u.handle, keyOrg);
      /* Their tile opens by itself, with the key and the new link (0.640). */
      onNewKey({ name: u.displayName, handle: u.handle, key: r.key });
    },
  };
}

export function PersonActions({ person, org, keyOrg, mayKey, mayAct, suspendable, suspendedHere, removable, onConfirm, onNewKey, children }: {
  person: { handle: string; displayName: string };
  org?: { id: string; name: string } | null;
  /** The space whose say the new key is asked under. */
  keyOrg?: string;
  mayKey: boolean;
  /** Whether suspending, reactivating and removing are offered at all. */
  mayAct: boolean;
  /** Suspended by the super admin everywhere: not this space's to lift. */
  suspendable: boolean;
  suspendedHere: boolean;
  removable: boolean;
  onConfirm: (p: Pending) => void;
  onNewKey: (made: { name: string; handle: string; key: string }) => void;
  children?: Node;
}) {
  const u = person;
  const where = org ? org.name : "this space";
  const inWhere = org ? ` in ${org.name}` : "";
  return (
    <>
      {mayKey && (
        <IconButton icon="key" label="Issue a new sign-in key" onClick={() => onConfirm(newKeyAsk(u, onNewKey, keyOrg))} />
      )}
      {mayAct && suspendable && (suspendedHere ? (
        <IconButton icon="unlock" label={`Reactivate${inWhere}`} onClick={() => onConfirm({
          title: `Reactivate ${u.displayName}${inWhere}?`,
          confirmLabel: "Reactivate",
          body: <p>They can use {where} again and are put back on the courses they were in.</p>,
          action: () => API.reactivateUser(u.handle, org ? org.id : undefined),
        })} />
      ) : (
        <IconButton icon="lock" label={`Suspend${inWhere}`} onClick={() => onConfirm({
          title: `Suspend ${u.displayName}${inWhere}?`,
          confirmLabel: "Suspend them",
          body: (
            <p>
              In {where} only: they come off its courses and can&apos;t use it until reactivated.
              They stay on its People list, marked suspended. Their other spaces are untouched.
              Nothing is deleted.
            </p>
          ),
          action: () => API.suspendUser(u.handle, org ? org.id : undefined),
        })} />
      ))}
      {mayAct && removable && (
        <IconButton icon="close" label={`Remove from ${org ? org.name : "this space"}`} danger onClick={() => onConfirm({
          title: `Remove ${u.displayName} from ${where}?`,
          confirmLabel: "Remove",
          body: (
            <p>
              They come off {where}&apos;s courses and People list, and move to Former members.
              Their account and their other spaces stay. They can come back with an invitation link
              or a course code.
            </p>
          ),
          action: () => API.removeFromSpace(u.handle, org ? org.id : undefined),
        })} />
      )}
      {children}
    </>
  );
}

/*
 * Reports learners sent about cards, as a list (0.580): search, Copy and
 * Clear for what is ticked, and Open card, Copy and Clear on each. Admin's
 * Flags tab and Super admin's Reports drew this twice, the second as plain
 * tiles with less on them; this is the one, and each screen says what its
 * buttons do. `onClear` asks before it clears.
 */
export function ReportList({ flags, languages, busy, copying = false, copyingSays = "", selected, onSelectedChange, onCopy, onClear, onOpen }: {
  flags: Flag[];
  languages: Record<string, any>;
  busy?: boolean;
  copying?: boolean;
  copyingSays?: string;
  selected: Set<string>;
  onSelectedChange: (next: Set<string>) => void;
  onCopy: (flags: Flag[]) => void;
  onClear: (ids: string[]) => void;
  onOpen?: (flag: Flag) => void;
}) {
  return (
    <ItemList
      noun="report"
      items={flags}
      /* In the toolbar rather than at the head of the tab: it
         acts on the list, and the list is what the toolbar is
         for. Everything, because that is the ordinary thing to
         want — the ticked ones are a bulk action below, and one
         at a time is a button on the tile. */
      tools={
        flags.length ? (
          <Button
            size="sm"
            icon="copy"
            disabled={copying}
            onClick={() => onCopy(flags)}
          >
            {copyingSays || `Copy all ${plural(flags.length, "report")}`}
          </Button>
        ) : null
      }
      /* Full width, one to a row. A report is three or four lines
         of somebody's words and a word in a script you may not
         read quickly; in a grid of narrow tiles every one of them
         wraps to a column and none of them can be skimmed. */
      size="large"
      busy={busy}
      empty="Nothing reported. Learners flag a question from the answer screen, and what they send lands here."
      match={(f, q) =>
        flagTitle(f.kind).toLowerCase().includes(q) ||
        (f.handleName || "").toLowerCase().includes(q) ||
        (f.note || "").toLowerCase().includes(q) ||
        (f.prompt || "").toLowerCase().includes(q) ||
        (f.meaning || "").toLowerCase().includes(q)
      }
      selected={selected}
      onSelectedChange={onSelectedChange}
      bulkActions={[
        {
          label: "Copy",
          icon: "copy",
          /* In the order the list has them, not the order they
             were ticked: an export read top to bottom should
             match the screen it was taken from. */
          onClick: (ids) => onCopy(flags.filter((f: Flag) => ids.includes(f.id))),
        },
        {
          label: "Clear",
          icon: "delete",
          danger: true,
          onClick: (ids) => onClear(ids),
        },
      ]}
      renderItem={(f) => {
        const state = CARD_STATES[f.cardState || ""] || null;
        const gist = gistOf(f.note);
        /* The words are in the title now, so the report does not
           say them twice — unless the title could not hold all of
           them, which is the only reason to set them out below. */
        const said = String(f.note || "").trim();
        const rest = said && said !== gist ? f.note : "";
        return (
          <Tile
            title={
              <>
                {flagTitle(f.kind)}
                {/* Their words, at the weight of an answer rather
                    than of a heading: what the report is called
                    is still the first thing read. */}
                {gist && <span className="at-flagsaid">: {gist}</span>}
              </>
            }
            /* Spelled out rather than left as a name beside a
               date: on a screen of reports about other people's
               cards, a bare name reads as easily as whose card it
               was as who complained about it. */
            meta={`Submitted by ${f.handleName || f.handle} · ${dateTime(f.at)}`}
            actions={
              <>
                {onOpen && (!state || state.openable) && f.cardId && (
                  <Button
                    size="sm"
                    icon="view"
                    onClick={(e: React.MouseEvent) => {
                      e.stopPropagation();
                      onOpen(f);
                    }}
                  >
                    Open card
                  </Button>
                )}
                <IconButton
                  icon="copy"
                  label="Copy this report"
                  onClick={(e: React.MouseEvent) => {
                    e.stopPropagation();
                    onCopy([f]);
                  }}
                />
                <IconButton
                  icon="delete"
                  label="Clear this report"
                  danger
                  onClick={(e: React.MouseEvent) => {
                    e.stopPropagation();
                    onClear([f.id]);
                  }}
                />
              </>
            }
            footer={
              <div className="at-flagreport">
                {/* The rest of what they wrote, where the title
                    ran out — so it carries straight on from the
                    line above rather than turning up between the
                    question and the small facts under it, which
                    is where it used to sit and read as a caption
                    on the wrong thing. */}
                {rest && <p className="at-flagreport-note">{rest}</p>}
                {/* The question as it was asked, copied into the
                    report when it was sent: the card may have been
                    edited or withdrawn since, and an id on its own
                    would say nothing. Set in its own script and
                    direction, like every other place the app shows
                    a word — a right-to-left word laid out
                    left-to-right is the thing an administrator
                    would misread first. */}
                {f.prompt && (
                  <p className="at-flagreport-q" lang={f.language} dir={dirOf(languages, f.language)}
                    style={scriptStyle(languages, f.language)}>
                    {f.prompt}
                  </p>
                )}
                {f.meaning && <p className="at-flagreport-en">{f.meaning}</p>}
                {/* The screenshots sent with it (0.838): small, a tap
                    for one full size. */}
                <ShotThumbs of="flag" id={f.id} count={f.shots} />
                <div className="at-flagfoot">
                  <Help>{exerciseLabel(languages, f.language, f.exercise)}</Help>
                  {/* What became of the card since. Said on the
                      tile rather than found on opening it: it is
                      what decides whether the report is still
                      worth acting on. */}
                  {state && (
                    <span
                      className={`at-flag${state.tone ? " " + state.tone : ""}`}
                      title={state.what}
                    >
                      {state.label}
                    </span>
                  )}
                </div>
              </div>
            }
          />
        );
      }}
    />
  );
}

/*
 * A question that must be answered before something is done, and the
 * dialog that asks it (0.580): `ask` puts it up, Yes runs its action
 * through the screen's `run`, and it closes once that worked. `after` is
 * anything the screen does next. Admin, Super admin's Spaces and Everyone
 * each held this by hand; Teaching's dialogs are of several kinds with
 * their own wording and keep their own.
 */
function useConfirm(
  run: (fn: () => Promise<any>) => Promise<any>,
  { busy, after }: { busy?: boolean; after?: (p: Pending) => void } = {},
) {
  const [confirm, setConfirm] = useState<Pending | null>(null);
  const modal = confirm ? (
    <ConfirmModal
      {...confirm}
      busy={busy}
      onCancel={() => setConfirm(null)}
      onConfirm={async () => {
        const ok = await run(async () => {
          await confirm.action();
          return true;
        });
        if (ok) {
          setConfirm(null);
          if (after) after(confirm);
        }
      }}
    />
  ) : null;
  return { confirm, setConfirm, modal };
}

export function CodeBox({ label, code, hint, onNew, busy, long = false }: {
  label?: Node;
  code?: string;
  hint?: Node;
  onNew?: () => void;
  busy?: boolean;
  /** A link rather than a code (0.549): the whole width, its buttons on a line underneath. */
  long?: boolean;
}) {
  const copy = useCopy();
  return (
    <div className="at-codeblock">
      <div className="at-codehead">{label}</div>
      {/* What the code is for, under its name and before the code itself,
          the way a field is explained in the card editor. */}
      {hint && <p className="at-fieldlede">{hint}</p>}
      <div className={`at-codebox${long ? " long" : ""}`}>
        <b>{code || "—"}</b>
        <Button variant="ghost" size="sm"
          disabled={!code}
          onClick={() => void copy(code || "")}
          icon="copy"
        >
          Copy
        </Button>
        {onNew && (
          <Button variant="ghost" size="sm" disabled={busy} onClick={onNew} icon="refresh">{code ? "Replace" : "Create"}</Button>
        )}
      </div>
    </div>
  );
}

/*
 * One person on a list of people, folded (0.640). Built as a form's panel
 * is in the card editor: the name is the heading that opens it, with what
 * says who they are under it, and the arrow. `lead` stays on the folded
 * tile (a course's Teacher and Student switches); `flags` under the
 * heading, open or not. `open` opens it from outside, as when a new key
 * has just been made for them.
 */
export function PersonFold({ title, meta, lead, flags, open: opened = false, children }: {
  title: Node;
  meta?: Node;
  lead?: Node;
  flags?: Node;
  open?: boolean;
  children?: Node;
}) {
  const [open, setOpen] = useState(opened);
  useEffect(() => {
    if (opened) setOpen(true);
  }, [opened]);
  return (
    <div className="at-formblock at-formtile" data-el="person-fold">
      <div className="at-formhead">
        <Pressable className="at-groupfold at-formfold" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
          <span className="at-formnum">{title}</span>
          <span className="at-groupcount">{meta}</span>
          <Icon name={open ? "chevronUp" : "chevronDown"} size={24} />
        </Pressable>
        {lead ? <span className="at-formacts">{lead}</span> : null}
      </div>
      {flags}
      {open ? children : null}
    </div>
  );
}

/* A student's or teacher's private sign-in link, for an admin to pass on (0.640, 0.783). Built
   here from the code the server answered with; nothing for anyone else. */
export function PersonLink({ name, slug, code }: { name: string; slug?: string; code?: string }) {
  if (!code || !slug) return null;
  return (
    <CodeBox
      long
      label={`Private sign-in link for ${name}`}
      hint="Opening it signs them in, with nothing to type. It is for them alone: never post it to a class or a group."
      code={signInLink(window.location.origin, slug, code)}
    />
  );
}

/* A key just made, shown once inside the person's tile (0.640): it is kept
   only as a digest, so this is the one time it can be read. */
export function NewKeyNote({ made, onDone }: {
  made: { name: string; key: string; handle?: string; fresh?: boolean };
  onDone: () => void;
}) {
  return (
    <>
      <CodeBox
        label={`${made.fresh ? "Sign-in key for" : "New sign-in key for"} ${made.name}`}
        code={made.key}
        hint={made.handle ? <>Their handle is <strong>{made.handle}</strong>.</> : undefined}
      />
      <Help>
        {made.fresh
          ? "Send it to them through something private — the key is the whole credential, and anyone holding it is them. "
          : "Give it to them directly. Their old key and link stopped working the moment you made this one; their handle, courses and progress are unchanged. "}
        You won't see the key again, but you can issue another.
      </Help>
      <div className="at-row" style={{ marginTop: 0, marginBottom: 10 }}>
        <Button variant="ghost" size="sm" onClick={onDone}>
          Done
        </Button>
      </div>
    </>
  );
}



/* ------------------------------------------------------------------
   Backup

   Assembling the file happens here rather than on the server, because the
   server can neither hold a whole site in one response nor keep a request
   open long enough to build it. The browser fetches the manifest, then the
   chunks, and writes one file.

   Verifying re-reads a finished file and checks it against the manifest it
   carries — so a bad backup is discovered on a quiet afternoon rather than
   during a recovery.
   ------------------------------------------------------------------ */

const BACKUP_CONCURRENCY = 4;
const RESTORE_BYTES = 3 * 1024 * 1024; // per request, under the function's own limit

/*
 * What a backup is made of, in the parts an administrator would name.
 *
 * One list, read by all four things that need it — what to put in a file,
 * what to take out of one, what a file turns out to hold, and what a clear
 * removes — so the words on those four screens cannot drift apart and a
 * part cannot be added to one of them and forgotten by the others.
 *
 * `kinds` are the chunk kinds the server's manifest names; `prefixes` are
 * the keys those chunks hold, which is what a file has to be filtered by on
 * the way back in. The two are separate because the server batches by one
 * and stores by the other: cards travel as "card" and "owncards" chunks and
 * live under card: and mycards:.
 */
export const BACKUP_PARTS: {
  key: string;
  title: string;
  what: string;
  kinds: string[];
  prefixes: string[];
  index?: string;
  count: string;
  unit: string;
  /* The same part, said of one space's backup (0.584): "Spaces" over a
     file holding one space read as though it held them all. */
  spaceTitle?: string;
  spaceWhat?: string;
}[] = [
  {
    key: "spaces",
    title: "Spaces",
    what: "Each space's name, address, look and admins, and every address it has had.",
    kinds: ["org", "slug", "former", "gone"],
    prefixes: ["org:", "slug:", "former:", "gone:"],
    index: "orgs",
    count: "orgs",
    spaceTitle: "The space itself",
    spaceWhat: "Its name, address, look and admins, and every address it has had.",
    unit: "space",
  },
  {
    key: "people",
    title: "People",
    what: "Accounts and their names, with the fingerprint of each sign-in key — never the keys themselves.",
    kinds: ["user", "keymap"],
    prefixes: ["user:", "key:"],
    index: "users",
    count: "users",
    spaceTitle: "Its people",
    spaceWhat: "Everyone in the space, with the fingerprint of each sign-in key — never the keys themselves.",
    unit: "account",
  },
  {
    key: "courses",
    title: "Courses",
    what: "Who teaches each one, who studies it, and which modules it uses.",
    kinds: ["course"],
    prefixes: ["course:"],
    index: "courses",
    count: "courses",
    spaceWhat: "Its courses: who teaches each one, who studies it, and which modules it uses.",
    unit: "course",
  },
  {
    key: "decks",
    title: "Modules",
    what: "Module names — decks, units and personal sets — and which courses each belongs to.",
    kinds: ["deck"],
    prefixes: ["deck:"],
    index: "decks",
    count: "decks",
    spaceWhat: "Its modules, including its members' My space modules made here.",
    unit: "module",
  },
  {
    key: "cards",
    title: "Cards",
    what: "Every card's wording, its other forms and its grammar, and each teacher's numbers and clock. Not the audio.",
    /* The numbers and the clock with the cards, because that is what they
       are: the material, minus the decks it is filed in — the same line
       clearing draws on the server. They were in the server's manifest and
       in no part here, so every file was made without them and a restore
       of an old one dropped them too. */
    kinds: ["card", "owncards", "system", "mysystems"],
    prefixes: ["card:", "mycards:", "owncards:", "numsys:", "timesys:", "mysystems:"],
    count: "cards",
    spaceWhat: "Every card in the space, including its members' My space cards made here, and its teachers' numbers and clock. Not the audio.",
    unit: "card",
  },
  {
    key: "flags",
    title: "Reported problems",
    what: "What learners flagged from the answer screen, and which question each was about.",
    kinds: ["flag"],
    prefixes: ["flag:"],
    index: "flags",
    count: "flags",
    spaceWhat: "What learners flagged in this space, and which question each was about.",
    unit: "report",
  },
  {
    key: "progress",
    title: "Progress",
    /* Each person's practice document, which lives in the sync store under
       a hash of their key, and the recordings it names (0.583). */
    what: "Each person's practice: what they have answered and when it is next due, and any recordings they made on cards of their own. Put back by folding into whatever practice they have by then, never over it.",
    kinds: ["progress", "paudio"],
    prefixes: ["progress:", "paudio:"],
    count: "progress",
    spaceWhat: "Each member's practice — the whole of it, practice in their other spaces too, since one person has one record of it. Put back by folding into whatever they have practised by then, never over it.",
    unit: "person",
  },
  {
    key: "clips",
    title: "Recordings and images",
    /* The pictures ride with the recordings: both are a card's media,
       stored the same way and reachable only from the cards. */
    what: "The audio and the pictures themselves, which are nearly all of the size of a backup.",
    kinds: ["clip", "image"],
    prefixes: ["clip:", "image:"],
    count: "clips",
    spaceWhat: "The audio and pictures the space's cards and numbers use, which are nearly all of the size of a backup.",
    unit: "recording",
  },
];

/** Every part, which is what a backup means unless somebody says otherwise. */
const ALL_PARTS = BACKUP_PARTS.map((p) => p.key);

const partsChosen = (parts: string[]) => BACKUP_PARTS.filter((p) => parts.includes(p.key));

/* A size as a person reads it. */
export function sizeWords(bytes: number) {
  if (bytes < 1024) return bytes ? "under 1 KB" : "nothing";
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

/* A round limit as people say it: "50 MB", not "50.0 MB". */
const limitWords = (bytes: number) => sizeWords(bytes).replace(/\.0+ /, " ");

/* How much one part adds to a file, from the manifest's bytes per kind. */
export function partBytes(manifest: any, part: { kinds: string[] }) {
  const b = (manifest && manifest.bytes) || {};
  return part.kinds.reduce((n, k) => n + (Number(b[k]) || 0), 0);
}

/* Which parts a file holds. Files made before a backup could be partial say
   nothing, and a file that says nothing holds everything — which was true
   of every file made until now. */
function includedIn(file: any) {
  const said = file && file.manifest && file.manifest.includes;
  return Array.isArray(said) && said.length ? said.filter((k) => ALL_PARTS.includes(k)) : ALL_PARTS;
}

/*
 * Builds the file as a Blob, chunk by chunk, in the order the manifest
 * lists them. Each chunk's JSON goes into the Blob as soon as its turn
 * comes and is not kept: the old version collected every record into one
 * object and then stringified the lot, which held two or three copies of a
 * course's recordings in memory at once and could sink a phone's browser.
 *
 * The checks that used to run over the finished object run here instead,
 * over each chunk as it passes: counts per kind, and whether every deck
 * and recording that is referred to is actually in the file.
 */
/**
 * @param parts  Which of BACKUP_PARTS to put in. Everything by
 *   default, which is what a backup meant before it could be less.
 */
export async function buildBackup(
  onProgress: (done: number, total: number) => void,
  parts: string[] = ALL_PARTS,
  /* Where the manifest comes from: the whole site, or one space (0.546). */
  source: () => Promise<{ manifest: any }> = API.backupManifest,
) {
  const { manifest } = await source();
  return buildFromManifest(manifest, onProgress, parts);
}

/* The file, from a manifest already in hand: the backup screen reads one
   to say how large each part is, and a moment later builds from it. */
async function buildFromManifest(manifest: any, onProgress: (done: number, total: number) => void, parts: string[]) {
  const chosen = partsChosen(parts);
  const kinds = new Set(chosen.flatMap((p) => p.kinds));
  const plan = (manifest.plan || []).filter((c: any) => kinds.has(c.kind));
  const { plan: _drop, ...whole } = manifest;
  /* The file says what it holds, and its counts are the counts of what it
     holds — not of the site. A file that claimed the site's numbers would
     be a file that fails its own check the moment it is verified. */
  const kept = {
    ...whole,
    includes: chosen.map((p) => p.key),
    counts: Object.fromEntries(
      Object.entries(whole.counts || {}).map(([k, v]) => [
        k,
        BACKUP_PARTS.some((p) => p.count === k && !parts.includes(p.key)) ? 0 : v,
      ])
    ),
    /* An index for a part that was left out would name records the file
       does not carry, and a restore folds indexes into what is there. */
    indexes: Object.fromEntries(
      Object.entries(whole.indexes || {}).filter(([what]) =>
        chosen.some((p) => p.index === what)
      )
    ),
    chunks: (whole.chunks || []).filter((c: any) => kinds.has(c.kind)),
    bytes: Object.fromEntries(Object.entries(whole.bytes || {}).filter(([k]) => kinds.has(k))),
    /* Every key the file is meant to hold, chunk by chunk (0.767; audit
       0.759 #43): what lets Verify say exactly what is missing and
       recompute each chunk's digest, rather than count six kinds. */
    plan: plan.map((c: any) => ({ id: c.id, kind: c.kind, keys: c.keys })),
    /* What the server could not read while it listed the file's contents,
       for the parts this file holds. */
    unread: (whole.unread || []).filter((u: any) => plan.some((c: any) => c.keys.includes(u.key)) || chosen.some((p) => p.prefixes.some((x: string) => String(u.key).startsWith(x)))),
  };
  return writeFile(kept, plan, API.backupChunk, parts, onProgress);
}

/**
 * A teacher's cards, decks or both, as a file in the backup's own format —
 * so an administrator's Restore puts them back as they were, and anybody
 * else (an LLM asked what cards to make next, say) reads the same records a
 * backup holds. The plan comes from the server, which leaves out whatever
 * is not this teacher's to take.
 *
 * @param media  Whether the recordings and pictures go in, which are
 *   nearly all of a file's size and nothing a reader of the words wants.
 */
export async function buildExport(
  { cardIds, deckIds: moduleIds, media }: { cardIds: string[]; deckIds: string[]; media: boolean },
  onProgress: (done: number, total: number) => void
) {
  const r = await API.exportPlan(cardIds, moduleIds, media);
  const { plan, ...whole } = r.manifest;
  const parts = [
    /* Decks only where one made it in: a file naming a part it holds
       none of offers that part to Restore for nothing. */
    ...((whole.counts || {}).decks ? ["decks"] : []),
    "cards",
    ...(media ? ["clips"] : []),
  ];
  const kept = {
    ...whole,
    includes: parts,
    about:
      "Cards exported from ManyTongues. Each record under card: is one card: its forms (the word or " +
      "phrase in its script, transliteration and English meaning), grammar and tags. Records " +
      "under deck: are decks, listing their cards by id in cardIds.",
  };
  const built = await writeFile(kept, plan || [], API.exportChunk, parts, onProgress, r.lists || {});
  return { ...built, refused: r.refused || 0 };
}

/* The file itself, from a manifest that already says what it holds and a
   plan of the chunks to fetch for it. `extra` are records the plan does not
   fetch because the server wrote them out in its answer. */
async function writeFile(
  kept: any,
  plan: any[],
  fetchChunk: (keys: string[]) => Promise<any>,
  parts: string[],
  onProgress: (done: number, total: number) => void,
  extra: Record<string, any> = {}
) {
  const digests: Record<string, string> = {};
  /* What the server could not read, said in the file and on the screen. */
  const unread: { key: string; why: string }[] = [...(kept.unread || [])];
  const seen = new Set<string>();
  const refs = { decks: new Set<string>(), clips: new Set<string>() };
  const counts: Record<string, number> = {
    "user:": 0, "course:": 0, "deck:": 0, "card:": 0, "flag:": 0, "clip:": 0, "progress:": 0,
  };

  let blob = new Blob(
    [`{"format":"language-app-backup","manifest":${JSON.stringify(kept)},"records":{`],
    { type: "application/json" }
  );
  let wroteAny = false;
  let done = 0;
  const leading = JSON.stringify(extra);
  if (leading.length > 2) {
    blob = new Blob([blob, leading.slice(1, -1)], { type: "application/json" });
    wroteAny = true;
  }

  /* Chunks are fetched a few at a time but appended in plan order, so the
     file is the same however the network reorders the answers. */
  const ready = new Map();
  let nextToWrite = 0;
  const flush = () => {
    while (ready.has(nextToWrite)) {
      const fragment = ready.get(nextToWrite);
      ready.delete(nextToWrite);
      if (fragment) {
        blob = new Blob([blob, wroteAny ? "," : "", fragment], { type: "application/json" });
        wroteAny = true;
      }
      nextToWrite += 1;
    }
  };

  let cursor = 0;
  const worker = async () => {
    for (;;) {
      const i = cursor++;
      if (i >= plan.length) return;
      const chunk = plan[i];
      const r = await fetchChunk(chunk.keys);
      const records = r.records || {};
      digests[chunk.id] = r.digest;
      for (const u of r.unread || []) if (!unread.some((x) => x.key === u.key)) unread.push(u);
      for (const [key, value] of Object.entries<any>(records)) {
        seen.add(key);
        for (const prefix of Object.keys(counts)) if (key.startsWith(prefix)) counts[prefix] += 1;
        if (key.startsWith("course:")) for (const id of value.decks || []) refs.decks.add(id);
        if (key.startsWith("card:")) {
          for (const h of clipHashes(value)) refs.clips.add(h);
        }
      }
      const json = JSON.stringify(records);
      ready.set(i, json.length > 2 ? json.slice(1, -1) : "");
      flush();
      done += 1;
      onProgress(done, plan.length);
    }
  };
  await Promise.all(Array.from({ length: Math.min(BACKUP_CONCURRENCY, plan.length || 1) }, worker));
  flush();

  blob = new Blob([blob, `},"digests":${JSON.stringify(digests)},"unread":${JSON.stringify(unread)}}`], { type: "application/json" });

  const problems = [...unreadProblems(unread)];
  const expect = [
    ["users", "user:", kept.counts && kept.counts.users],
    ["courses", "course:", kept.counts && kept.counts.courses],
    ["decks", "deck:", kept.counts && kept.counts.decks],
    ["cards", "card:", kept.counts && kept.counts.cards],
    ["reports", "flag:", kept.counts && kept.counts.flags],
    ["clips", "clip:", kept.counts && kept.counts.clips],
    ["progress", "progress:", kept.counts && kept.counts.progress],
  ];
  for (const [label, prefix, want] of expect) {
    if (want !== undefined && counts[prefix] !== want) {
      problems.push(`${label}: manifest says ${want}, file holds ${counts[prefix]}.`);
    }
  }
  /* A part left out on purpose is not a part missing: only what the file
     says it holds is held to holding it. */
  if (parts.includes("decks")) {
    let dangling = 0;
    for (const id of refs.decks) if (!seen.has(`deck:${id}`)) dangling += 1;
    if (dangling) problems.push(`${dangling} module reference(s) point outside the file.`);
  }
  if (parts.includes("clips")) {
    let dangling = 0;
    for (const h of refs.clips) if (!seen.has(`clip:${h}`)) dangling += 1;
    if (dangling) problems.push(`${dangling} recording(s) are referenced but missing.`);
  }

  return { blob, manifest: kept, problems };
}

/*
 * Puts a checked file back. Records go up in requests kept under a few
 * megabytes, in the file's own order — people first — and the indexes
 * last. Since 0.583 the server adds and never overwrites, deciding each
 * record from the site as it is; the owner's choices go with every request
 * in `options`, and what it left alone comes back with why.
 */
/**
 * @param parts  Which of BACKUP_PARTS to put back. A file may
 *   hold more than is wanted — the recordings when only the wording is
 *   being recovered, everybody's accounts when one course is.
 */
export async function restoreBackup(
  file: any,
  onProgress: (done: number, total: number) => void,
  parts: string[] = ALL_PARTS,
  options?: API.RestoreOptions,
) {
  const records = file.records || {};
  const chosen = partsChosen(parts);
  const wanted = (k: string) =>
    chosen.some((p) => p.prefixes.some((prefix) => k.startsWith(prefix)));
  const keys = Object.keys(records).filter((k) => !k.startsWith("index:") && wanted(k));
  const batches: Record<string, any>[] = [];
  let batch: Record<string, any> = {};
  let size = 0;
  let n = 0;
  for (const k of keys) {
    const v = records[k];
    const len = typeof v === "string" ? v.length : JSON.stringify(v).length;
    if (n && (size + len > RESTORE_BYTES || n >= 200)) {
      batches.push(batch);
      batch = {};
      size = 0;
      n = 0;
    }
    batch[k] = v;
    size += len;
    n += 1;
  }
  if (n) batches.push(batch);

  const indexes = (file.manifest && file.manifest.indexes) || {};
  const last: Record<string, any> = {};
  for (const [what, list] of Object.entries(indexes)) {
    if (!Array.isArray(list)) continue;
    /* An index goes back only with the records it names. Restoring
       index:users without the accounts would leave the site listing people
       it cannot read. */
    if (!chosen.some((p) => p.index === what)) continue;
    last[`index:${what}`] = list;
  }
  if (Object.keys(last).length) batches.push(last);

  const sum: { written: number; merged: number; skipped: { key: string; why: string }[]; skippedMore: number } = {
    written: 0, merged: 0, skipped: [], skippedMore: 0,
  };
  for (let i = 0; i < batches.length; i++) {
    const r = await API.restoreChunk(batches[i], options || restoreOptionsFor(file, { kind: "site" }));
    sum.written += r.written || 0;
    sum.merged += r.merged || 0;
    sum.skipped.push(...(r.skipped || []));
    sum.skippedMore += r.skippedMore || 0;
    onProgress(i + 1, batches.length);
  }
  return sum;
}

/*
 * Whose a file is (0.583): the site's, or one space's. A file made before
 * files said so is the site's — it was made by Back up the site, or by a
 * space's old export, and either way the site's door takes it safely.
 */
export type FileScope = { kind: "site" } | { kind: "space"; space: string; slug: string; name: string };
export function fileScope(file: any): FileScope {
  const s = file && file.manifest && file.manifest.scope;
  if (s && s.kind === "space" && typeof s.space === "string" && s.space) {
    return { kind: "space", space: s.space, slug: String(s.slug || ""), name: String(s.name || s.slug || s.space) };
  }
  return { kind: "site" };
}

/* Where a restore was opened: the site's door, one space's, or the door for
   a space that may no longer exist (any space's file). */
export type RestoreDoor =
  /* `into`: the name of the space the site's door is open in, where
     material from before spaces goes (0.589). */
  | { kind: "site"; into?: string }
  | { kind: "space"; space?: string; name?: string };

/* How many of a file's courses, decks and cards name no space: every one
   in a backup taken before spaces (0.542). The server puts them in the
   space the restore is run from — see restoreOne. */
export function unspacedIn(file: any): number {
  const rec = (file && file.records) || {};
  return Object.entries<any>(rec).filter(
    ([k, v]) => /^(course|deck|card):/.test(k) && v && typeof v === "object" && !Array.isArray(v) && !v.org,
  ).length;
}

/** Why a door will not take a file, in words, or "" when it will. */
export function doorRefusal(file: any, door: RestoreDoor): string {
  const s = fileScope(file);
  if (door.kind === "site") {
    return s.kind === "space"
      ? `This is a backup of the space ${s.name}. Restore it from Super admin → Spaces.`
      : "";
  }
  if (s.kind === "site") return "This is a backup of the whole site. Restore it from Super admin → App.";
  if (door.space && s.space !== door.space) {
    return `This is a backup of the space ${s.name}, not of ${door.name || "this space"}.`;
  }
  return "";
}

/* What every request of one restore carries: the owner's choices, and the
   file's facts the server needs to tell people apart — never a verdict. */
export function restoreOptionsFor(
  file: any,
  door: RestoreDoor,
  choices: { bringBack?: string[]; keepSpaceCard?: boolean; newSlugs?: Record<string, string> } = {},
): API.RestoreOptions {
  const s = fileScope(file);
  const records = (file && file.records) || {};
  const created: Record<string, number> = {};
  for (const [k, v] of Object.entries<any>(records)) {
    if (k.startsWith("user:") && v && typeof v.created === "number") created[k.slice(5)] = v.created;
  }
  const indexes = (file && file.manifest && file.manifest.indexes) || {};
  return {
    scope: s.kind === "space" && door.kind === "space" ? { kind: "space", space: s.space } : { kind: "site" },
    fileOrgs: Array.isArray(indexes.orgs) ? indexes.orgs : [],
    created,
    bringBack: choices.bringBack || [],
    keepSpaceCard: choices.keepSpaceCard !== false,
    newSlugs: choices.newSlugs || {},
  };
}

/* What the preview is sent: the few fields of the file it needs, never its
   records whole. Only for the parts being put back. */
export function previewBody(file: any, options: API.RestoreOptions, parts: string[] = ALL_PARTS) {
  const records = (file && file.records) || {};
  const of = (prefix: string) => Object.keys(records).filter((k) => k.startsWith(prefix));
  const has = (part: string) => parts.includes(part);
  return {
    options,
    fileScope: fileScope(file),
    users: of("user:").map((k) => {
      const u = records[k] || {};
      return { handle: k.slice(5), created: u.created, orgs: u.orgs, org: u.org, displayName: u.displayName };
    }),
    courses: has("courses")
      ? of("course:").map((k) => {
          const c = records[k] || {};
          return { id: c.id || k.slice(7), org: c.org, title: c.title, teachers: c.teachers, students: c.students };
        })
      : [],
    orgs: has("spaces") ? of("org:").map((k) => ({ id: k.slice(4), slug: (records[k] || {}).slug, name: (records[k] || {}).name })) : [],
    keys: {
      cards: has("cards") ? of("card:").map((k) => k.slice(5)) : [],
      decks: has("decks") ? of("deck:").map((k) => k.slice(5)) : [],
      courses: has("courses") ? of("course:").map((k) => k.slice(7)) : [],
      flags: has("flags") ? of("flag:").map((k) => k.slice(5)) : [],
    },
  };
}

/* Why a record was left alone, in the words the report uses. */
const LEFT_BECAUSE: Record<string, string> = {
  exists: "already here",
  kept: "account already here, left as it is",
  "key-changed": "key changed since",
  "not-member": "not in this space",
  deleted: "deleted since the backup",
  "other-person": "the name now belongs to someone else",
  "no-account": "no account to put it under",
  "account-exists": "the account is here",
  "slug-taken": "address taken",
  "code-taken": "code in use by another course",
  "too-large": "too large",
  "not-allowed": "not allowed",
  unreadable: "could not be read",
  busy: "being changed at the same moment; run it again",
  empty: "empty in the file",
  error: "could not be written",
};
/* Reasons that are about a person, which the report lists by name. */
const ABOUT_PEOPLE = new Set(["kept", "key-changed", "not-member", "deleted", "other-person"]);

/* What a record is, said as a person would say it. */
const KIND_NAMES: [string, string, string][] = [
  ["progress:", "person's practice", "people's practice"],
  ["paudio:", "practice recording", "practice recordings"],
  ["user:", "account", "accounts"],
  ["key:", "sign-in key", "sign-in keys"],
  ["course:", "course", "courses"],
  ["deck:", "module", "modules"],
  ["card:", "card", "cards"],
  ["cards:", "module's list of cards", "modules' lists of cards"],
  ["mycards:", "teacher's list of cards", "teachers' lists of cards"],
  ["numsys:", "number system", "number systems"],
  ["timesys:", "clock", "clocks"],
  ["mysystems:", "teacher's list of numbers", "teachers' lists of numbers"],
  ["flag:", "reported problem", "reported problems"],
  ["clip:", "recording", "recordings"],
  ["image:", "picture", "pictures"],
  ["org:", "space", "spaces"],
  ["former:", "list of former members", "lists of former members"],
  ["gone:", "former account", "former accounts"],
  ["slug:", "space address", "space addresses"],
];
const kindOf = (key: string) => KIND_NAMES.find(([p]) => key.startsWith(p));
/* "3 pictures, 1 person's practice (sam)": counts by kind, naming people. */
function describeKeys(keys: string[]) {
  const by = new Map<string, string[]>();
  for (const k of keys) {
    const kind = kindOf(k);
    const label = kind ? kind[0] : "other";
    by.set(label, (by.get(label) || []).concat([k]));
  }
  return [...by.entries()].map(([prefix, ks]) => {
    const kind = KIND_NAMES.find(([p]) => p === prefix);
    const name = kind ? (ks.length === 1 ? kind[1] : kind[2]) : ks.length === 1 ? "other record" : "other records";
    const who = prefix === "progress:" ? ` (${ks.map((k) => k.split(":")[1]).join(", ")})` : "";
    return `${ks.length} ${name}${who}`;
  }).join(", ");
}
/* What the server could not read while the file was made. */
function unreadProblems(unread: { key: string; why: string }[]) {
  /* "absent" is a record the plan named that does not exist, which is
     ordinary (a teacher who has written no numbers) and not a problem. */
  const bad = unread.filter((u) => u.why === "unreadable").map((u) => u.key);
  return bad.length ? [`Could not be read on the server, so not in this file: ${describeKeys(bad)}.`] : [];
}

/* What a finished file says about itself, checked against what it holds. */
export function verifyBackup(file: any) {
  const problems = [];
  if (!file || file.format !== "language-app-backup") return ["Not a backup file."];
  const m = file.manifest || {};
  const rec = file.records || {};
  const has = includedIn(file);
  if (m.version !== 1) problems.push(`Made by a different version (${m.version}).`);

  /* A file that lists what it should hold (0.767) is held to every key of
     it, of every kind: sign-in keys, pictures and spaces included, which a
     count of six kinds never looked at (audit 0.759 #43). */
  const unread: { key: string; why: string }[] = Array.isArray(file.unread) ? file.unread : Array.isArray(m.unread) ? m.unread : [];
  problems.push(...unreadProblems(unread));
  if (Array.isArray(m.plan)) {
    const excused = new Set(unread.map((u) => u.key));
    const missing = m.plan.flatMap((c: any) => (c.keys || []).filter((k: string) => !(k in rec) && !excused.has(k)));
    if (missing.length) problems.push(`Missing from the file: ${describeKeys(missing)}.`);
  }

  const count: (prefix: string) => number = (prefix) => Object.keys(rec).filter((k) => k.startsWith(prefix)).length;
  const expect = [
    ["users", "user:", m.counts && m.counts.users],
    ["courses", "course:", m.counts && m.counts.courses],
    ["decks", "deck:", m.counts && m.counts.decks],
    ["cards", "card:", m.counts && m.counts.cards],
    ["clips", "clip:", m.counts && m.counts.clips],
    ["progress", "progress:", m.counts && m.counts.progress],
  ];
  for (const [label, prefix, want] of expect) {
    const got = count(prefix);
    if (want !== undefined && got !== want) {
      problems.push(`${label}: manifest says ${want}, file holds ${got}.`);
    }
  }

  /* References that would dangle on restore. Reported, not repaired — this
     tells you whether the backup is whole, which is the question. */
  let danglingModules = 0;
  let danglingClips = 0;
  for (const [key, value] of Object.entries<any>(rec)) {
    if (key.startsWith("course:")) {
      for (const id of value.decks || []) if (!rec[`deck:${id}`]) danglingModules += 1;
    }
    if (key.startsWith("card:")) {
      for (const h of clipHashes(value)) if (!rec[`clip:${h}`]) danglingClips += 1;
    }
  }
  /* Only what the file set out to hold is held to holding it: a backup of
     the wording alone is not a broken backup for having no audio in it. */
  if (has.includes("decks") && danglingModules) {
    problems.push(`${danglingModules} module reference(s) point outside the file.`);
  }
  if (has.includes("clips") && danglingClips) {
    problems.push(`${danglingClips} recording(s) are referenced but missing.`);
  }
  return problems;
}

/*
 * Whether each part of the file is still what the server sent (0.767;
 * audit 0.759 #43). Every chunk's digest has been written into the file
 * since backups began, and nothing ever read it, so a recording whose
 * sound was replaced, or a practice document emptied, passed. A file made
 * before it listed its keys cannot be checked this way and says nothing.
 */
export async function verifyDigests(file: any): Promise<string[]> {
  const m = (file && file.manifest) || {};
  const rec = (file && file.records) || {};
  const digests = (file && file.digests) || {};
  const subtle = globalThis.crypto && globalThis.crypto.subtle;
  if (!Array.isArray(m.plan) || !subtle) return [];
  const changed: string[] = [];
  for (const c of m.plan) {
    const want = digests[c.id];
    if (!want) continue;
    const held: Record<string, any> = {};
    for (const k of c.keys || []) if (k in rec && rec[k] !== null && rec[k] !== undefined) held[k] = rec[k];
    const bytes = new TextEncoder().encode(JSON.stringify(held));
    const hex = [...new Uint8Array(await subtle.digest("SHA-256", bytes))].map((b) => b.toString(16).padStart(2, "0")).join("");
    if (hex !== want) changed.push(...Object.keys(held));
  }
  return changed.length ? [`Changed since it was made: a part holding ${describeKeys(changed)}.`] : [];
}

/* Both checks, as Verify and Restore show them. */
export async function checkBackupFile(file: any): Promise<string[]> {
  const problems = verifyBackup(file);
  if (problems[0] === "Not a backup file.") return problems;
  return problems.concat(await verifyDigests(file));
}

/* ------------------------------------------------------------------
   The courses page

   The same page on both sides of the app: the courses you are in, then a
   clearly separate box for joining another. Only the words differ — a
   student joins a course, a teacher joins one to teach — so the wording
   is passed in rather than the page being written twice.
   ------------------------------------------------------------------ */


/*
 * To do, at the top of Teaching's Home (0.693): everything waiting on the
 * teacher, each with the way to it, gathered from where it used to be said
 * — bands across the top, lines over the Cards list, a note inside each
 * course. With nothing waiting it says so warmly, under a cup of tea, so
 * an empty To do reads as done rather than as broken.
 */
type TodoItem = { key: string; icon: string; text: string; course?: string; module?: string };
type TodoAction = { label: string; onClick: () => void; quiet?: boolean };

/* One white list since 0.753 (the owner's 10a, 11b, 12a): a slim row per
   thing waiting, saying what is missing, its way to fix it a green link.
   The whole row does what its first link does. The first three show; the
   rest wait behind "Show N more". */
function TodoSection({ items, actionsOf }: {
  items: TodoItem[];
  actionsOf: (item: TodoItem) => TodoAction[];
}) {
  const [all, setAll] = useState(false);
  const shown = todoShown(items, all);
  return (
    <section className="at-section at-coursesection" data-el="todo">
      <h3 className="at-sectionhead">To do</h3>
      {items.length ? (
        <div className="at-todolist" data-el="todo-list">
          {shown.map((it) => {
            const acts = actionsOf(it);
            const first = acts[0];
            return (
              <div className="at-todorow" key={it.key} data-el="todo-item" data-todo={it.key}
                onClick={first ? first.onClick : undefined}>
                <span className="at-todoico" aria-hidden="true"><Icon name={it.icon} size={18} /></span>
                <div className="at-todobody">
                  <p className="at-todotext">{it.text}</p>
                  {acts.length ? (
                    <div className="at-todoacts">
                      {acts.map((a) => (
                        <button type="button" key={a.label} className={"at-todolink" + (a.quiet ? " quiet" : "")}
                          onClick={(e) => { e.stopPropagation(); a.onClick(); }}>
                          {a.label}
                          {a.quiet ? null : <span className="at-todogo" aria-hidden="true"><Icon name="chevronDown" size={14} /></span>}
                        </button>
                      ))}
                    </div>
                  ) : null}
                </div>
              </div>
            );
          })}
          {todoHidden(items, all) > 0 ? (
            <button type="button" className="at-todomore" data-el="todo-more" onClick={() => setAll(true)}>
              {`Show ${todoHidden(items, all)} more`}
            </button>
          ) : null}
        </div>
      ) : (
        /* Slim (0.733, the owner's choice): the same dashed box and cup on
           one row, so a quiet To do takes a third of the room it did and
           the courses under it come up the screen. */
        <Empty slim art={<TeaArt />}>You&rsquo;re all caught up. Your students have everything they need.</Empty>
      )}
    </section>
  );
}

/* The line that opens a course's Modules tab (0.795, the owner's 3a), in
   Teaching and in Admin alike: what a module is, in Material's words. */
const MODULES_LINE = "The groups of cards students in this course learn.";

export function CoursesPage({
  courses,
  languages,
  busy,
  error,
  lead,
  emptyLead,
  joinTitle,
  joinHint,
  joinPlaceholder,
  joinNote,
  onJoin,
  renderCourse,
  footer,
  groups,
  top,
  joinButton,
  noneAtAll,
  searchFrom,
}: {
  courses: Course[];
  /** Join as a button at the foot of My courses, opening a panel with the
      code box, in place of a section of its own (0.733, Teaching's Home).
      Left out, the join box is drawn as it always was: the learner's side. */
  joinButton?: { label: string; first: string; none: Node; title: string };
  /** No course at all, as against none in the languages switched on:
      Teaching's Home then says so in a box with its Join button. */
  noneAtAll?: boolean;
  /** Search the courses only from this many on (0.733): a list of five
      fits on a screen and is read, not searched. Left out, always. */
  searchFrom?: number;
  /** What comes before the courses: Teaching's To do (0.693). */
  top?: Node;
  /** The courses under a heading each, in place of one "My courses" list:
      a learner's spaces, when they are in more than one (memberships). */
  groups?: { key: string; title: string; courses: Course[] }[];
  languages: Record<LangId, Lang>;
  busy?: boolean;
  error?: Node;
  /** A line over the list. Neither side has one since 0.693: the tiles say
      what opening one does. */
  lead?: Node;
  emptyLead?: Node;
  joinTitle?: Node;
  joinHint?: Node;
  joinPlaceholder?: string;
  joinNote?: Node;
  /** Without it, no join box: the super admin trying a space (0.574). */
  onJoin?: (code: string) => any;
  renderCourse: (course: Course) => Node;
  footer?: Node;
}) {
  const [code, setCode] = useState("");
  const [joining, setJoining] = useState(false);
  const asButton = !!joinButton && !!onJoin;
  const join = () => {
    if (!onJoin || !code.trim()) return;
    onJoin(code.trim());
    setCode("");
    setJoining(false);
  };
  const searchable = searchFrom === undefined || courses.length >= searchFrom;
  /* Teaching with no course at all: a box saying so, with the way in. */
  const firstNudge = asButton && noneAtAll;
  const lineOver = courses.length ? lead : firstNudge ? null : emptyLead;
  return (
    <>
      {top}
      {lineOver ? <Help>{lineOver}</Help> : null}

      <Notice kind="error">{error}</Notice>

      {/* Nobody's courses is not a list with nothing in it: the heading over
          an empty box only asks what went missing. The lead above already
          says what to do, so the join box below is the whole screen until
          there is a first course. */}
      {/* One list, with its own search (0.580); for someone in several
          spaces (memberships), headed by space within it. */}
      {courses.length > 0 && (
        <section className="at-section at-coursesection" data-el="courses-of-space">
          <h3 className="at-sectionhead">Your courses</h3>
          <ItemList
            noun="course"
            items={groups ? groups.flatMap((g) => g.courses) : courses}
            size="large"
            busy={busy}
            empty="No courses match."
            match={searchable ? (c, q) => c.title.toLowerCase().includes(q) : undefined}
            groups={groups ? groups.map((g) => ({ key: g.key, label: String(g.title) })) : undefined}
            groupOf={groups ? (c) => (groups.find((g) => g.courses.includes(c)) || { key: "" }).key : undefined}
            renderItem={renderCourse}
          />
          {asButton && joinButton ? (
            <>
              <Button icon="add" className="at-blockbtn at-joinmore" onClick={() => setJoining(true)}>{joinButton.label}</Button>
              {joinNote ? <Help>{joinNote}</Help> : null}
            </>
          ) : null}
        </section>
      )}

      {/* Teaching with nothing to teach yet (0.733): the box says why the
          screen is bare and holds the way in. */}
      {courses.length === 0 && firstNudge && joinButton ? (
        <section className="at-section at-coursesection" data-el="courses-of-space">
          <h3 className="at-sectionhead">Your courses</h3>
          <Nudge icon="school" tone="attention" action={<Button variant="primary" icon="add" onClick={() => setJoining(true)}>{joinButton.first}</Button>}>
            {joinButton.none}
          </Nudge>
          {joinNote ? <Help>{joinNote}</Help> : null}
        </section>
      ) : courses.length === 0 && asButton && joinButton ? (
        /* Courses, but none in the languages switched on: the line above
           says so, and joining another is still one press away. */
        <section className="at-section at-coursesection">
          <Button icon="add" className="at-blockbtn at-joinmore" onClick={() => setJoining(true)}>{joinButton.label}</Button>
          {joinNote ? <Help>{joinNote}</Help> : null}
        </section>
      ) : null}

      {joining && joinButton ? (
        <PickSheet title={joinButton.title} lede={typeof joinHint === "string" ? joinHint : undefined} onClose={() => setJoining(false)}>
          <div className="at-toolbar">
            <input
              className="at-input at-search"
              placeholder={joinPlaceholder}
              aria-label={joinPlaceholder}
              value={code}
              autoCapitalize="characters"
              autoFocus
              onChange={(e) => setCode(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") join();
              }}
            />
            <Button variant="primary" disabled={!code.trim() || busy} onClick={join}>
              <Icon name="school" />
              Join
            </Button>
          </div>
        </PickSheet>
      ) : null}

      {/* The heading names the section; the box holds only the doing. */}
      {onJoin && !asButton && (
      <section className="at-section at-coursesection">
        <h3 className="at-sectionhead">{joinTitle}</h3>
        <div className="at-joinbox">
          <Help>
            {joinHint}
          </Help>
        <div className="at-toolbar">
          <input
            className="at-input at-search"
            placeholder={joinPlaceholder}
            value={code}
            autoCapitalize="characters"
            onChange={(e) => setCode(e.target.value)}
          />
          <Button variant="primary"
            disabled={!code.trim() || busy}
            onClick={() => {
              onJoin(code.trim());
              setCode("");
            }}
          >
            <Icon name="school" />
            Join
          </Button>
        </div>
          {joinNote && (
            <Help>
              {joinNote}
            </Help>
          )}
        </div>
      </section>
      )}

      {footer}
    </>
  );
}

/* ------------------------------------------------------------------
   Course settings

   Everything about one course, on its own screen — the same shape as deck
   settings and the card editor. It used to be an inline panel that pushed
   the rest of the list down, which meant the admin screen behaved unlike
   every other list in the app.
   ------------------------------------------------------------------ */

/*
 * One person in a course, and what they are there to do.
 *
 * The two roles are independent, so they are two switches rather than one
 * picker: a person can teach and study the same course, and a teacher only
 * gets its cards in their own practice if they are enrolled as a student
 * too. Nothing is switched on for them — being made a teacher does not
 * quietly enrol them — because guessing is what filled this list with
 * duplicates in the first place.
 */
/**
 * @param props  The caller knows whose row this is, so only the answer comes back.
 */
function RosterRow({ handle, name, me, teaching, studying, busy, onSetRole, inside, open = false }: {
  handle: string;
  name?: string;
  me?: string;
  teaching: boolean;
  studying: boolean;
  busy?: boolean;
  onSetRole: (role: "teacher" | "student", on: boolean) => void;
  /** What opening the row shows — their sign-in link (0.640; teachers too since 0.783). Without it, nothing opens. */
  inside?: Node;
  /** Opened from outside: when a new key has just been made for them. */
  open?: boolean;
}) {
  const role: (key: "teacher" | "student", cls: string, label: string, on: boolean) => Node = (key, cls, label, on) => (
    <button
      type="button"
      className={`at-role ${cls}${on ? " on" : ""}`}
      aria-pressed={on}
      disabled={busy}
      onClick={() => onSetRole(key, !on)}
    >
      {label}
    </button>
  );
  const roles = (
    <span className="at-roles">
      {role("teacher", "teach", "Teacher", teaching)}
      {role("student", "study", "Student", studying)}
    </span>
  );
  /* Folded where there is something to open (0.640), with the switches
     kept on the folded row, so setting up a class is still a tap each. */
  if (inside) {
    return (
      <PersonFold title={<PersonName name={name} handle={handle} me={me} />} meta={handle} lead={roles} open={open}>
        {inside}
      </PersonFold>
    );
  }
  return (
    <div className="at-item at-rosterrow">
      <div className="grow">
        <div className="en">
          <PersonName name={name} handle={handle} me={me} />
        </div>
        <div className="at-handle">{handle}</div>
      </div>
      {roles}
    </div>
  );
}

/*
 * Which exercises a course's students are asked (0.627) — see
 * course-practice.ts. The four shortcuts at the top set and lock the
 * switches of the exercises that use English; every other switch is the
 * teacher's, and Custom unlocks the lot. Saved as it is tapped, like the
 * decks below it; a change that would leave cards with no question at all
 * says how many first and asks.
 */
const MODE_LABEL: Record<PracticeMode, string> = {
  with: "With translation",
  little: "Little translation",
  none: "No translation",
  custom: "Custom",
};
/* What each preset does (0.708); since 0.735 always under its own row, so
   a teacher reads all four before a tap that changes what students get. */
/* Each choice's picture (0.738, the owner's 2b). */
const MODE_ICON: Record<PracticeMode, string> = {
  with: "english",
  little: "englishLittle",
  none: "image",
  custom: "tune",
};
const MODE_SAYS: Record<PracticeMode, string> = {
  with: "Students see English in questions and answers.",
  little: "Students see English only where a card needs it.",
  /* "only" since 0.735 (the owner's wording): this is the whole of what
     students get, not a list of extras. */
  none: "No English: only pictures, sound and the language itself.",
  custom: "Choose each exercise yourself.",
};

/*
 * A personal set's own section, on its deck screen (0.632; since 0.633
 * only on a deck made as a set, which stays one): its wording, its word
 * lists (other decks of the same courses), the words said with the name,
 * and what is asked. The deck's cards with a picture are the set's
 * pictures, edited as any deck's cards are; nothing here touches them.
 * Its own draft, saved whole through save-set — see src/sets.ts.
 */
const SET_WORDING: [keyof SetConfig["wording"], string, string][] = [
  ["question", "The question", "Asked once for each picture."],
  ["none", "The doesn't-apply button", "Leaves that picture out for that student."],
  ["askName", "Asking the name", "In practice, when the picture's name is the answer."],
  ["askWord", "Asking their word", "In practice, when the student's own word is the answer."],
  ["askBoth", "Asking both", "In practice, when the answer is their word with the name."],
];

function SetSection({ module, modules, cards, busy, onSave }: {
  module: Module;
  /** Every deck the teacher can see, for the lists to be chosen from. */
  modules: Module[];
  cards: Card[];
  busy?: boolean;
  onSave: (next: SetConfig) => void;
}) {
  const saved = readSet(module.set, module.id);
  const [draft, setDraft] = useState<SetConfig | null>(saved);
  const [picking, setPicking] = useState(false);
  /* A save elsewhere — another teacher, this one on another device —
     starts the draft again from what is stored. */
  const savedKey = JSON.stringify(saved);
  useEffect(() => {
    setDraft(readSet(module.set, module.id));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [savedKey, module.id]);
  const courseIds = (module.courses || []).map((l) => l.courseId);
  const offered = modules.filter((d) => d.id !== module.id && !d.set && !d.personal
    && (d.courses || []).some((l) => courseIds.includes(l.courseId)));
  const wordsOf = (moduleId: string) => cards.filter((c) => (c.decks || []).includes(moduleId)
    && !isSentence(c) && !isDialog(c) && !!(formsOf(c)[0] || {}).ar && !!(formsOf(c)[0] || {}).en);
  const own = cards.filter((c) => (c.decks || []).includes(module.id));
  const pictured = (c: Card) => Array.isArray((formsOf(c)[0] || {}).images) && ((formsOf(c)[0] || {}).images || []).length > 0;
  const titleOf = (id: string) => (modules.find((d) => d.id === id) || { title: "A deck you can't see" }).title;
  const changed = JSON.stringify(draft) !== savedKey;
  const edit = (patch: Partial<SetConfig>) => draft && setDraft({ ...draft, ...patch });

  const head = (
    <div className="at-formhead">
      <span className="at-formnum">Personal set</span>
      <span className="at-formrole">
        Each student answers a question about each picture once, and is then asked with their own word.
      </span>
    </div>
  );
  if (!draft) return null;
  if (picking) {
    return (
      <ModulePickScreen
        title="Words to choose from"
        modules={offered.map((d) => ({ id: d.id, title: d.title, locked: d.locked, cardCount: d.cardCount }))}
        chosen={draft.lists}
        onToggle={(id, wasOn) => edit({ lists: wasOn ? draft.lists.filter((x) => x !== id) : draft.lists.concat([id]) })}
        confirm="Done"
        onConfirm={() => setPicking(false)}
        onCancel={() => setPicking(false)}
        empty="No other deck is in this set's courses yet. Make a deck of words, add it to the course, and choose it here."
      />
    );
  }
  const lists = draft.lists.map((id) => ({ id, title: titleOf(id), cards: wordsOf(id) }));
  const firstPicture = own.find(pictured);
  const firstWord = lists.length && lists[0].cards.length ? formsOf(lists[0].cards[0])[0] : null;
  const sampleName = (firstPicture && formsOf(firstPicture)[0].ar) || "Lan";
  const sampleWord = (firstWord && firstWord.ar) || "…";
  const gaps = setGaps(draft, lists.map((l) => ({ title: l.title, words: l.cards.map((c) => ({ en: formsOf(c)[0].en || "" })) })),
    own.map((c) => ({ picture: pictured(c) })));
  return (
    <div className="at-formblock" data-el="set-section">
      {head}
      <Help>Its pictures are this set&rsquo;s cards that have a picture. Add and record them as on any module.</Help>

      {SET_WORDING.map(([key, label, lede]) => (
        <Field key={key} label={label} lede={lede}>
          <input
            className="at-input"
            aria-label={label}
            maxLength={120}
            value={draft.wording[key]}
            disabled={busy}
            onChange={(e) => edit({ wording: { ...draft.wording, [key]: e.target.value } })}
          />
        </Field>
      ))}

      <Field label="Words to choose from" lede="Other decks of this course, each an ordinary deck of words. With two or more, each student picks one deck.">
        {lists.map((l) => (
          <Tile
            key={l.id}
            title={l.title}
            meta={plural(l.cards.length, "word")}
            actions={<IconButton icon="close" label={`Remove ${l.title}`} disabled={busy}
              onClick={() => edit({ lists: draft.lists.filter((x) => x !== l.id), named: draft.named.filter((n) => !l.cards.some((c) => c.id === n)) })} />}
          />
        ))}
        <div className="at-chips">
          <Button size="sm" icon="add" disabled={busy} onClick={() => setPicking(true)}>Add a deck</Button>
        </div>
      </Field>

      {lists.length > 0 && (
        <Field label="Said with the name" lede="Tick the words that are said together with a person's name.">
          {lists.map((l) => (
            <div key={l.id}>
              <p className="at-eyebrow">{l.title}</p>
              <CheckList
                options={l.cards.map((c) => ({ id: String(c.id), title: formsOf(c)[0].ar, note: formsOf(c)[0].en }))}
                chosen={draft.named}
                onToggle={(id, wasOn) => edit({ named: wasOn ? draft.named.filter((x) => x !== id) : draft.named.concat([id]) })}
                empty="No words in this deck yet."
              />
            </div>
          ))}
        </Field>
      )}

      <Field label="What is asked" lede="Each picture takes turns between these.">
        <CheckList
          options={[
            { id: "name", title: "The name", note: sampleName },
            { id: "word", title: "Their word", note: sampleWord },
            { id: "both", title: "Both together", note: pairText(draft, sampleWord, sampleName) },
          ]}
          chosen={(["name", "word", "both"] as const).filter((k) => draft.asks[k])}
          onToggle={(id, wasOn) => edit({ asks: { ...draft.asks, [id]: !wasOn } })}
        />
        <Segmented
          label="The word goes"
          disabled={busy}
          options={[{ value: "before", label: "Before the name" }, { value: "after", label: "After the name" }]}
          value={draft.order}
          onChange={(v) => edit({ order: v })}
        />
      </Field>

      {gaps.map((g) => <Notice key={g} kind="warn">{g}</Notice>)}

      <Help>You won&rsquo;t see what each student chose. It is included only in a problem report a student sends.</Help>
      <div className="at-chips at-mt3">
        <Button variant="primary" icon="save" disabled={busy || !changed} onClick={() => onSave(readSet(draft, module.id) || emptySet())}>Save</Button>
      </div>

    </div>
  );
}

function PracticeSection({ course, cards, lang, busy, onSave }: {
  course: Course;
  /** The cards of the course's decks, as the teacher's lists hold them. */
  cards: Card[];
  lang: Lang | null;
  busy?: boolean;
  onSave: (next: CoursePractice) => void;
}) {
  const now: CoursePractice = readPractice(course.practice) || { mode: "with", off: [] };
  const [asking, setAsking] = useState<{ next: CoursePractice; n: number } | null>(null);
  const [showUntaught, setShowUntaught] = useState(false);
  /* Which groups are open under a preset (0.735): all shut to begin with,
     and shut again when the preset changes, so what opens is what was
     asked about under this one. */
  const [opened, setOpened] = useState<Set<number>>(() => new Set());
  useEffect(() => setOpened(new Set()), [now.mode]);
  const untaught = useMemo(() => untaughtWithoutEnglish(cards), [cards]);
  /* The exercises this course's language words, by level. A type the pack
     has no wording for is not one its cards can be asked. */
  const byLevel = useMemo(() => {
    const out: Map<number, string[]> = new Map();
    for (const t of TYPES) {
      const spec = lang ? exOf(t, lang) : null;
      if (!spec || spec.retired) continue;
      const l = levelOf(t);
      out.set(l, (out.get(l) || []).concat([t]));
    }
    return [...out.entries()].sort((a, b) => a[0] - b[0]);
  }, [lang]);
  const ask = (next: CoursePractice) => {
    const n = withoutQuestions(cards, next);
    if (n > withoutQuestions(cards, now)) setAsking({ next, n });
    else onSave(next);
  };
  const flip = (type: string, on: boolean) => {
    const off = on ? now.off.filter((t) => t !== type) : [...new Set(now.off.concat([type]))];
    ask({ mode: now.mode, off });
  };
  const word = (c: Card) => {
    const f = (c.forms || [])[0] || ({} as Record<string, any>);
    return `${f.ar || ""}${f.en ? ` — ${f.en}` : ""}`;
  };
  return (
    <div className="at-formblock">
      {/* One line, no heading: the tab already says Exercises (0.795, the
          owner's 1a, 5a). The warning about older phones went with it. */}
      <Help className="at-tabline">What students in this course are asked.</Help>
      {/* Four choices, each saying what it does (0.735, the owner's 6a):
          every tap changes what students get, so each explains itself
          before it is made. Since 0.738 (the owner's 2b) as tiles with a
          picture, the New module panel's look. */}
      <TileChoice
        label="How much English"
        value={now.mode}
        disabled={busy}
        onChange={(mode) => {
          if (busy) return;
          if (mode !== now.mode) ask({ mode, off: now.off });
        }}
        options={PRACTICE_MODES.map((m) => ({ value: m, label: MODE_LABEL[m], note: MODE_SAYS[m], icon: MODE_ICON[m] }))}
      />
      {/* Switches set under an earlier Custom choice still apply. */}
      {now.mode !== "custom" && now.off.length > 0 && (
        <Help>
          {`${now.off.length} ${now.off.length === 1 ? "exercise is" : "exercises are"} switched off from an earlier Custom choice. Choose Custom to see or change them.`}
        </Help>
      )}
      {now.mode === "none" && untaught.length > 0 && (
        <p className="at-practice-warn">
          {plural(untaught.length, "word")} cannot be taught without English.{" "}
          <button type="button" className="at-linkbtn" onClick={() => setShowUntaught((v) => !v)}>
            {showUntaught ? "Hide them" : "See them"}
          </button>
        </p>
      )}
      {now.mode === "none" && showUntaught && untaught.length > 0 && (
        <ul className="at-practice-untaught">
          {untaught.map((c) => <li key={c.id}>{word(c)}</li>)}
        </ul>
      )}
      {/* Under a preset, what it asks, a group at a time (0.735, the
          owner's 7a): a fixed label over the four groups, each folded with
          its count, opening to read — the preset decides, so no switches. */}
      {now.mode !== "custom" && (
        <div className="at-field at-practice-asks">
          <label className="at-label">What this asks</label>
          {/* What "If needed" in the rows means, said once above them and
              drawn as it is drawn there, so the eye links the two (0.738,
              the owner's 3a and 6b). Only Little translation uses it. */}
          {now.mode === "little" && (
            <p className="at-practice-key">
              <span className="at-practice-keyhead">In the list below</span>
              <span className="at-practice-state where">If needed</span>
              {" = asked only for a card with no other way in, such as a word with no picture or recording."}
            </p>
          )}
          {byLevel.map(([level, types]) => {
            const on = types.filter((t) => switchOf(now, t) !== "off").length;
            const open = opened.has(level);
            const name = LEVEL_NAME[level] || `Level ${level}`;
            return (
              <div key={level} className="at-practice-group">
                <button
                  type="button"
                  className="at-practice-fold"
                  aria-expanded={open}
                  onClick={() =>
                    setOpened((was) => {
                      const next = new Set(was);
                      if (next.has(level)) next.delete(level);
                      else next.add(level);
                      return next;
                    })
                  }
                >
                  <b>{name}</b>
                  <span className="at-practice-foldcount">{`${on} of ${types.length} on`}</span>
                  <Icon name={open ? "chevronUp" : "chevronDown"} size={18} />
                </button>
                {open &&
                  types.map((t) => {
                    const s = switchOf(now, t);
                    const spec = lang ? exOf(t, lang) : null;
                    return (
                      <div key={t} className="at-practice-row">
                        <span className="grow">
                          {(spec && spec.label) || t}
                          {usesEnglish(t) && <span className="at-tag sm at-practice-eng">English</span>}
                        </span>
                        {s === "on" ? (
                          <span className="at-practice-state on" aria-label="On" title="On">
                            <Icon name="check" size={18} />
                          </span>
                        ) : s === "off" ? (
                          <span className="at-practice-state off" aria-label="Off" title="Off">
                            –
                          </span>
                        ) : (
                          <span className="at-practice-state where">If needed</span>
                        )}
                      </div>
                    );
                  })}
              </div>
            );
          })}
        </div>
      )}
      {/* Under Custom every group open, each exercise one sliding switch
          (0.735, the owner's 7a; it was an OFF / ON pair). */}
      {now.mode === "custom" && byLevel.map(([level, types]) => {
        const on = types.filter((t) => switchOf(now, t) !== "off").length;
        return (
          <div key={level} className="at-practice-level">
            <div className="at-practice-levelname">
              <span>{LEVEL_NAME[level] || `Level ${level}`}</span>
              <span>{`${on} of ${types.length}`}</span>
            </div>
            {types.map((t) => {
              const s = switchOf(now, t);
              const spec = lang ? exOf(t, lang) : null;
              return (
                <div key={t} className="at-practice-row">
                  <span className="grow">
                    {(spec && spec.label) || t}
                    {usesEnglish(t) && <span className="at-tag sm at-practice-eng">English</span>}
                  </span>
                  <Switch on={s !== "off"} label={(spec && spec.label) || t} disabled={busy} onChange={(v) => flip(t, v)} />
                </div>
              );
            })}
          </div>
        );
      })}
      {asking && (
        <ConfirmModal
          title={`${plural(asking.n, "card")} would have no questions`}
          body={<p>Students would not be asked {asking.n === 1 ? "it" : "them"} at all in this course until you change this back. Their progress is kept.</p>}
          confirmLabel="Change it anyway"
          onCancel={() => setAsking(null)}
          onConfirm={() => {
            onSave(asking.next);
            setAsking(null);
          }}
        />
      )}
    </div>
  );
}

/*
 * A course in Admin (0.785, the owner's 1a–5a): laid out as the same
 * course is in Teaching. Its name in the bar, the three dots holding
 * Rename, Change language and Delete, the summary line under the name,
 * then Modules, People and Exercises.
 *
 * Modules is to look at: changing what a course teaches stays the
 * teachers' (2a). People starts with both join codes (4a), and opening a
 * person gives their private sign-in link and a New sign-in key (5a).
 * Exercises is Teaching's own section, over the course's published cards,
 * fetched when the tab is first opened: Admin holds modules, not cards.
 */
function CourseSettings({
  course,
  users,
  modules,
  linkSlug = "",
  languages,
  account,
  busy,
  mayKey,
  newKey,
  onNewKey,
  onNewKeyDone,
  onAsk,
  loadCards,
  onSetPractice,
  onRename,
  onSetLanguage,
  onNewCode,
  onSetRole,
  onDelete,
  onClose,
}: {
  course: Course;
  users: User[];
  /** The space's modules, as Admin's overview holds them. */
  modules: Module[];
  /** The space's address, for its people's sign-in links (0.640). */
  linkSlug?: string;
  languages: Record<LangId, Lang>;
  account: User;
  busy?: boolean;
  /** Whether this account may make a new key for them (as on Admin's People tab). */
  mayKey: (u: User) => boolean;
  /** A key just made, shown once in its person's row. */
  newKey: { name: string; key: string; handle?: string; fresh?: boolean } | null;
  onNewKey: (made: { name: string; handle: string; key: string }) => void;
  onNewKeyDone: () => void;
  /** Ask before doing it, in Admin's one confirm dialog. */
  onAsk: (p: Pending) => void;
  /** The course's published cards, for what Exercises says about them. */
  loadCards: () => Promise<Card[]>;
  onSetPractice: (next: CoursePractice) => void;
  onRename: (title: string) => void;
  onSetLanguage: (id: LangId) => void;
  onNewCode: (which: "teacher" | "student") => void;
  onSetRole: (handle: string, name: string, role: "teacher" | "student", on: boolean) => void;
  /** Absent for a space admin: deleting a course is the App admin's (4b). */
  onDelete?: () => void;
  onClose: () => void;
}) {
  const c = course;
  const [tab, setTab] = useState("modules");
  const [adding, setAdding] = useState(false);
  /* The title being edited, or null when it is not. Started from the course
     rather than kept in step with it, so a rename in flight is not
     overwritten by the refresh that follows the last one. */
  const [renaming, setRenaming] = useState<string | null>(null);
  /* A course with no language yet opens with the picker showing: until it
     is set, its cards fall back to the first language on the list. */
  const [changingLang, setChangingLang] = useState(!c.language);
  const [cards, setCards] = useState<Card[] | null>(null);
  const [cardsFailed, setCardsFailed] = useState("");

  const fetchCards = useCallback(() => {
    setCardsFailed("");
    loadCards().then(setCards, (e) => setCardsFailed(API.explain(e)));
  }, [loadCards]);
  const wantCards = tab === "exercises" && cards === null && !cardsFailed;
  useEffect(() => {
    if (wantCards) fetchCards();
  }, [wantCards, fetchCards]);

  /*
   * One row per person, not one per membership. Teaching and studying are
   * separate memberships and someone may hold both — which used to put them
   * in this list twice, with two identical rows and two remove buttons that
   * each took away both.
   */
  const people = [...new Set([...c.teachers, ...c.students])];
  const nameOf: (h: string) => string = (h) => {
    const u = users.find((x) => x.handle === h);
    return u ? u.displayName : h;
  };
  const outsiders = users.filter((u) => !people.includes(u.handle));
  /* What opening a person shows (0.785, the owner's 5a): a key just made,
     their private sign-in link (0.640, 0.783), and New sign-in key. */
  const inside = (h: string) => {
    const u = users.find((x) => x.handle === h);
    if (!u) return undefined;
    const made = newKey && newKey.handle === h ? newKey : null;
    const link = u.linkKey && linkSlug ? <PersonLink name={u.displayName} slug={linkSlug} code={u.linkKey} /> : null;
    const key = mayKey(u) ? (
      <div className="at-row at-mt3">
        <Button size="sm" icon="key" disabled={busy} onClick={() => onAsk(newKeyAsk(u, onNewKey))}>
          New sign-in key
        </Button>
      </div>
    ) : null;
    if (!made && !link && !key) return undefined;
    return (
      <>
        {made ? <NewKeyNote made={made} onDone={onNewKeyDone} /> : null}
        {link}
        {key}
      </>
    );
  };
  const row = (u: { handle: string; displayName: string }, teaching: boolean, studying: boolean, onSetRole2: (role: "teacher" | "student", on: boolean) => void) => (
    <RosterRow
      key={u.handle}
      handle={u.handle}
      name={u.displayName}
      me={account.handle}
      teaching={teaching}
      studying={studying}
      busy={busy}
      inside={inside(u.handle)}
      open={!!newKey && newKey.handle === u.handle}
      onSetRole={onSetRole2}
    />
  );

  /* What it teaches, as Teaching lists it: units in path order, then decks. */
  const units = pathUnits(c, modules) as Module[];
  const decks = modules.filter((d) => !isPathUnit(d) && (c.decks || []).includes(d.id));
  const opened = new Set(c.opened || []);

  const renameOk = renaming !== null && !!renaming.trim() && renaming.trim() !== c.title && !busy;
  const saveRename = () => {
    if (!renameOk || renaming === null) return;
    onRename(renaming.trim());
    setRenaming(null);
  };

  return (
    <Screen
      /* Its name is the bar's title, as in Teaching (0.756). */
      title={c.title}
      scrollKey={c.id}
      className="cardform named"
      onBack={onClose}
      action={
        <MoreMenu
          bare
          label="More for this course"
          title={c.title}
          items={[
            { label: "Rename this course", icon: "edit", onClick: () => { setChangingLang(false); setRenaming(c.title); } },
            {
              label: "Change language",
              note: "Converts nothing: cards already written are treated as the new language.",
              icon: "language",
              onClick: () => { setRenaming(null); setChangingLang(true); },
            },
            onDelete ? { label: "Delete course", note: "For good. You will be asked to confirm.", icon: "delete", danger: true, onClick: onDelete } : null,
          ]}
        />
      }
    >
      {/* Under the name: its language, how many students and how many
          modules, above the tabs, in Teaching's dotted panel (0.795). */}
      <div className="at-formblock at-namedhead" data-el="course-head">
        {renaming === null && !changingLang ? (
          <div className="at-facts" data-el="facts">
            <div className="at-formrole">
              <span className="at-formline at-factlead">{c.language ? languageName(languages, c.language) : "No language set"}</span>
              <span className="at-formline">{`${plural(c.students.length, "student")} · ${plural((c.decks || []).length, "module")}`}</span>
            </div>
          </div>
        ) : null}
        {renaming !== null ? (
          <>
            <Field label="Course name">
              <input
                className="at-input"
                value={renaming}
                maxLength={80}
                autoFocus
                aria-label="Course name"
                onChange={(e) => setRenaming(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") { e.preventDefault(); saveRename(); }
                  else if (e.key === "Escape") { e.preventDefault(); setRenaming(null); }
                }}
              />
            </Field>
            <div className="at-row at-mt3 at-mb3">
              <Button variant="primary" size="sm" disabled={!renameOk} onClick={saveRename}>Save</Button>
              <Button size="sm" variant="ghost" onClick={() => setRenaming(null)}>Cancel</Button>
            </div>
          </>
        ) : null}
        {changingLang ? (
          <>
            <Field
              label={<>Language taught {!c.language && <span className="req">not set</span>}</>}
              lede={c.language
                ? "Changing this converts nothing. Cards already written stay as they are and will be treated as the new language, which is usually wrong."
                : "Until this is set, modules and cards made for this course fall back to the first language on the list, which is rarely the right one."}
            >
              {/* The full-width picker, not the compact one, which never
                  wraps and with three names is wider than a phone. */}
              <Segmented
                size={null}
                label="Language this course teaches"
                disabled={busy}
                options={Object.values(languages).map((Lx) => ({ value: Lx.id, label: Lx.name }))}
                value={c.language}
                onChange={(id) => {
                  if (id !== c.language) onSetLanguage(id);
                  setChangingLang(false);
                }}
              />
            </Field>
            {c.language ? (
              <div className="at-row at-mt3 at-mb3">
                <Button size="sm" variant="ghost" onClick={() => setChangingLang(false)}>Cancel</Button>
              </div>
            ) : null}
          </>
        ) : null}
      </div>

      <Tabs
        label="Modules, people or exercises"
        tabs={[["modules", "Modules", "layers"], ["people", "People", "group"], ["exercises", "Exercises", "tune"]]}
        value={tab}
        onChange={setTab}
      />
      <TabPanels value={tab} render={(tab) => (<>
        {tab === "modules" && (
          /* To look at (the owner's 2a): the rows Teaching shows, with
             nothing to tap. */
          <div className="at-formblock">
            <Help className="at-tabline">{MODULES_LINE}</Help>
            <div className="at-coursemods" data-el="course-modules">
              <p className="at-eyebrow at-modgroup">Units, studied in order</p>
              {units.length ? (
                <div className="at-decklist2" data-el="course-units">
                  {units.map((u, i) => {
                    const live = isLiveIn(c, u.id);
                    return (
                      <div key={u.id} className="at-unitrow">
                        <Tile
                          title={`${i + 1} · ${u.title}`}
                          meta={`${live ? "Open to students" : "Not open yet"}${live && opened.has(u.id) ? " · Opened early" : ""} · ${plural(heldIn(u), "card")}`}
                        />
                      </div>
                    );
                  })}
                </div>
              ) : <p className="at-hint at-modhint">No units yet.</p>}
              <p className="at-eyebrow at-modgroup">Decks, studied in any order</p>
              {decks.length ? (
                <div className="at-decklist2" data-el="course-decks">
                  {decks.map((d) => (
                    <div key={d.id} className="at-unitrow">
                      <Tile title={d.title} meta={`${d.set ? "Personal set · " : ""}${plural(heldIn(d), "card")}`} />
                    </div>
                  ))}
                </div>
              ) : <p className="at-hint at-modhint">No decks yet.</p>}
              <Help>Teachers add, order and open them in Teaching.</Help>
            </div>
          </div>
        )}
        {tab === "people" && (
          <div>
            {/* Both codes first (the owner's 4a): Teaching's People tab
                starts with the student code; the teacher code is the
                administrator's to hand out. */}
            <div className="at-formblock"><BeforeInviting>
              <CodeBox
                label="Student code"
                code={c.code}
                busy={busy}
                onNew={() => onNewCode("student")}
                hint="Hand this round a class. It lets someone study the material."
              />
              <CodeBox
                label="Teacher code"
                code={c.teacherCode}
                busy={busy}
                onNew={() => onNewCode("teacher")}
                hint="Send this privately. It lets someone add and change the material."
              />
            </BeforeInviting></div>
            <div className="at-formblock">
              <div className="at-formhead">
                <span className="at-formnum">Who is in it</span>
                <span className="at-formrole">
                  Someone can do both. Switch a role off to drop it; switch off the
                  last one and they leave the course. Tap a name for their sign-in link.
                </span>
              </div>
              <div className="at-list">
                {people.map((h) => row(
                  { handle: h, displayName: nameOf(h) },
                  c.teachers.includes(h),
                  c.students.includes(h),
                  (role, on) => onSetRole(h, nameOf(h), role, on),
                ))}
                {!people.length && (
                  <Help>
                    Nobody in this course yet. Share a join code, or add someone below.
                  </Help>
                )}
              </div>
              {/* Adding someone is the same control again: a row per person
                  not in the course yet, and the role switched on is the one
                  they arrive with. */}
              {adding ? (
                <Field label="Add someone" className="at-mt3">
                  {outsiders.length ? (
                    <div className="at-list">
                      {outsiders.map((u) => row(u, false, false, (role) => onSetRole(u.handle, u.displayName, role, true)))}
                    </div>
                  ) : (
                    <Help>Everyone with an account is already in this course.</Help>
                  )}
                  <Button variant="ghost" size="sm" className="at-mt3" onClick={() => setAdding(false)}>
                    Done
                  </Button>
                </Field>
              ) : (
                <div className="at-row at-mt3">
                  <Button size="sm" onClick={() => setAdding(true)} icon="person">
                    Add someone
                  </Button>
                </div>
              )}
            </div>
          </div>
        )}
        {tab === "exercises" && (
          <div>
            {cardsFailed ? (
              <>
                <Notice kind="error">{cardsFailed}</Notice>
                <Button size="sm" onClick={fetchCards}>Try again</Button>
              </>
            ) : cards === null ? (
              <Help>Fetching the course&apos;s cards…</Help>
            ) : (
              <PracticeSection
                course={c}
                cards={cards}
                lang={languages[c.language as LangId] || null}
                busy={busy}
                onSave={onSetPractice}
              />
            )}
          </div>
        )}
      </>)} />
    </Screen>
  );
}

/* ------------------------------------------------------------------
   Administrator
   ------------------------------------------------------------------ */

/*
 * Which question a flag was about, in the words the app itself uses for it.
 *
 * An exercise's label is written per language — "Arabic script → English",
 * "Listen → tone" — so naming one needs the pack it was asked in. A flag
 * sent from a language this build no longer carries falls back to the bare
 * type, which is less to read but still says which of eight it was.
 */
function exerciseLabel(languages: Record<LangId, Lang>, langId?: LangId, type?: string) {
  if (!type) return "";
  const lang = languages[langId || ""];
  const spec = lang ? exOf(type, lang) : null;
  return spec && spec.label ? spec.label : type;
}

/*
 * What became of the card a report is about, said on the report itself.
 *
 * A report is only worth acting on while the thing it describes is still
 * there to act on, and each of these says it is not — or not quite. The
 * server works out which by comparing the card's revision now against the
 * one it stood at when the flag was sent.
 *
 * "here" is the ordinary case and has no entry: a card that is exactly as
 * it was needs nothing said about it, and a chip on every tile would be a
 * chip nobody reads. It is also what a report says when the comparison
 * cannot be made — nothing, rather than a guess.
 */
const CARD_STATES: Record<string, { label: string, tone: string, what: string, openable: boolean }> = {
  edited: {
    label: "Card edited since",
    tone: "stale",
    what: "The card has been saved at least once since this was reported. It may already be fixed.",
    openable: true,
  },
  gone: {
    label: "Card deleted",
    tone: "flagged",
    what: "The card has been deleted since this was reported. There is nothing left to open.",
    openable: false,
  },
  /* Not the same as deleted, and worth telling apart: the card was already
     not on the site when the report arrived, so nothing was lost between
     then and now. A deck withdrawn before the student's device caught up
     is the way it happens. */
  absent: {
    label: "No card on the site",
    tone: "flagged",
    what: "The site did not hold this card even when the report was sent. There is nothing to open.",
    openable: false,
  },
  /* A number, a time or a thing counted: the app makes the question from
     the number system, and no card is ever stored for it. Nothing is
     missing, so it is not told as though something were. */
  made: {
    label: "Made by the app",
    tone: "stale",
    what: "The app makes this question itself from the number system, so there is no card to open. The report says what was asked and what was expected.",
    openable: false,
  },
};

/*
 * The gist of what somebody typed, for the head of their report.
 *
 * A screen of reports headed "Something else" three times over says only
 * that three people had something else to say. The words are what tells
 * them apart, so the first of them go in the title — a line's worth, cut
 * at a word, with the whole of it still set out below.
 */
function gistOf(text?: string) {
  /* Sixty is about two lines of a tile's title on a phone. Longer and the
     head of the report starts to be the report, which is the job of the
     block underneath. */
  const line = String(text || "").trim().split("\n")[0].trim();
  if (line.length <= 60) return line;
  const cut = line.slice(0, 60);
  const space = cut.lastIndexOf(" ");
  return `${(space > 30 ? cut.slice(0, space) : cut).trimEnd()}…`;
}

/* And how to set it: the same direction and script the app writes that
   language in everywhere else. Both are undefined for a language this
   build does not carry, which leaves the browser's own defaults — the
   right answer when there is nothing better to say. */
const dirOf: (languages: Record<LangId, Lang>, langId?: LangId) => string | undefined = (languages, langId) =>
  (languages[langId || ""] && languages[langId || ""].direction) || undefined;
function scriptStyle(languages: Record<LangId, Lang>, langId?: LangId) {
  const lang = languages[langId || ""];
  if (!lang) return undefined;
  return { ...(lang.fontStack ? { fontFamily: lang.fontStack } : null), ...scriptVars(lang) };
}

/*
 * Whether the copy off the server is being made (0.774; audit 0.759 #42,
 * the owner's 2a and 15a): the first thing on the Backup section, because
 * it is the copy that survives the server being lost. Says when the last
 * one was made, and a failure since then in the warning colour.
 */
/** How many joined, opened a space and practised, day by day (0.934; 15a). */
function DailyCounts() {
  const [counts, setCounts] = useState<Awaited<ReturnType<typeof API.dailyCounts>>["counts"] | null>(null);
  useEffect(() => {
    let live = true;
    API.dailyCounts().then((r) => live && setCounts(r.counts || {}), () => {});
    return () => { live = false; };
  }, []);
  if (!counts) return null;
  const days = Array.from({ length: 14 }, (_, i) => new Date(Date.now() - i * 86400000).toISOString().slice(0, 10));
  const total = (what: "accounts" | "spaces" | "practised", n: number) => days.slice(0, n).reduce((t, d) => t + ((counts[d] || {})[what] || 0), 0);
  return (
    <Section head title="How many people" lede="Numbers only: nobody's name is counted.">
      <p>Today: {plural(total("accounts", 1), "new account")}, {plural(total("spaces", 1), "new space")}, {total("practised", 1)} practised.</p>
      <p>Last 14 days: {plural(total("accounts", 14), "new account")}, {plural(total("spaces", 14), "new space")}, {Math.round(total("practised", 14) / 14)} practising on an average day.</p>
    </Section>
  );
}

/** A figure with its name beside it. */
const Figure = ({ label, children }: { label: string; children?: React.ReactNode }) => (
  <div className="at-whenrow"><span className="at-whenlabel">{label}</span><span className="at-whenvalue">{children}</span></div>
);
const USE_SORTS = ([
  ["days", "Days here"], ["students", "Students"], ["cards", "Cards"], ["modules", "Modules"], ["courses", "Courses"], ["bytes", "Space used"],
] as const).map(([value, label]) => ({ value: value as string, label, down: "Most first", up: "Fewest first", saysDown: `${label}, most first`, saysUp: `${label}, fewest first` }));

/**
 * How teachers use the app (0.949): the averages, then each teacher by
 * name, students as figures only, and how each month ended.
 */
function TeacherUsage({ languages, onPerson }: { languages: Record<LangId, Lang>; onPerson: (name: string) => void }) {
  const [data, setData] = useState<Awaited<ReturnType<typeof API.usage>> | null>(null);
  const [failed, setFailed] = useState(false);
  const [sort, setSort] = useState({ value: "days", down: true });
  useEffect(() => {
    let live = true;
    API.usage().then((r) => live && setData(r), () => live && setFailed(true));
    return () => { live = false; };
  }, []);
  if (failed) return <Section head title="How teachers use it"><Help>Could not get the figures. Open this page again to retry.</Help></Section>;
  if (!data) return <Section head title="How teachers use it"><Help>Counting…</Help></Section>;
  const { usage: { span, teachers, students, languages: taught }, months } = data;
  const name = (l: string) => (languages[l] ? languages[l].name : l);
  const spoken = (n: Record<string, number>) =>
    Object.entries(n).sort((a, b) => b[1] - a[1]).map(([l, k]) => `${name(l)} ${k}`).join(" · ") || "None yet";
  const each = (k: "courses" | "modules" | "cards" | "students" | "days" | "bytes") =>
    teachers.length ? teachers.reduce((t, x) => t + x[k], 0) / teachers.length : 0;
  const round = (n: number) => (n < 10 ? Math.round(n * 10) / 10 : Math.round(n)).toLocaleString();
  const lastDays = span < 30 ? `Days here, of ${span} counted so far` : "Days here, of the last 30";
  const sorted = teachers.slice().sort((a, b) => {
    const k = sort.value as "days";
    return (sort.down ? b[k] - a[k] : a[k] - b[k]) || a.name.localeCompare(b.name);
  });
  return (
    <>
      <Section head title="How teachers use it" lede="Averages for each teacher. Anybody who teaches a course, runs a space or has made a module counts as one.">
        <Figure label="Teachers">{teachers.length}</Figure>
        <Figure label="Languages">{spoken(taught)}</Figure>
        <Figure label="Courses each">{round(each("courses"))}</Figure>
        <Figure label="Modules each">{round(each("modules"))}</Figure>
        <Figure label="Cards each">{round(each("cards"))}</Figure>
        <Figure label="Students each">{round(each("students"))}</Figure>
        <Figure label={lastDays}>{round(each("days"))}</Figure>
        <Figure label="Space each">{sizeWords(each("bytes"))}</Figure>
      </Section>
      <Section head title="Students" lede="Everybody who doesn't teach. Nobody is named, and only the totals are kept.">
        <Figure label="Students">{students.n}</Figure>
        <Figure label="Languages">{spoken(students.languages)}</Figure>
        <Figure label={lastDays}>{round(students.days)}</Figure>
      </Section>
      <Section head title="Month by month" lede="How things stood at the end of each month, and today for this one.">
        {Object.keys(months).length ? (
          <div className="at-tablewrap"><table className="at-cardtable">
            <thead><tr>{["Month", "Teachers", "Students", "Cards"].map((h) => <th key={h} scope="col">{h}</th>)}</tr></thead>
            <tbody>
              {Object.keys(months).sort().reverse().map((m) => (
                <tr key={m}>
                  <td>{new Date(`${m}-15T12:00:00`).toLocaleDateString(undefined, { month: "long", year: "numeric" })}</td>
                  <td>{months[m].teachers.toLocaleString()}</td><td>{months[m].students.toLocaleString()}</td><td>{months[m].cards.toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table></div>
        ) : <Help>The first figures are kept within a day.</Help>}
      </Section>
      <Section head title="One by one">
        <ItemList
          noun="teacher"
          items={sorted}
          itemKey={(t) => t.handle}
          match={(t, nq) => `${t.name} ${t.handle} ${t.languages.map(name).join(" ")}`.toLowerCase().includes(nq)}
          empty="No teacher matches."
          sort={{ value: sort.value, down: sort.down, options: USE_SORTS, onApply: (value, down) => setSort({ value, down }) }}
          renderItem={(t) => (
            <Tile
              title={t.name}
              meta={t.languages.map(name).join(", ") || "No language yet"}
              onOpen={() => onPerson(t.handle)}
              footer={(
                <div className="at-deckmeta">
                  <div>{plural(t.courses, "course")} · {plural(t.modules, "module")} · {plural(t.cards, "card")}</div>
                  <div>{plural(t.students, "student")} · here {t.days} of {plural(span, "day")} · {t.bytes ? sizeWords(t.bytes) : "no space used"}</div>
                </div>
              )}
            />
          )}
        />
      </Section>
    </>
  );
}

/**
 * People on a course of a space they have no place in, each with a way to
 * take them off. Nobody, nearly always, and it says so.
 */
function OutOfPlace({ onConfirm, turn }: { onConfirm: (p: Pending) => void; turn: unknown }) {
  const [rows, setRows] = useState<API.Stray[] | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let live = true;
    API.strays().then((r) => { if (live) { setRows(r.strays); setFailed(false); } }, () => live && setFailed(true));
    return () => { live = false; };
  }, [turn]);
  return (
    <Section head title="On another space's course" lede="People on a course of a space they aren't in, and teachers there whose account was made by another space.">
      {failed ? <Help>Could not check. Open this page again to retry.</Help>
        : !rows ? <Help>Checking…</Help>
        : !rows.length ? <Help>Nobody.</Help>
        : rows.map((r) => (
          <Tile
            key={`${r.courseId} ${r.handle}`}
            title={r.name}
            meta={`${r.teaches ? "Teacher" : "Student"} on ${r.course}, ${r.space}`}
            footer={(
              <div className="at-row">
                <span className="at-deckmeta">
                  {r.why === "not-in" ? `Not in ${r.space}. Their space is ${r.home}.` : `Account made in ${r.home}${r.by ? ` by ${r.by}` : ""}.`}
                </span>
                <Button size="sm" onClick={() => onConfirm({
                  title: `Take ${r.name} off ${r.course}?`,
                  confirmLabel: "Take them off",
                  body: <p>They stop seeing the course. Their account, and everything they made, stays.</p>,
                  action: () => API.strayOff(r.courseId, r.handle),
                })}>Take off the course</Button>
              </div>
            )}
          />
        ))}
    </Section>
  );
}

function NightlyLine() {
  const [n, setN] = useState<Awaited<ReturnType<typeof API.nightlyStatus>>["nightly"] | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let live = true;
    API.nightlyStatus().then((r) => live && setN(r.nightly), () => live && setFailed(true));
    return () => { live = false; };
  }, []);
  if (failed) return <Help>Could not ask whether the nightly copy is working.</Help>;
  if (!n) return null;
  if (!n.setUp) {
    return (
      <Notice kind="warn">
        The nightly copy off the server is not set up yet, so the only copies are the files backed up
        here. Missing: {n.missing.join(", ")}.
      </Notice>
    );
  }
  const when = (t: number) => new Date(t).toLocaleString();
  const mb = (b?: number) => `${((b || 0) / 1048576).toFixed(1)} MB`;
  const lastFailed = n.last && !n.last.ok && (!n.lastOk || n.last.at > n.lastOk.at) ? n.last : null;
  return (
    <>
      {n.lastOk ? (
        <Help>
          Nightly copy off the server: last made {when(n.lastOk.at)}, {mb(n.lastOk.size)}.{" "}
          {n.keep} nights are kept.
          {n.lastOk.unread && n.lastOk.unread.length ? ` ${n.lastOk.unread.length} file(s) could not be read for it.` : ""}
        </Help>
      ) : (
        <Help>Nightly copy off the server: set up, and the first one has not been made yet.</Help>
      )}
      {lastFailed ? <Notice kind="warn">The last nightly copy, {when(lastFailed.at)}, failed: {lastFailed.error}</Notice> : null}
    </>
  );
}

export function AdminSpace({ account, spaceName, languages, onClose, onDeleted = () => {}, onSpaceChanged = () => {}, superMode = false }: {
  account: User;
  /** The space's name, logo or address was changed here (0.957). */
  onSpaceChanged?: (org: API.OrgCard) => void;
  /** The space was deleted by whoever ran it (0.932): their account may have gone with it. */
  onDeleted?: () => void | Promise<void>;
  /** The space this is open in: where a restore puts material from before spaces. */
  spaceName?: string | null;
  /** Super admin (0.547): the App admin's own tools, whichever space they are in. */
  superMode?: boolean;
  languages: Record<LangId, Lang>;
  onClose: () => void;
}) {
  const [tab, setTab] = useState(superMode ? "orgs" : "courses");
  /* Somebody tapped among the teachers, to be found in People (0.949). */
  const [findPerson, setFindPerson] = useState("");
  const [data, setData] = useState<import("./types.ts").AdminOverview | null>(recallSpace("admin", account.handle));
  /* See useRun: what is done here refreshes the overview after it. */
  const { run, busy, setBusy, error, setError } = useRun({ refresh: () => refresh() });
  const [title, setTitle] = useState("");
  const [lang, setLang] = useState(Object.keys(languages)[0]);
  const [newKey, setNewKey] = useState<Record<string, any> | null>(null);
  const [makingCourse, setMakingCourse] = useState(false);
  const [makingUser, setMakingUser] = useState<{ name: string, courseId: string, roles: string[] } | null>(null); // the form, while open
  const [openCourse2, setOpenCourse2] = useState<string | null>(null); // a course being settled
  const [selPeople, setSelPeople] = useState(() => new Set<string>());
  const [backup, setBackup] = useState<Progress | null>(null); // { state, done, total, note }
  /* Which of the two backup screens is open; the file a restore works
     from is held by the flow itself (0.583). */
  const [backupMode, setBackupMode] = useState<"download" | "restore" | null>(null);
  const [clearing, setClearing] = useState(false);
  /* Off until asked for: the gallery renders a specimen of every component,
     which is a lot of markup to carry on a tab that is mostly about backups. */
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [elementsOpen, setElementsOpen] = useState(false);
  const [stylesOpen, setStylesOpen] = useState(false);
  const [selModules, setSelModules] = useState(() => new Set<string>());
  const [selFlags, setSelFlags] = useState(() => new Set<string>());
  /* The flagged card being looked at: { flag, card, error }. The card
     arrives after the flag does, so the screen is up while it is fetched
     rather than after — a blank second on a tap is what a spinner is
     for. */
  const [openCard, setOpenCard] = useState<{ flag: Flag, card: Card | null, error: string } | null>(null);
  /* An export in progress, or one the clipboard refused.
     `text` is empty while the cards are still being fetched and holds the
     finished export afterwards; it is only shown when the copy itself
     failed, which is the one case where there is nothing else to do with
     it. A browser will refuse the clipboard outright when the page is not
     on https, and a feature whose whole point is a paste cannot answer
     that with "sorry". */
  const [exporting, setExporting] = useState<{ done: number, total: number, text: string } | null>(null);
  const [moduleAction, setModuleAction] = useState<"add" | "remove" | null>(null); // "add" | "remove"
  /* Whose decks to show: a handle, or "" for everyone's. Search already
     matches the maker's name, but only if you know whose name to type —
     which is the thing an administrator looking at decks made by six
     different people does not know yet. */
  const [moduleOwner, setModuleOwner] = useState("");
  /* One slot for whatever is waiting to be confirmed, so only one of these
     can ever be on screen at a time. */
  const { setConfirm, modal: confirmModal } = useConfirm(run, {
    busy,
    after: (p) => {
      if (p.closeAfter) setOpenCourse2(null);
    },
  });
  /* The space's admins, from the overview (0.544). */
  const leads = new Set((data && data.invite && data.invite.admins) || []);

  /* Answers whether it worked, which is what the background poll reads to
     know whether to back off — see useLiveRefresh. */
  /* A reload that could not reach the server: the snackbar's Retry
     reloads (0.636). Only one asked for — a background poll that fails
     says nothing, and one that works lets go of the failure. */
  const reach = useReach();
  const refreshRef = useRef<(background?: boolean) => Promise<boolean>>(async () => false);
  const refresh = useCallback(async (background: boolean = false) => {
    /* A background poll must not flash "Working" or grey the buttons out
       from under someone mid-click; only a deliberate refresh does that. */
    if (!background) setBusy(true);
    try {
      setData(await pullAdmin(account.handle));
      setError("");
      reach.ok();
      return true;
    } catch (e) {
      if (!background) {
        setError(reach.caught(e, () => refreshRef.current()) ? LOAD_UNREACHED : API.explain(e));
      }
      return false;
    } finally {
      if (!background) setBusy(false);
    }
  }, [account.handle, setBusy, setError, reach]);
  refreshRef.current = refresh;

  /* Whether this mount had something to show before it asked. Read once,
     at the first render: what matters is how the space arrived, not what
     it holds by the time the answer comes back. */
  const arrivedWithSomething = useRef(data !== null);
  useEffect(() => {
    /* Quietly when there is already a screen to look at — the check is
       then the same background one the poll makes, and says nothing. */
    refresh(arrivedWithSomething.current);
  }, [refresh]);

  /* Off the state rather than out of the fetch, so anything that changes
     what is on screen is remembered, not just what arrived from a
     refresh. */
  useEffect(() => {
    if (data) rememberSpace("admin", account.handle, data);
  }, [data, account.handle]);

  /* Sync now fetches this space whether or not it is the one on screen.
     When it is, what it fetched arrives here — the screen updates under
     the corner menu that asked for it, without a second request. */
  useFreshSpace("admin", account.handle, (shown) => {
    setData(shown);
    setError("");
  });

  const backgroundRefresh = useCallback(() => refresh(true), [refresh]);
  useLiveRefresh(backgroundRefresh);

  const snack = useSnackbar();
  const copyReports = useCopyReports();
  /* The card a report is about, when it could not be fetched (0.636). */
  const cardReach = useReach();

  /* `done` is what to say once it worked. A string, or a function of
     whatever the call returned when the message wants to name the thing —
     "Beginner Arabic created" rather than "Saved". Said after the refresh,
     so the lists are already showing what it is confirming. */

  /* The card a report is about, fetched when the report is opened rather
     than carried by the overview: Admin holds decks, not cards, and a site
     with five hundred reports would otherwise be sending five hundred
     cards to a screen showing one. */
  function openFlaggedCard(flag: Flag) {
    setOpenCard({ flag, card: null, error: "" });
    return loadFlaggedCard(flag);
  }
  /* Retry fetches again without opening anything: a screen closed since
     stays closed, and the answer is dropped below. */
  async function loadFlaggedCard(flag: Flag) {
    try {
      const got = await API.adminCard(flag.cardId);
      cardReach.ok();
      /* Only if it is still the one being waited for: two taps in a row
         must not leave the second screen showing the first card. */
      setOpenCard((cur) => (cur && cur.flag.id === flag.id ? { ...cur, card: got.card } : cur));
    } catch (e) {
      const said = cardReach.caught(e, () => loadFlaggedCard(flag)) ? "Couldn't load this card." : API.explain(e);
      setOpenCard((cur) => (cur && cur.flag.id === flag.id ? { ...cur, error: said } : cur));
    }
  }

  const users = (data && data.users) || [];
  /* Whom this account may suspend or remove here (64a, 70a): never
     themselves or an App admin, and a space admin only if they are the App
     admin. */
  const mayAct = (u: { handle: string; admin?: boolean }) =>
    !!account && u.handle !== account.handle && !u.admin && (account.admin || !leads.has(u.handle));
  const courses = (data && data.courses) || [];
  const modules = (data && data.decks) || [];
  /* Newest first, as the server sends them. */
  const flags = (data && data.flags) || [];

  /*
   * Take some reports out of the app as text.
   *
   * The reports themselves are already here — they came with the overview.
   * The cards are not: admin holds decks rather than cards, and fetches one
   * only when somebody opens it. So the cards the chosen reports are about
   * are fetched now, one request each, a few at a time; a card that cannot
   * be fetched is reported as not being there, which for these purposes is
   * what it is.
   *
   * Only the distinct ones. Several reports about one bad card is the
   * ordinary case — it is most of the reason reports are read together at
   * all — and fetching it once per report would turn the common case into
   * the slow one.
   */
  async function copyFlags(chosen: Flag[]) {
    if (!chosen.length) return;
    /* One at a time. Two exports at once would each count the other's
       cards on the progress line and race each other to the clipboard,
       where only the loser's text survives. The toolbar button says so by
       going dim; the tile buttons and the bulk action cannot, so it is
       said here for all three. */
    if (exporting) return;
    const ids = [...new Set(chosen.map((f) => f.cardId).filter(Boolean))];
    setExporting({ done: 0, total: ids.length, text: "" });
    /* Asked of the clipboard now, in the tap, with the text and the
       screenshots to follow (0.838): a phone allows the clipboard only in
       the moment of a tap, and the cards take a while to fetch. */
    const cardsP = fetchCards(ids);
    const { copied, text } = await copyReports(
      "flag",
      chosen,
      async (numbers) =>
        flagsToText(chosen, {
          at: Date.now(),
          release: APP_BUILD,
          cards: await cardsP,
          shots: numbers,
          names: {
            kind: flagTitle,
            exercise: (language, type) => exerciseLabel(languages, language, type),
            course: (id) => (courses.find((c: Course) => c.id === id) || {}).title || "",
            deck: (id) => (modules.find((d: Module) => d.id === id) || {}).title || "",
            when: dateTime,
          },
        }),
      `${plural(chosen.length, "report")} copied`,
      { quietFailure: true },
    );
    if (copied !== "none") {
      setExporting(null);
    } else {
      /* Blocked, which is what a browser does on a page that is not on
         https. The text is put on screen to be selected by hand instead —
         slower, and still the whole export. */
      setExporting({ done: ids.length, total: ids.length, text });
    }
  }

  async function fetchCards(ids: string[]): Promise<Record<string, Card | null>> {
    const cards: Record<string, Card | null> = {};
    let cursor = 0;
    const worker = async () => {
      for (;;) {
        const i = cursor++;
        if (i >= ids.length) return;
        const id = ids[i];
        try {
          cards[id] = (await API.adminCard(id)).card || null;
        } catch {
          /* Deleted, or a card this site does not hold. The report says so
             on its own line either way, and one that could not be fetched
             is not a reason to abandon the other forty. */
          cards[id] = null;
        }
        setExporting((cur) => (cur ? { ...cur, done: cur.done + 1 } : cur));
      }
    };
    await Promise.all(Array.from({ length: Math.min(6, ids.length || 1) }, worker));
    return cards;
  }

  /* Everyone who has actually made a deck, with how many — read off the
     decks rather than off the people, so the menu never offers a name that
     would narrow the list to nothing. */
  const moduleMakers: { value: string, label: string, count: number }[] = [];
  for (const d of modules) {
    const found = moduleMakers.find((m) => m.value === d.owner);
    if (found) found.count += 1;
    else moduleMakers.push({ value: d.owner, label: d.ownerName || d.owner, count: 1 });
  }
  moduleMakers.sort((a, b) => a.label.localeCompare(b.label));
  const moduleOwnerOptions = [
    { value: "", label: "Anyone", note: plural(modules.length, "module") },
    ...moduleMakers.map((m) => ({ value: m.value, label: m.label, note: plural(m.count, "module") })),
  ];
  /* Filtered before the list sees them, so the count line, "select all" and
     every bulk action work on what is on screen rather than on what a
     narrowed list is hiding. */
  const shownModules = moduleOwner ? modules.filter((d) => d.owner === moduleOwner) : modules;

  /* The open course's published cards, for its Exercises tab (0.785):
     each of its modules' cards, as its students are sent them, once each. */
  const courseCards = useCallback(async () => {
    const c = ((data && data.courses) || []).find((x) => x.id === openCourse2);
    const lists = await Promise.all((c ? c.decks || [] : []).map((id) => API.moduleCards(id).then((r: any) => (r && r.cards) || [])));
    const seen = new Map<string, Card>();
    for (const k of lists.flat() as Card[]) if (k && k.id && !seen.has(k.id)) seen.set(k.id, k);
    return [...seen.values()];
  }, [openCourse2, data]);

  /* One course, on its own screen, laid out as Teaching lays it out (0.785). */
  if (openCourse2) {
    const c = courses.find((x) => x.id === openCourse2);
    if (!c) {
      setOpenCourse2(null);
      return null;
    }
    return (
      <>
        {confirmModal}
        <CourseSettings
          course={c}
          users={users}
          modules={modules}
          linkSlug={(data && data.linkSlug) || ""}
          languages={languages}
          account={account}
          busy={busy}
          /* As on the People tab: never an App admin or a space admin,
             unless you are the App admin. */
          mayKey={(u) => !!(account.admin || !(u.admin || leads.has(u.handle)))}
          newKey={newKey as { name: string; key: string; handle?: string; fresh?: boolean } | null}
          onNewKey={setNewKey}
          onNewKeyDone={() => setNewKey(null)}
          onAsk={setConfirm}
          loadCards={courseCards}
          onSetPractice={(next) =>
            run(() => API.setCoursePractice(c.id, next),
              `${c.title} now asks ${next.mode === "custom" ? "the exercises you chose" : next.mode === "none" ? "no English" : next.mode === "little" ? "little English" : "everything, with translation"}`)
          }
          onClose={() => setOpenCourse2(null)}
          onRename={(title) => run(() => API.renameCourse(c.id, title), () => `Renamed to ${title}`)}
          onSetLanguage={(id) =>
            run(() => API.setCourseLanguage(c.id, id), () => `Now teaching ${languageName(languages, id)}`)
          }
          onNewCode={(which) =>
            run(() => API.newCourseCode(c.id, which), `New ${which} code — the old one no longer works`)
          }
          /*
           * Every change to who is in the course, and what they are here to
           * do, comes through here. Switching a role on, or off while the
           * other still stands, is an ordinary edit and one tap undoes it.
           * Switching off the last one is the only way out of the course, so
           * that is the only thing that asks.
           */
          onSetRole={(h, name, role, on) => {
            const holdsOther = role === "teacher" ? c.students.includes(h) : c.teachers.includes(h);
            if (on) {
              const add = role === "teacher" ? API.assignTeacher : API.assignStudent;
              const doing = role === "teacher" ? "teaching" : "studying";
              return run(() => add(c.id, h), `${name} is now ${doing} ${c.title}`);
            }
            if (holdsOther) {
              const dropped = role === "teacher" ? "no longer teaching" : "no longer studying";
              return run(() => API.removeMember(c.id, h, role), `${name} is ${dropped} ${c.title}`);
            }
            return setConfirm({
              title: `Remove ${name} from ${c.title}?`,
              confirmLabel: "Remove them",
              body: (
                <p>
                  That was their only role here, so this takes them out of the course. They lose
                  access to every module in it. Their account, their own cards and their progress
                  are untouched, and they can rejoin with the code.
                </p>
              ),
              action: () => API.removeMember(c.id, h, role),
            });
          }}
          onDelete={!account.admin ? undefined : () =>
            setConfirm({
              title: `Delete ${c.title}?`,
              confirmLabel: "Delete the course",
              confirmWord: c.title,
              closeAfter: true,
              body: (
                <>
                  <p>
                    The course, its join codes and its roster go.{" "}
                    <strong>
                      {c.teachers.length + c.students.length}{" "}
                      {c.teachers.length + c.students.length === 1 ? "person" : "people"}
                    </strong>{" "}
                    lose access to the {plural(c.decks.length, "deck")} in
                    it, and the cards disappear from their apps at the next check.
                  </p>
                  <p>
                    The modules themselves are kept and go back to the teachers who made them, so
                    no one's work is destroyed. There is no undoing the course itself.
                  </p>
                </>
              ),
              action: () => API.deleteCourse(c.id),
            })
          }
        />
      </>
    );
  }

  return (
    <SpaceFrame
      space={superMode ? "Super admin" : "Admin"}
      tabs={superMode
        ? [
            /* Super admin (0.547): what is the whole app's, not one space's. */
            ["orgs", "Spaces", "hash"],
            ["everyone", "People", "group"],
            ["allflags", "Reports", "flag"],
            ["app", "App", "tune"],
          ]
        : [
            /* Admin is the space you are in, for everyone who runs it. */
            ["courses", "Courses", "school"],
            ["people", "People", "group"],
            ["decks", "Modules", "folder"],
            /* Reports, the name Super admin's has too (0.685, the owner's 4a). */
            ["flags", "Reports", "flag"],
          ]}
      tab={tab}
      onTab={(t) => {
        setFindPerson("");
        setTab(t);
      }}
      error={error}
      busy={busy}
      dialog={confirmModal}
    >

          {superMode && tab === "orgs" && account.admin && <SpacesTab />}
          {superMode && tab === "everyone" && account.admin && <EveryonePeople me={account.handle} find={findPerson} />}
          {superMode && tab === "allflags" && account.admin && <EveryReport languages={languages} />}

          {tab === "courses" && (
            <>
              <Button variant="primary"
                style={{ marginBottom: 14 }}
                onClick={() => {
                  setTitle("");
                  setMakingCourse(true);
                }}
          icon="add"
        >
          New course
        </Button>

              {makingCourse && (
                <Screen
                  title="New course"
                  onBack={() => setMakingCourse(false)}
                  action={
                    <Button variant="primary" size="sm"
                      disabled={!title.trim() || busy}
                      onClick={() =>
                        run(async () => {
                          const made = title.trim();
                          await API.createCourse(made, lang);
                          setTitle("");
                          setMakingCourse(false);
                          return made;
                        }, (made) => `${made} created`)
                      }
          icon="check"
        >
          {busy ? "Saving…" : "Create"}
        </Button>
                  }
                >
                  <Field label={<>Title <span className="req">required</span></>}>
                    <input
                      className="at-input"
                      placeholder="Beginner Arabic"
                      value={title}
                      autoFocus
                      onChange={(e) => setTitle(e.target.value)}
                    />
                  </Field>
                  <LanguageRadio
                    languages={languages}
                    value={lang}
                    onChange={setLang}
                    label="Language taught"
                  />
                </Screen>
              )}

              <ItemList
                noun="course"
                items={courses}
                size="large"
                busy={busy}
                empty="No courses yet. Make the first one — a course is what carries modules to students."
                match={(c, q) => c.title.toLowerCase().includes(q)}
                renderItem={(c) => (
                  <Tile
                    title={c.title}
                    meta={`${languageName(languages, c.language)} · ${
                      c.teachers.length
                    } teaching · ${c.students.length} studying · ${plural(c.decks.length, "deck")}`}
                    onOpen={() => setOpenCourse2(c.id)}
                    actions={
                      <IconButton icon="edit" label="Course settings" onClick={(e: React.MouseEvent) => {
                          e.stopPropagation();
                          setOpenCourse2(c.id);
                        }} />
                    }
                    footer={
                      !c.language ? (
                        <div className="at-flags">
                          <span className="at-flag flagged">Language not set</span>
                        </div>
                      ) : null
                    }
                  />
                )}
              />
            </>
          )}

          {tab === "people" && (
            /* Three parts, headed the way Settings and Progress head theirs
               (0.552): the way in, who is here, and who was. */
            <div className="at-ruled">
              {data && data.invite ? (
                <Section head title="Invite people">
                <BeforeInviting><InviteLink invite={data.invite} busy={busy}
                  onReplace={() => setConfirm({
                    title: "Replace the invitation link?",
                    confirmLabel: "Replace the link",
                    body: <p>The old link will stop working. Anyone who already joined stays.</p>,
                    action: () => API.newInvite(),
                  })} /></BeforeInviting>
                </Section>
              ) : null}
              {data && data.invite ? (
                <SpaceFace key={`face ${data.invite.id}`} space={data.invite} busy={busy} error={error} run={run} ask={setConfirm} onChanged={onSpaceChanged} />
              ) : null}
              {/* Above the list, which can be long (0.954): below it, and
                  only for space admins, it wasn't found. */}
              {data && data.invite ? (
                <Section head title="Storage"><SpaceStorage key={data.invite.id} org={data.invite.id} /></Section>
              ) : null}
              <Section head title="This space's people">
              {makingUser && (
                <Screen
                  title="Add a person"
                  onBack={() => setMakingUser(null)}
                  action={
                    <Button variant="primary" size="sm"
                      disabled={!makingUser.name.trim() || busy}
                      onClick={() =>
                        run(
                          async () => {
                            const r = await API.createUser(
                              makingUser.name.trim(),
                              makingUser.courseId || "",
                              (makingUser.roles as ("teacher" | "student")[])
                            );
                            /* Their tile opens by itself, with the key (0.640). */
                            setNewKey({
                              name: r.user.displayName,
                              handle: r.user.handle,
                              key: r.key,
                              fresh: true,
                            });
                            setMakingUser(null);
                            return r;
                          },
                          (r) => `${r.user.displayName} added as ${r.user.handle}`
                        )
                      }
          icon="check"
        >
          {busy ? "Working…" : "Create"}
        </Button>
                  }
                >
<Field label={<>Their name <span className="req">required</span></>}>
                    <input
                      className="at-input"
                      placeholder="Sara Haddad"
                      value={makingUser.name}
                      autoFocus
                      onChange={(e) =>
                        setMakingUser((u: any) => ({ ...u, name: e.target.value }))
                      }
                    />
</Field>

                  <Field label={<>Put them in a course <span className="at-optional">optional</span></>}>
                    <CheckList
                      options={courses.map((c) => ({ id: c.id, title: c.title, note: languageName(languages, c.language) }))}
                      chosen={makingUser.courseId ? [makingUser.courseId] : []}
                      /* One course, or none: ticking another moves them. */
                      onToggle={(id, wasOn) => setMakingUser((u: any) => ({ ...u, courseId: wasOn ? "" : id }))}
                      empty="No courses yet. You can add them to one later."
                    />
                  </Field>

                  {makingUser.courseId && (
                    /* Both, if they are both — the same two switches the
                       course's own roster uses, rather than a choice between
                       them. Someone teaching a course usually wants its cards
                       in their own practice, which needs the student role too. */
                    <Field label="In that course they are">
                      <div className="at-roles at-rolesown">
                        {[
                          ["teacher", "teach", "Teacher"],
                          ["student", "study", "Student"],
                        ].map(([value, cls, label]) => {
                          const on = makingUser.roles.includes(value);
                          return (
                            <button
                              key={value}
                              type="button"
                              className={`at-role ${cls}${on ? " on" : ""}`}
                              aria-pressed={on}
                              onClick={() =>
                                setMakingUser((u: any) => ({
                                  ...u,
                                  roles: on
                                    ? u.roles.filter((r: string) => r !== value)
                                    : u.roles.concat([value]),
                                }))
                              }
                            >
                              {label}
                            </button>
                          );
                        })}
                      </div>
                      {!makingUser.roles.length && (
                        <Help>
                          With neither switched on they are made an account but put in no course.
                        </Help>
                      )}
                    </Field>
                  )}

                  <Help>
                    You'll get their sign-in key once, to pass on privately. They also have a
                    private sign-in link, kept in their tile on this list. They don't need to do
                    anything first — the key or the link signs them in on any device.
                  </Help>

                                </Screen>
              )}

              <ItemList
                noun="person"
                plural="people"
                /* Who left or was removed is under Former members, not here
                   (0.578); someone suspended stays, marked so. */
                items={users.filter((u) => !u.suspended || (u.suspended as any).why === "suspended")}
                size="large"
                busy={busy}
                empty="Nobody here yet. Add a person, then share their key with them."
                match={(u, q) =>
                  u.displayName.toLowerCase().includes(q) || u.handle.toLowerCase().includes(q)
                }
                onNew={() => setMakingUser({ name: "", courseId: "", roles: ["teacher"] })}
                selected={selPeople}
                onSelectedChange={setSelPeople}
                /* No deleting here, by anyone (0.578): an account is deleted
                   only from Super admin → People. Suspend and Remove act in
                   this space alone. */
                bulkActions={[
                  {
                    label: "Suspend",
                    icon: "block",
                    onClick: (handles) => {
                      const them = users.filter((u) => handles.includes(u.handle) && mayAct(u) && !u.suspended);
                      setConfirm({
                        title: `Suspend ${them.length} ${them.length === 1 ? "person" : "people"}?`,
                        confirmLabel: "Suspend",
                        body: (
                          <p>
                            In this space only: they come off its courses and can't use it until
                            you reactivate them. They stay on this list, marked suspended. Their
                            other spaces are untouched.
                          </p>
                        ),
                        action: async () => {
                          for (const u of them) await API.suspendUser(u.handle);
                          setSelPeople(new Set());
                        },
                      });
                    },
                  },
                  {
                    label: "Remove from this space",
                    icon: "remove",
                    danger: true,
                    onClick: (handles) => {
                      const them = users.filter((u) => handles.includes(u.handle) && mayAct(u));
                      setConfirm({
                        title: `Remove ${them.length} ${them.length === 1 ? "person" : "people"} from this space?`,
                        confirmLabel: "Remove",
                        body: (
                          <p>
                            They come off this space's courses and this list, and move to Former
                            members. Their accounts and their other spaces stay. They can come back
                            with an invitation link or a course code.
                          </p>
                        ),
                        action: async () => {
                          for (const u of them) await API.removeFromSpace(u.handle);
                          setSelPeople(new Set());
                        },
                      });
                    },
                  },
                ]}
                itemKey={(u) => u.handle}
                renderItem={(u) => (
                  /* Folded (0.640): the name opens it, as a form opens in the
                     card editor. Opened, what can be done to them, and for a
                     student or teacher their private sign-in link. */
                  <PersonFold
                    title={<PersonName name={u.displayName} handle={u.handle} me={account.handle} />}
                    meta={u.handle}
                    open={!!newKey && newKey.handle === u.handle}
                    flags={
                      <>
                    {/* Admin is a flag on the person, not a course they are
                        in, so it stays a badge and keeps the row to itself. */}
                    {(u.admin || leads.has(u.handle) || u.suspended || (u as any).suspendedApp) && (
                      <div className="at-flags">
                        {(u.admin || leads.has(u.handle)) && (
                          <span className="at-flag flagged">{u.admin ? "Admin" : "Space admin"}</span>
                        )}
                        {(u as any).suspendedApp ? (
                          <span className="at-flag flagged">Suspended by the super admin</span>
                        ) : u.suspended ? (
                          <span className="at-flag flagged">Suspended</span>
                        ) : null}
                      </div>
                    )}
                      </>
                    }
                  >
                    {newKey && newKey.handle === u.handle ? (
                      <NewKeyNote made={newKey as { name: string; key: string; handle?: string; fresh?: boolean }} onDone={() => setNewKey(null)} />
                    ) : null}
                    <PersonLink name={u.displayName} slug={(data && data.linkSlug) || ""} code={u.linkKey} />
                    <div className="at-row at-mt3">
                      {/* Suspending and removing (64a, 0.578): in this space
                          only; never yourself, an App admin, or — unless you
                          are the App admin — a space admin (70a). Someone
                          the super admin suspended everywhere is theirs. */}
                      <PersonActions
                        person={u}
                        mayKey={!!(account.admin || !(u.admin || leads.has(u.handle)))}
                        mayAct={mayAct(u)}
                        suspendable={!(u as any).suspendedApp}
                        suspendedHere={!!u.suspended}
                        removable
                        onConfirm={setConfirm}
                        onNewKey={setNewKey}
                      />
                    </div>
                    {/* "Hasn't signed in yet" was a pill up here. The lines
                        below say it, in the same place as the two questions
                        it sits beside, so the pill was the same fact
                        twice. */}
                    <div className="at-belongs">
                      <BelongRow
                        label="Teacher in"
                        tone="teach"
                        courses={u.teaching}
                        languages={languages}
                      />
                      <BelongRow
                        label="Student in"
                        tone="study"
                        courses={u.studying}
                        languages={languages}
                      />
                      {!u.teaching.length && !u.studying.length && (
                        <>
                          <span className="at-belonglabel">Courses</span>
                          <span className="at-belonglist">
                            <span className="at-belong none">In no course</span>
                          </span>
                        </>
                      )}
                    </div>
                    {/* Three moments, kept apart because they answer three
                        different questions. Somebody who opens the app every
                        morning and never practices looks exactly like a
                        diligent student under one "last active" line, and a
                        teacher whose course has gone quiet looks like a
                        teacher who is still writing cards. */}
                    <div className="at-when">
                      <WhenRow label="Last seen" at={u.lastSeen} never="Never signed in" />
                      <WhenRow label="Last practiced" at={u.lastLearned} never="Never practiced" />
                      <WhenRow
                        label="Last changed material"
                        at={u.lastTaught}
                        never="Never made a card or a module"
                      />
                    </div>
                  </PersonFold>
                )}
              />
              </Section>
              {data && data.former && data.former.length ? (
                <FormerMembers
                  former={data.former}
                  people={(data.users || []).filter((u) => !u.suspended)}
                  busy={busy}
                  ask={setConfirm}
                />
              ) : null}
              {data && data.invite && !account.admin ? <OwnSpace invite={data.invite} ask={setConfirm} onDeleted={onDeleted} /> : null}
            </div>
          )}

          {tab === "decks" && (
            <>
              {moduleAction && (
                <Screen
                  title={
                    moduleAction === "add"
                      ? "Add the selected modules to…"
                      : "Take the selected modules out of…"
                  }
                  onBack={() => setModuleAction(null)}
                >
                  <div className="at-cklist">
                    {courses.map((c) => (
                      <button
                        key={c.id}
                        className="at-ck"
                        disabled={busy}
                        onClick={() =>
                          run(
                            async () => {
                              const n = selModules.size;
                              for (const id of selModules) {
                                if (moduleAction === "add") await API.attachModule(id, c.id);
                                else await API.detachModule(id, c.id);
                              }
                              setModuleAction(null);
                              setSelModules(new Set());
                              return n;
                            },
                            (n) =>
                              `${plural(n, "module")} ${moduleAction === "add" ? "added to" : "removed from"} ${c.title}`
                          )
                        }
                      >
                        <span className="at-cktext">
                          <b>{c.title}</b>
                          <i>{languageName(languages, c.language)}</i>
                        </span>
                      </button>
                    ))}
                    {!courses.length && (
                      <Help>
                        There are no courses yet.
                      </Help>
                    )}
                  </div>
                  <div className="at-row at-mt5">
                    <Button variant="ghost" onClick={() => setModuleAction(null)}>
                      Cancel
                    </Button>
                  </div>
                </Screen>
              )}

              <ItemList
                noun="deck"
                items={shownModules}
                size="large"
                busy={busy}
                empty={
                  moduleOwner
                    ? "Nothing by them. Choose Anyone to see every module again."
                    : "No modules yet. Teachers make them in Teaching › Material, then add them to a course so students can see them."
                }
                match={(d, q) =>
                  d.title.toLowerCase().includes(q) ||
                  (d.ownerName || "").toLowerCase().includes(q)
                }
                narrow={
                  <FilterMenu
                    icon="person"
                    label="Filter by who made it"
                    options={moduleOwnerOptions}
                    value={moduleOwner}
                    /* Anything picked before the list was narrowed is
                       dropped: a bulk delete must never reach decks the
                       filter has taken off the screen. */
                    onChange={(v) => {
                      setModuleOwner(v);
                      setSelModules(new Set());
                    }}
                  />
                }
                selected={selModules}
                onSelectedChange={setSelModules}
                bulkActions={[
                  { label: "Add to a course", icon: "school", onClick: () => setModuleAction("add") },
                  { label: "Remove from a course", icon: "remove", onClick: () => setModuleAction("remove") },
                  {
                    label: "Delete",
                    icon: "delete",
                    danger: true,
                    onClick: (ids) => {
                      const picked = modules.filter((d) => ids.includes(d.id));
                      /* A locked deck is unlocked before it can go. */
                      const held = picked.filter((d) => d.locked && MODULE_LOCKS);
                      if (held.length) {
                        snack(lockedDeleteNote(held.map((d) => d.title)), "warn");
                        return;
                      }
                      const n = picked.reduce((t, d) => t + (d.cardCount || 0), 0);
                      setConfirm({
                        title: `Delete ${plural(picked.length, "module")}?`,
                        confirmLabel: "Delete them",
                        confirmWord: "delete",
                        body: (
                          <p>
                            {plural(n, "card")} go with them, out of every course they
                            are in and out of the apps of everyone studying them. There is no
                            undoing this.
                          </p>
                        ),
                        action: async () => {
                          for (const d of picked) await API.deleteModule(d.id);
                          setSelModules(new Set());
                        },
                      });
                    },
                  },
                ]}
                renderItem={(d) => (
                  <Tile
                    title={d.title}
                    meta={
                      <>
                        <LockMark locked={d.locked && MODULE_LOCKS} />
                        {`${d.ownerName} · ${moduleSize(d)}`}
                      </>
                    }
                    /* Behind three dots, as on Material's tiles (0.692):
                       the app's one panel of actions on a thing. */
                    actions={
                      <MoreMenu
                        label={`More for ${d.title}`}
                        title={d.title}
                        items={[{
                          label: `Delete ${moduleKind(d)}`,
                          icon: "delete",
                          danger: true,
                          onClick: () => {
                            if (d.locked && MODULE_LOCKS) {
                              snack(lockedDeleteNote([d.title]), "warn");
                              return;
                            }
                            setConfirm({
                              title: `Delete ${d.title}?`,
                              confirmLabel: `Delete the ${moduleKind(d)}`,
                              confirmWord: d.title,
                              body: (
                                <>
                                  {d.owner !== account.handle ? <OthersWork name={d.ownerName} what={moduleKind(d)} /> : null}
                                  <p>
                                    Its {plural(d.cardCount || 0, "card")} go with it,
                                    out of every course it is in and out of the apps of everyone
                                    studying it. {d.ownerName} loses the work.
                                  </p>
                                </>
                              ),
                              action: () => API.deleteModule(d.id),
                            });
                          },
                        }]}
                      />
                    }
                    footer={
                      <TileNote live={d.courseTitles.length > 0}>
                        {d.courseTitles.length
                          ? `Available to students in the ${
                              d.courseTitles.length === 1 ? "course" : "courses"
                            } ${d.courseTitles.join(", ")}`
                          : "Personal — not in a course"}
                      </TileNote>
                    }
                  />
                )}
              />

            </>
          )}

          {/*
            * What learners said was wrong, newest first.
            *
            * Sent from the answer screen, where the problem was met. This is
            * the only place they are read: a teacher can see a card, but a
            * report is about the site rather than about one deck, and half
            * of them are about the marking rather than the material.
            *
            * A report is the whole record — there is no reply and no
            * resolved state. What answers a flag is the card being fixed,
            * and once it is, the report is done with and deleted.
            */}
          {tab === "flags" && (
            <>
              <Lede>
                Problems learners reported from the answer screen — what was wrong, on which
                question, and who said so. Fix the card, then clear the report. Copy takes the
                reports out as text, each one with the card it is about, ready to paste
                somewhere that can work out what went wrong.
              </Lede>
              {/* The export, when the clipboard would not take it. Not a
                  failure worth an error line: everything worked except the
                  last step, and the thing that step was carrying is right
                  here to be selected by hand. */}
              {exporting && exporting.text && (
                <Screen title="Copy the reports" onBack={() => setExporting(null)}>
                  <Lede>
                    This browser wouldn't let the app reach the clipboard — which is what
                    happens on a page that isn't on https. Select all of this and copy it
                    yourself.
                  </Lede>
                  <textarea
                    className="at-input"
                    readOnly
                    rows={20}
                    value={exporting.text}
                    onFocus={(e: React.FocusEvent<HTMLTextAreaElement>) => e.target.select()}
                  />
                </Screen>
              )}
              {/* Read-only: what to change about a card is a teacher's
                  judgement and the teaching space is where it is made. This
                  is the shortest way from "somebody said this is wrong" to
                  seeing what they were actually asked. */}
              {openCard && (
                <Screen
                  title={
                    (openCard.card && (leadOf(openCard.card).en || leadOf(openCard.card).ar)) ||
                    openCard.flag.meaning ||
                    openCard.flag.prompt ||
                    "The flagged card"
                  }
                  onBack={() => {
                    setOpenCard(null);
                    cardReach.ok();
                  }}
                >
                  <Notice kind="error">{openCard.error}</Notice>
                  {!openCard.card && !openCard.error && (
                    <Notice kind="busy">Fetching the card…</Notice>
                  )}
                  {openCard.card && (
                    <CardReadout
                      card={openCard.card}
                      lang={languages[openCard.card.lang]}
                      modules={modules}
                    />
                  )}
                </Screen>
              )}

              <ReportList
                flags={flags}
                languages={languages}
                busy={busy}
                copying={!!exporting && !exporting.text}
                copyingSays={exporting && !exporting.text ? `Reading the cards… ${exporting.done}/${exporting.total}` : ""}
                selected={selFlags}
                onSelectedChange={setSelFlags}
                onCopy={copyFlags}
                onOpen={openFlaggedCard}
                onClear={(ids) => setConfirm(ids.length === 1
                  ? {
                      title: "Clear this report?",
                      confirmLabel: "Clear it",
                      body: <p>It goes for good. Nothing about the card changes.</p>,
                      action: async () => {
                        await API.deleteFlags([...ids]);
                        setSelFlags(new Set());
                      },
                    }
                  : {
                      title: `Clear ${plural(ids.length, "flag")}?`,
                      confirmLabel: "Clear them",
                      body: (
                        <p>
                          They go for good. Nothing about the cards changes — clearing a report
                          says it has been dealt with, not that it was right.
                        </p>
                      ),
                      action: async () => {
                        await API.deleteFlags([...ids]);
                        setSelFlags(new Set());
                      },
                    })}
              />
            </>
          )}

          {superMode && tab === "app" && account.admin && (
            /* Headed the way Settings and Progress head their parts (0.552). */
            <div className="at-ruled">
            <DailyCounts />
            <TeacherUsage languages={languages} onPerson={(who) => {
              setFindPerson(who);
              setTab("everyone");
            }} />
            <OutOfPlace onConfirm={setConfirm} turn={data} />
            <Section head title="Backup">
              <NightlyLine />
              <Help>
                Everything on the site in one file: people and their courses, the modules, the
                cards and their recordings. Sign-in keys are held only as fingerprints, so the
                file cannot reveal anyone's key — but restoring it leaves every existing key
                working.
              </Help>
              <Help>
                People's practice is in the Progress part. Putting it back folds it into whatever
                they have practised since; it never replaces it.
              </Help>
              <Help>
                A restore never overwrites or removes anything: it adds what the file holds and
                the site lacks, after showing you what it will do. A space's own backup is
                restored from Super admin → Spaces.
              </Help>

              <div className="at-row at-mt1">
                <Button variant="primary" onClick={() => setBackupMode("download")} icon="download">
                  Back up the site
                </Button>

                <Button
                  variant="ghost"
                  onClick={() => setBackupMode("restore")}
                  icon="refresh"
                >
                  Restore a backup
                </Button>
              </div>

              {/* Verifying needs no options and no screen: it is one file in,
                  one answer out, and the answer is wanted where the question
                  was asked. */}
            </Section>
            <Section head title="Verify a backup">
              <Help>
                Reads a file you already have and checks it against what it says
                about itself: that every part it lists actually arrived, and that
                nothing it points at is missing. A download cut short, or a file
                half-copied off a laptop, looks perfectly good sitting on disk —
                this is how you find out on a quiet afternoon rather than during
                a recovery.
              </Help>
              <div className="at-row at-mt1">
                <label className="at-btn ghost" style={{ cursor: "pointer" }}>
                  <Icon name="verify" />
                  Verify a backup
                  <input
                    type="file"
                    accept="application/json,.json"
                    className="at-hidden"
                    onChange={async (e) => {
                      const f = e.target.files && e.target.files[0];
                      e.target.value = "";
                      if (!f) return;
                      try {
                        const parsed = JSON.parse(await f.text());
                        const problems = await checkBackupFile(parsed);
                        setBackup({
                          state: problems.length ? "bad" : "good",
                          counts: parsed.manifest && parsed.manifest.counts,
                          takenAt: parsed.manifest && parsed.manifest.takenAt,
                          note: problems.join(" "),
                        });
                      } catch (err) {
                        setBackup({ state: "bad", note: "That file isn't readable as JSON." });
                      }
                    }}
                  />
                </label>
              </div>

              {backup && backup.state === "restoring" && (backup.total || 0) > 0 && (
                <Help>
                  Writing {backup.done} of {backup.total} parts…
                </Help>
              )}

              {backup && backup.state === "running" && (backup.total || 0) > 0 && (
                <Help>
                  Fetching {backup.done} of {backup.total} parts…
                </Help>
              )}

              {backup && backup.counts && (
                <div className="at-sub at-mt4">
                  <p className="at-eyebrow">
                    {backup.state === "done"
                      ? "Saved"
                      : backup.state === "restored"
                      ? "Restored"
                      : backup.state === "good"
                      ? "This file looks complete"
                      : "This file has problems"}
                  </p>
                  {backup.takenAt ? (
                    <Help>
                      Taken {new Date(backup.takenAt).toLocaleString()}
                    </Help>
                  ) : null}
                  <div className="at-flags">
                    <span className="at-flag">{backup.counts.users} people</span>
                    <span className="at-flag">{backup.counts.courses} courses</span>
                    <span className="at-flag">{backup.counts.decks} decks</span>
                    <span className="at-flag">{backup.counts.cards} cards</span>
                    <span className="at-flag audio">{backup.counts.clips} recordings</span>
                  </div>
                  {backup.note ? (
                    <p
                      className="at-hint"
                      style={{
                        marginBottom: 0,
                        color: backup.state === "restored" ? undefined : "var(--rose)",
                      }}
                    >
                      {backup.note}
                    </p>
                  ) : null}
                </div>
              )}

              {backup && !backup.counts && backup.note ? (
                <p className="at-toast at-mt4">
                  {backup.note}
                </p>
              ) : null}

              <Help className="at-mt5">
                Keep the file somewhere private. It holds every name and handle on the site, and
                anyone able to restore it can change who has access.
              </Help>

            </Section>
            {/* Last of the site's own parts, under everything it could undo. */}
            <Section head title={<span style={{ color: "var(--rose)" }}>Danger zone</span>}>
              <Help>
                Removes what a backup would have held — the same parts, chosen
                the same way — from the site, for everyone. There is no undo and
                no confirmation email: a backup file is the only way back, so
                take one first. It asks for the deploy's admin key as well.
              </Help>
              <div className="at-row at-mt1">
                <Button variant="danger" onClick={() => setClearing(true)} icon="delete">
                  Clear data
                </Button>
              </div>

            </Section>
            <Section head title="Components">
              <Help>
                Every reusable component, rendered live with its variants. Worth a look before
                building anything new: if something here fits, use it rather than raw markup —
                two implementations of one thing is the failure mode this library exists to
                prevent.
              </Help>
              {/* The same button in the same place either way, so closing
                  the gallery is where opening it was rather than a scroll
                  to the far end of fifty components. */}
              <Button
                className="at-mt3"
                icon={galleryOpen ? "close" : "view"}
                onClick={() => setGalleryOpen((v) => !v)}
              >
                {galleryOpen ? "Hide the components" : "Show the components"}
              </Button>
              {galleryOpen && (
                <React.Suspense fallback={<Notice kind="busy">Loading…</Notice>}>
                  <ComponentGallery />
                </React.Suspense>
              )}

            </Section>
            <Section head title="Text styles">
              <Help>
                Every size a person actually reads, drawn at the size it is drawn at in the
                app and labelled with what that size comes out as. The same reason the
                components are here: a size is worth pointing at by name — “at-hint is too
                small” — rather than by describing the paragraph it was noticed in.
              </Help>
              <Button
                className="at-mt3"
                icon={stylesOpen ? "close" : "view"}
                onClick={() => setStylesOpen((v) => !v)}
              >
                {stylesOpen ? "Hide the text styles" : "Show the text styles"}
              </Button>
              {stylesOpen && (
                <React.Suspense fallback={<Notice kind="busy">Loading…</Notice>}>
                  <TextStyles />
                </React.Suspense>
              )}

            </Section>
            <Section head title="A question and an answer">
              <Help>
                Every named piece of the two practice screens, with an example of
                what it holds. Worth opening before asking for a change to either:
                naming the piece — “make question-prompt-text bigger” — says in
                three words what a description takes a paragraph to miss.
              </Help>
              <Button
                className="at-mt3"
                icon={elementsOpen ? "close" : "view"}
                onClick={() => setElementsOpen((v) => !v)}
              >
                {elementsOpen ? "Hide the elements" : "Show the elements"}
              </Button>
              {elementsOpen && (
                <React.Suspense fallback={<Notice kind="busy">Loading…</Notice>}>
                  <ScreenElements />
                </React.Suspense>
              )}
            </Section>
            </div>
          )}

          {backupMode && (
            <BackupFlow
              mode={backupMode}
              door={{
                kind: "site",
                into: spaceName || (account.org && typeof account.org === "object" ? account.org.name : "") || "this space",
              }}
              stem="backup"
              onClose={() => setBackupMode(null)}
              onFinished={setBackup}
            />
          )}

          {clearing && (
            <ClearScreen
              onClose={() => setClearing(false)}
              onClear={async (adminKey, parts) => {
                const r = await API.clearData(adminKey, parts);
                await refresh();
                return r;
              }}
            />
          )}
    </SpaceFrame>
  );
}

/* ------------------------------------------------------------------
   Becoming the administrator — once, from Account settings
   ------------------------------------------------------------------ */

export function ClaimAdmin({ onDone }: { onDone?: (claimed?: boolean) => void }) {
  const [open, setOpen] = useState(false);
  const [key, setKey] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const reach = useReach();

  if (!open)
    return (
      <Button variant="ghost" size="sm" onClick={() => setOpen(true)}>
        I have an administrator key
      </Button>
    );

  return (
    <Field label="Administrator key">
      <input
        className="at-input"
        value={key}
        autoFocus
        onChange={(e) => {
          setKey(e.target.value);
          setError("");
        }}
      />
      <Notice kind="error">{error}</Notice>
      <div className="at-row at-mt3">
        <Button variant="primary" size="sm"
          disabled={!key.trim() || busy}
          onClick={async function claim() {
            setBusy(true);
            try {
              await API.claimAdmin(key.trim());
              reach.ok();
              setOpen(false);
              onDone?.();
            } catch (e) {
              if (!reach.caught(e, claim)) setError(API.explain(e));
            } finally {
              setBusy(false);
            }
          }}
        >
          {busy ? "Checking…" : "Continue"}
        </Button>
        <Button variant="ghost" size="sm" onClick={() => setOpen(false)}>
          Cancel
        </Button>
      </div>
      <Help>
        The long key chosen when the site was set up. Needed once, to make this account the
        administrator.
      </Help>
    </Field>
  );
}

/* ------------------------------------------------------------------
   Mode selector

   Teaching and studying are different jobs, so they get different
   screens. Anyone with only one role never sees this.
   ------------------------------------------------------------------ */

/* ------------------------------------------------------------------
   Teaching

   Courses, the decks in them, and the cards in those. Nothing about
   practice or progress: that is the learning side's job.
   ------------------------------------------------------------------ */
/* ------------------------------------------------------------------
   A card at a glance

   The same tile wherever cards are listed — the Cards tab, and inside an
   open deck — so the two cannot drift into looking like different things.
   ------------------------------------------------------------------ */

/* One thing, as a tile: a deck, a course, a person. Title, a line of facts,
   optional actions, and a slot under the rule for whatever matters where it
   is being shown. Six near-identical copies of this used to exist. */
/* ------------------------------------------------------------------
   Backing up and putting back

   Both directions on one screen, because they are one question asked twice:
   which parts of the site is this about? A backup that can only ever be the
   whole site is a backup nobody takes on a Tuesday, and a restore that can
   only be all of it is a restore nobody dares run — the file holds every
   account, and what was wanted was one course's cards back.

   The parts are BACKUP_PARTS, which is also what a clear removes, so the
   three screens name the same things in the same words.
   ------------------------------------------------------------------ */

/* What a restore did, as the report shows it. */
type RestoreReport = { written: number; merged: number; skipped: { key: string; why: string }[]; skippedMore: number };

/*
 * The whole of one backup or restore, wherever it was opened (0.583): Super
 * admin → App for the site, Super admin → Spaces for a space. One
 * implementation, so the two doors cannot drift apart. `source` is where a
 * backup's manifest comes from; `door` is which files a restore takes.
 */
function BackupFlow({
  mode,
  door,
  source,
  stem,
  onClose,
  onFinished,
}: {
  mode: "download" | "restore";
  door: RestoreDoor;
  source?: () => Promise<{ manifest: any }>;
  stem: string;
  onClose: () => void;
  onFinished?: (p: Progress) => void;
}) {
  const [file, setFile] = useState<{ parsed: any; name: string } | null>(null);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [report, setReport] = useState<RestoreReport | null>(null);
  const { run, busy, error } = useRun({ quietDone: true });
  const { setConfirm, modal } = useConfirm(run, { busy });

  return (
    <>
      <BackupScreen
        mode={mode}
        door={door}
        file={file ? file.parsed : null}
        fileName={file ? file.name : ""}
        busy={busy}
        error={error}
        progress={progress}
        report={report}
        onPickFile={(parsed, name) => {
          setReport(null);
          setFile({ parsed, name });
        }}
        onClose={onClose}
        source={source || API.backupManifest}
        onDownload={(parts, read) =>
          run(async () => {
            setProgress({ done: 0, total: 0 });
            try {
              /* The manifest the screen read for its sizes, while it is
                 still fresh; otherwise a new one, so the file is as of now. */
              const fresh = read && Date.now() - read.at < 2 * 60 * 1000;
              const { blob, manifest, problems } = fresh && read
                ? await buildFromManifest(read.manifest, (done, total) => setProgress({ done, total }), parts)
                : await buildBackup((done, total) => setProgress({ done, total }), parts, source);
              const url = URL.createObjectURL(blob);
              const a = document.createElement("a");
              const stamp = new Date(manifest.takenAt).toISOString().slice(0, 16).replace(/[:T]/g, "-");
              a.href = url;
              /* Named for what is in it, so a folder of these can be read
                 without opening any of them. */
              a.download = `${stem}-${stamp}${parts.length === ALL_PARTS.length ? "" : `-${parts.join("-")}`}.json`;
              a.click();
              /* Revoking straight away can cancel the download in some
                 browsers; a moment later is soon enough. */
              setTimeout(() => URL.revokeObjectURL(url), 60000);
              if (onFinished) onFinished({ state: "done", counts: manifest.counts, takenAt: manifest.takenAt, note: problems.join(" ") });
              onClose();
            } finally {
              setProgress(null);
            }
          })
        }
        onRestore={(parts, options, naming) => {
          const parsed = file && file.parsed;
          if (!parsed) return;
          setConfirm({
            title: fileScope(parsed).kind === "space" ? "Restore this space?" : "Restore this backup?",
            confirmLabel: "Restore",
            confirmWord: "restore",
            body: (
              <>
                <p>
                  Putting back {naming}, taken{" "}
                  {parsed.manifest && parsed.manifest.takenAt
                    ? new Date(parsed.manifest.takenAt).toLocaleString()
                    : "at an unknown time"}
                  .
                </p>
                <p style={{ marginBottom: 0 }}>{NEVER_OVERWRITES}</p>
              </>
            ),
            action: async () => {
              setProgress({ done: 0, total: 0 });
              try {
                const done = await restoreBackup(parsed, (d, total) => setProgress({ done: d, total }), parts, options);
                setReport(done);
                if (onFinished) {
                  onFinished({
                    state: "restored",
                    counts: (parsed.manifest && parsed.manifest.counts) || {},
                    takenAt: parsed.manifest && parsed.manifest.takenAt,
                    note: `Added ${done.written}, folded in ${done.merged}, left alone ${done.skipped.length + done.skippedMore}.`,
                  });
                }
              } finally {
                setProgress(null);
              }
            },
          });
        }}
      />
      {modal}
    </>
  );
}

/* The standing sentence over every restore (0.583). */
const NEVER_OVERWRITES =
  "Nothing on the site is overwritten or removed. This adds what the file holds and the site lacks.";

function BackupScreen({
  mode,
  door,
  file,
  fileName,
  onDownload,
  onRestore,
  onPickFile,
  progress,
  report,
  busy,
  error,
  source,
  onClose,
}: {
  mode: "download" | "restore";
  door: RestoreDoor;
  file?: any;
  fileName?: string;
  onDownload: (parts: string[], read: { manifest: any; at: number } | null) => void;
  /* Where a backup's manifest comes from, read when the screen opens so
     each part can say how large it is (0.584). */
  source?: () => Promise<{ manifest: any }>;
  onRestore: (parts: string[], options: API.RestoreOptions, naming: string) => void;
  onPickFile: (file: any, name: string) => void;
  progress?: { done: number, total: number } | null;
  report?: RestoreReport | null;
  busy?: boolean;
  error?: string;
  onClose: () => void;
}) {
  const restoring = mode === "restore";
  /* Everything, until somebody says otherwise: the whole site is what a
     backup is for, and the parts are there for the times it is not. On a
     restore it is what the file actually holds, because offering to put
     back what is not in the file is offering nothing. */
  const held = file ? includedIn(file) : ALL_PARTS;
  const [parts, setParts] = useState(ALL_PARTS);
  const [readErr, setReadErr] = useState("");
  /* The owner's choices for the preview and the restore. Any change clears
     the preview, so Restore only ever runs what was last checked. */
  const [bringBack, setBringBack] = useState<string[]>([]);
  const [keepSpaceCard, setKeepSpaceCard] = useState(true);
  const [newSlugs, setNewSlugs] = useState<Record<string, string>>({});
  const [preview, setPreview] = useState<API.RestorePreview | null>(null);
  const [checking, setChecking] = useState(false);
  /* The check of a backup against the server, when it could not be made. */
  const checkReach = useReach();
  const [previewErr, setPreviewErr] = useState("");
  useEffect(() => {
    if (file) setParts(includedIn(file));
    setBringBack([]);
    setKeepSpaceCard(true);
    setNewSlugs({});
    setPreview(null);
    setPreviewErr("");
  }, [file]);

  /* On a backup, what the site or the space holds now: read once as the
     screen opens, for each part's count and size. */
  const [read, setRead] = useState<{ manifest: any; at: number } | null>(null);
  const [sizing, setSizing] = useState("");
  /* Once per opening: the caller may hand a new function each time it draws. */
  const sourceNow = useRef(source);
  sourceNow.current = source;
  useEffect(() => {
    const from = sourceNow.current;
    if (restoring || !from) return undefined;
    let live = true;
    setSizing("Working out how large each part is…");
    from().then(
      (r) => {
        if (!live) return;
        setRead({ manifest: r.manifest, at: Date.now() });
        setSizing("");
      },
      () => live && setSizing(""),
    );
    return () => {
      live = false;
    };
  }, [restoring]);
  const ofSpace = door.kind === "space" && !!door.name;
  const shown = restoring ? (file && file.manifest) || null : read ? read.manifest : null;
  const counts = (shown && shown.counts) || null;
  const chosen = parts.filter((p) => !restoring || held.includes(p));
  const total = shown && shown.bytes ? partsChosen(chosen).reduce((n, p) => n + partBytes(shown, p), 0) : null;
  const nothing = !chosen.length;
  const refused = restoring && file ? doorRefusal(file, door) : "";
  /* The digests are checked a moment later; until then, the rest. */
  const [changed, setChanged] = useState<string[]>([]);
  useEffect(() => {
    let live = true;
    setChanged([]);
    if (restoring && file) verifyDigests(file).then((p) => live && setChanged(p), () => {});
    return () => { live = false; };
  }, [restoring, file]);
  const problems = restoring && file ? verifyBackup(file).concat(changed) : [];
  const options = file ? restoreOptionsFor(file, door, { bringBack, keepSpaceCard, newSlugs }) : null;

  const check = async (choices: { bringBack?: string[]; keepSpaceCard?: boolean; newSlugs?: Record<string, string> } = {}) => {
    if (!file) return;
    setChecking(true);
    setPreviewErr("");
    try {
      const o = restoreOptionsFor(file, door, { bringBack, keepSpaceCard, newSlugs, ...choices });
      setPreview(await API.restorePreview(previewBody(file, o, chosen)));
      checkReach.ok();
    } catch (e) {
      setPreview(null);
      if (!checkReach.caught(e, () => check(choices))) setPreviewErr(API.explain(e));
    } finally {
      setChecking(false);
    }
  };
  const ready = !!(file && preview && !preview.blockers.length && !refused && !nothing && !report);

  const names = (list: API.PreviewPerson[]) => list.map((p) => p.displayName || p.handle).join(", ");
  const group = (title: string, list: API.PreviewPerson[], note?: Node) =>
    list.length ? (
      <div className="at-mt3">
        <p className="at-eyebrow">
          {title} · {list.length}
        </p>
        <Help>{names(list)}</Help>
        {note ? <Help>{note}</Help> : null}
      </div>
    ) : null;

  return (
    <Screen
      title={
        restoring
          ? door.kind === "space" ? "Restore a space" : "Restore"
          : ofSpace ? `Back up ${door.name}` : "Back up the site"
      }
      onBack={onClose}
      rise
      action={
        restoring ? (
          <Button
            variant="danger"
            size="sm"
            disabled={!ready || busy || !options}
            onClick={() =>
              options &&
              onRestore(chosen, options, partsChosen(chosen).map((p) => p.title.toLowerCase()).join(", "))
            }
          >
            <Icon name="refresh" />
            {busy ? "Restoring…" : "Restore"}
          </Button>
        ) : (
          <Button variant="primary" size="sm" disabled={nothing || busy} onClick={() => onDownload(chosen, read)}>
            <Icon name="download" />
            {busy ? "Working…" : "Download"}
          </Button>
        )
      }
    >
      {restoring ? (
        <Notice kind="info">{NEVER_OVERWRITES}</Notice>
      ) : (
        <>
          <Help>
            {ofSpace
              ? `One file holding the space ${door.name} and nothing from any other space: its people, courses, modules, cards, recordings and pictures, its members' My space made here, and its members' practice.`
              : "One file holding every space on the site, and everyone in them."}
          </Help>
          <Help>
            Tick what the file should hold. All of it is the backup to keep; less of it is for when you want the
            wording of every card without a gigabyte of audio behind it.
          </Help>
        </>
      )}

      {restoring && (
        <div className="at-row at-mt3">
          <label className="at-btn ghost" style={{ cursor: "pointer" }}>
            <Icon name="folder" />
            {file ? "Choose a different file" : "Choose a file"}
            <input
              type="file"
              accept="application/json,.json"
              className="at-hidden"
              onChange={async (e) => {
                const f = e.target.files && e.target.files[0];
                e.target.value = "";
                if (!f) return;
                setReadErr("");
                try {
                  onPickFile(JSON.parse(await f.text()), f.name);
                } catch (err) {
                  setReadErr("That file isn't readable as JSON.");
                }
              }}
            />
          </label>
        </div>
      )}

      <Notice kind="error">{readErr || error || previewErr}</Notice>

      {restoring && file && (
        <div className="at-sub at-mt3">
          <p className="at-eyebrow">{fileName || "The file"}</p>
          <Help>
            {fileScope(file).kind === "space" ? `A backup of the space ${(fileScope(file) as any).name}, taken ` : "A backup of the site, taken "}
            {file.manifest && file.manifest.takenAt ? new Date(file.manifest.takenAt).toLocaleString() : "at an unknown time"}.
          </Help>
          {problems.length ? (
            <p className="at-hint" style={{ marginBottom: 0, color: "var(--rose)" }}>
              {problems.join(" ")}
            </p>
          ) : (
            <Help>Checked: it holds everything it says it holds.</Help>
          )}
          {restoring && door.kind === "site" && unspacedIn(file) > 0 && (
            <Help>
              {plural(unspacedIn(file), "course, module or card", "courses, modules or cards")} in it
              {unspacedIn(file) === 1 ? " is" : " are"} from before spaces, so
              {unspacedIn(file) === 1 ? " it goes" : " they go"} into {door.into || "this space"}, the space you
              are in — and any of them already on the site with no space are moved there too. To put them in
              another space, switch to it first.
            </Help>
          )}
        </div>
      )}

      {refused ? <Notice kind="error">{refused}</Notice> : null}

      {(!restoring || (file && !refused)) && !report && (
        <div className="at-field at-mt4">
          <CheckList
            options={BACKUP_PARTS.filter((p) => !restoring || held.includes(p.key)).map((p) => {
              const spaceWords = (restoring ? fileScope(file).kind === "space" : ofSpace);
              const what = spaceWords ? p.spaceWhat || p.what : p.what;
              const many = counts && counts[p.count] !== undefined
                ? plural(counts[p.count], p.unit, p.unit === "person" ? "people" : undefined)
                : "";
              const b = shown && shown.bytes ? partBytes(shown, p) : null;
              const size = b === null ? "" : b >= 1024 ? `about ${sizeWords(b)}` : b > 0 ? sizeWords(b) : "";
              const facts = [many, size].filter(Boolean).join(", ");
              return {
                id: p.key,
                title: spaceWords ? p.spaceTitle || p.title : p.title,
                note: facts ? `${what} ${facts}${restoring ? " in the file" : ""}.` : what,
              };
            })}
            chosen={parts}
            onToggle={(id, on) => {
              setPreview(null);
              setParts((x) => (on ? x.filter((k) => k !== id) : x.concat([id])));
            }}
          />
          {restoring && held.length < ALL_PARTS.length && (
            <Help>
              {plural(ALL_PARTS.length - held.length, "part")} of the site
              {ALL_PARTS.length - held.length === 1 ? " is" : " are"} not in this file, so
              {ALL_PARTS.length - held.length === 1 ? " it is" : " they are"} not offered here.
            </Help>
          )}
          {nothing && <Help>Nothing ticked, so there is nothing to do.</Help>}
          {!restoring && sizing ? <Help>{sizing}</Help> : null}
          {!restoring && !nothing && total !== null ? (
            <Help>The file will be {total >= 1024 ? `about ${sizeWords(total)}` : sizeWords(total)}.</Help>
          ) : null}
        </div>
      )}

      {restoring && file && !refused && !nothing && !report && (
        <div className="at-row at-mt3">
          <Button variant="primary" icon="verify" disabled={checking || busy} onClick={() => check()}>
            {checking ? "Checking…" : "Check what this will do"}
          </Button>
        </div>
      )}

      {restoring && preview && !report && (
        <div className="at-sub at-mt4">
          {preview.blockers.map((b) => (
            <Notice kind="error" key={b}>
              {b}
            </Notice>
          ))}
          <p className="at-eyebrow">People</p>
          {group("Left as they are", preview.people.kept)}
          {door.kind === "space" &&
            group("Not put back into this space", preview.people.notMember, "Add them from People if you mean to.")}
          {group("Re-created, with their old key", preview.people.recreate)}
          {preview.people.deleted.length ? (
            <div className="at-mt3">
              <p className="at-eyebrow">Deleted since the backup — stays deleted · {preview.people.deleted.length}</p>
              <Help>Tick anyone to bring back, with their old key.</Help>
              <CheckList
                options={preview.people.deleted.map((p) => ({
                  id: p.handle,
                  title: `Bring back ${p.displayName || p.handle}`,
                  note: p.at ? `Deleted ${new Date(p.at).toLocaleDateString()}.` : undefined,
                }))}
                chosen={bringBack}
                onToggle={(id, on) => {
                  const next = on ? bringBack.filter((h) => h !== id) : bringBack.concat([id]);
                  setBringBack(next);
                  check({ bringBack: next });
                }}
              />
            </div>
          ) : null}
          {bringBack.length && !preview.people.deleted.length ? (
            <Help>
              Bringing back {plural(bringBack.length, "person", "people")}.{" "}
              <button type="button" className="at-linkbtn" onClick={() => {
                setBringBack([]);
                check({ bringBack: [] });
              }}>
                Undo
              </button>
            </Help>
          ) : null}
          {preview.people.otherPerson.length ? (
            <p className="at-hint" style={{ color: "var(--rose)" }}>
              Belongs to someone else now: {names(preview.people.otherPerson)}
            </p>
          ) : null}

          {preview.rosters.length ? (
            <div className="at-mt3">
              <p className="at-eyebrow">Rosters</p>
              {preview.rosters.map((r) => (
                <Help key={r.course}>
                  These names come off {r.title || "a restored course"} because they are not in the space:{" "}
                  {r.dropped.join(", ")}.
                </Help>
              ))}
            </div>
          ) : null}

          {preview.spaces.length ? (
            <div className="at-mt3">
              <p className="at-eyebrow">Spaces</p>
              {preview.spaces.map((sp) => (
                <div key={sp.id} className="at-mt1">
                  <Help>
                    {sp.name || sp.id}: {sp.exists ? "exists" : "will be re-created"}.
                  </Help>
                  {sp.exists ? (
                    <RadioGroup
                      name={`card-${sp.id}`}
                      label="Its name, address, look and admins"
                      quiet
                      value={keepSpaceCard ? "keep" : "file"}
                      onChange={(v) => {
                        setKeepSpaceCard(v === "keep");
                        setPreview(null);
                      }}
                      options={[
                        { value: "keep", label: "Keep the space's current name, address, look and admins" },
                        {
                          value: "file",
                          label: "Take the file's name, logo and admins",
                          note: "Its address and codes stay as they are now.",
                        },
                      ]}
                    />
                  ) : null}
                  {sp.slugTaken ? (
                    <Field label="New address for it" lede={`Its address ${sp.slug} now belongs to ${sp.takenBy}.`}>
                      <input
                        className="at-input"
                        placeholder="new-address"
                        value={newSlugs[sp.id] || ""}
                        onChange={(e) => {
                          setNewSlugs((m) => ({ ...m, [sp.id]: e.target.value.trim().toLowerCase() }));
                          setPreview(null);
                        }}
                        onBlur={() => check()}
                      />
                    </Field>
                  ) : null}
                </div>
              ))}
            </div>
          ) : null}

          <div className="at-mt3">
            <p className="at-eyebrow">Material</p>
            <Help>
              {(["cards", "decks", "courses", "flags"] as const)
                .map((k) => {
                  const m = preview.material[k];
                  const unit = { cards: "card", decks: "deck", courses: "course", flags: "report" }[k];
                  return `adds ${plural(m.add, unit)} (${m.have} already here)`;
                })
                .join(", ")
                .replace(/^a/, "A")}
              .
            </Help>
          </div>
        </div>
      )}

      {restoring && file && !preview && !report && !refused && !nothing && (
        <Help>Restore waits until you have checked what it will do with the choices above.</Help>
      )}

      {report && <RestoreResult report={report} />}

      {progress && progress.total > 0 && (
        <Help>
          {restoring ? "Writing" : "Fetching"} {progress.done} of {progress.total} parts…
        </Help>
      )}
    </Screen>
  );
}

/* What a restore did: what it added, what it folded in, and everything it
   left alone and why — by name where the reason is about a person. */
function RestoreResult({ report }: { report: RestoreReport }) {
  const byWhy = new Map<string, string[]>();
  for (const s of report.skipped) {
    const list = byWhy.get(s.why) || [];
    list.push(s.key);
    byWhy.set(s.why, list);
  }
  const left = report.skipped.length + report.skippedMore;
  return (
    <div className="at-sub at-mt4">
      <p className="at-eyebrow">Restored</p>
      <Help>
        Added {report.written}, folded in {report.merged}, left alone {left}.
      </Help>
      {[...byWhy.entries()].map(([why, keys]) => {
        /* By handle, from whichever records name one: an account's, a
           person's list of cards, their practice. */
        const people = ABOUT_PEOPLE.has(why) || why === "no-account"
          ? [...new Set(keys.filter((k) => /^(user|mycards|owncards|mysystems|progress|paudio):/.test(k)).map((k) => k.split(":")[1]))]
          : [];
        return (
          <Help key={why}>
            {LEFT_BECAUSE[why] || why}: {plural(keys.length, "record")}
            {people.length ? ` — ${people.join(", ")}` : ""}.
          </Help>
        );
      })}
      {report.skippedMore ? <Help>And {report.skippedMore} more not listed.</Help> : null}
      {/* A course already here is left as it is, switches and all (0.627):
          the backup's choice of exercises is not put back over it. */}
      {report.skipped.some((x) => x.key.startsWith("course:")) ? (
        <Help>A course that was already here keeps its own choice of exercises; the backup&rsquo;s is not put back.</Help>
      ) : null}
    </div>
  );
}

/* ------------------------------------------------------------------
   A teacher's export

   A card, the cards ticked, a deck or the decks ticked, as one file. The
   same format a backup is, so the administrator's Restore takes it, and
   with the recordings left out it is small enough to hand to an LLM and
   ask what to make next. One question only, because that is the one
   choice there is.
   ------------------------------------------------------------------ */

type ExportAsk = { cardIds: string[]; deckIds: string[]; name: string; what: string };

/* A name a folder of these can be read by: what it is and when. */
const exportFileName = (name: string, at: number) =>
  `${name.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40) || "cards"}-${new Date(at)
    .toISOString()
    .slice(0, 16)
    .replace(/[:T]/g, "-")}.json`;

function ExportScreen({ ask, onDone, onClose }: {
  ask: ExportAsk;
  onDone: (note: string, tone: "good" | "warn") => void;
  onClose: () => void;
}) {
  const [media, setMedia] = useState(true);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [err, setErr] = useState("");
  const busy = !!progress;
  const reach = useReach();

  const download = async (): Promise<void> => {
    setErr("");
    setProgress({ done: 0, total: 0 });
    try {
      const { blob, manifest, problems, refused } = await buildExport(
        { cardIds: ask.cardIds, deckIds: ask.deckIds, media },
        (done, total) => setProgress({ done, total })
      );
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = exportFileName(ask.name, manifest.takenAt);
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
      const counts = manifest.counts || {};
      const said = [
        counts.decks ? plural(counts.decks, "module") : "",
        plural(counts.cards || 0, "card"),
        media && counts.clips ? plural(counts.clips, "recording") : "",
      ].filter(Boolean).join(", ");
      const left = refused ? ` ${plural(refused, "item")} not yours to export stayed out.` : "";
      reach.ok();
      onDone(`Exported ${said}.${left}${problems.length ? " " + problems.join(" ") : ""}`, refused || problems.length ? "warn" : "good");
    } catch (e) {
      if (!reach.caught(e, download)) setErr(API.explain(e));
      setProgress(null);
    }
  };

  return (
    <Screen
      title="Export"
      onBack={onClose}
      rise
      action={
        <Button variant="primary" size="sm" icon="download" disabled={busy} onClick={download}>
          {busy ? "Working…" : "Download"}
        </Button>
      }
    >
      <Help>
        {ask.what} will be exported as one file. An administrator can import it back with Restore. Exporting without recordings and images makes the file much smaller.
      </Help>
      <Notice kind="error">{err}</Notice>
      <div className="at-field at-mt4">
        <CheckList
          options={[
            {
              id: "media",
              title: "Recordings and pictures",
              note: "Nearly all of the file's size. Leave them out for a file to read rather than to keep.",
            },
          ]}
          chosen={media ? ["media"] : []}
          onToggle={(_, on) => setMedia(!on)}
        />
      </div>
      {progress && progress.total > 0 && (
        <Help>
          Fetching {progress.done} of {progress.total} parts…
        </Help>
      )}
    </Screen>
  );
}

/* ------------------------------------------------------------------
   A teacher's import

   The other end of Export: a file of cards and decks, read against what
   the teacher already has before anything is written. Each card says
   which of three it is — new, already yours, or the same word as a card
   of yours — and only the new ones are ticked to start with. See
   imports.ts for the rules, and DECISIONS.md for why.
   ------------------------------------------------------------------ */

export type ImportPlan = {
  file: ImportFile;
  cards: CardMatch[];
  decks: ModuleMatch[];
  ticked: Set<string>;
};

function ImportScreen({ cards, modules, langName, busy, failed, onImport, onClose }: {
  cards: Card[];
  modules: Module[];
  langName: (lang: string) => string;
  busy?: boolean;
  /** Why the last import stopped, where it did: some of it may be in. */
  failed?: string;
  onImport: (plan: ImportPlan) => void;
  onClose: () => void;
}) {
  const [read, setRead] = useState<{ name: string; file: ImportFile; cards: CardMatch[]; decks: ModuleMatch[] } | null>(null);
  const [ticked, setTicked] = useState<Set<string>>(new Set());
  const [err, setErr] = useState("");

  const pick = async (f: File) => {
    setErr("");
    let parsed: any;
    try {
      parsed = JSON.parse(await f.text());
    } catch (e) {
      setErr("That file isn't readable as JSON.");
      return;
    }
    const file = readImportFile(parsed);
    if (typeof file === "string") {
      setErr(file);
      return;
    }
    const m = matchImport(file, cards, modules);
    setRead({ name: f.name, file, ...m });
    setTicked(new Set(m.cards.filter(tickedAtFirst).map((x) => x.card.id)));
  };

  const toggle = (id: string, on: boolean) =>
    setTicked((x) => {
      const next = new Set(x);
      if (on) next.delete(id);
      else next.add(id);
      return next;
    });
  const listOf = (kind: CardMatch["kind"]) => (read ? read.cards.filter((m) => m.kind === kind) : []);
  const option = (m: CardMatch, note: Node) => ({
    id: m.card.id,
    title: leadOf(m.card).ar || m.card.name || leadOf(m.card).en || "A card",
    note,
  });
  const meaningOf = (c: Card) => asMeaning(leadOf(c).en) || "";
  const fresh = listOf("new");
  const same = listOf("same");
  const twins = listOf("sameWord");
  const newModules = read ? read.decks.filter((d) => !d.existing) : [];
  const nothing = !ticked.size && !newModules.length;

  return (
    <Screen
      title="Restore from a backup file"
      onBack={onClose}
      rise
      action={
        read ? (
          <Button
            variant="primary"
            size="sm"
            icon="upload"
            disabled={busy || nothing}
            onClick={() => onImport({ file: read.file, cards: read.cards, decks: read.decks, ticked })}
          >
            {busy ? "Restoring…" : "Restore"}
          </Button>
        ) : null
      }
    >
      <Help>
        Select a backup of a module or of the whole app. You will be able to review every card before it is actually imported.
      </Help>
      <div className="at-row at-mt3">
        <label className="at-btn ghost" style={{ cursor: "pointer" }}>
          <Icon name="folder" />
          {read ? "Choose a different file" : "Choose a file"}
          <input
            type="file"
            accept="application/json,.json"
            className="at-hidden"
            onChange={(e) => {
              const f = e.target.files && e.target.files[0];
              e.target.value = "";
              if (f) pick(f);
            }}
          />
        </label>
      </div>
      <Notice kind="error">{err || failed}</Notice>

      {read && (
        <>
          <p className="at-eyebrow at-mt4">{read.name}</p>
          {read.decks.length > 0 && (
            <Section title={plural(read.decks.length, "deck")} className="at-mt4">
              {read.decks.map((d) => (
                <Help key={d.deck.id}>
                  <b>{d.deck.title}</b> · {langName(d.deck.lang)} ·{" "}
                  {d.existing
                    ? d.existing.locked
                      ? `you have this module, but it is locked, so no cards can be added to it`
                      : `you have this module: the cards you import are added to it, and nothing is taken out`
                    : "a new deck, in no course until you add it to one"}
                </Help>
              ))}
            </Section>
          )}

          {fresh.length > 0 && (
            <Section title={`New · ${plural(fresh.length, "card")}`} className="at-mt4">
              <CheckList
                options={fresh.map((m) => option(m, meaningOf(m.card)))}
                chosen={[...ticked]}
                onToggle={toggle}
              />
            </Section>
          )}

          {same.length > 0 && (
            <Section title={`Already in your cards · ${same.length}`} className="at-mt4">
              <Help>
                The same cards, exported from here. Left as they are unless you tick them; a ticked
                card is replaced by the file&apos;s version.
              </Help>
              <CheckList
                options={same.map((m) => option(m, `${meaningOf(m.card)} · replace yours with the file's`))}
                chosen={[...ticked]}
                onToggle={toggle}
              />
            </Section>
          )}

          {twins.length > 0 && (
            <Section title={`Same word as a card you have · ${twins.length}`} className="at-mt4">
              <Help>
                Different cards with a word you already have. Left out unless you tick them; a
                ticked card is imported as a card of its own, beside yours.
              </Help>
              <CheckList
                options={twins.map((m) =>
                  option(m, `${meaningOf(m.card)} · yours means ${(m.existing && meaningOf(m.existing)) || "the same"}`)
                )}
                chosen={[...ticked]}
                onToggle={toggle}
              />
            </Section>
          )}

          {nothing && <Help>Nothing ticked and no new deck, so there is nothing to import.</Help>}
        </>
      )}
    </Screen>
  );
}

/* ------------------------------------------------------------------
   Clearing the site

   The other end of a restore, and the only screen in the app that removes
   things wholesale. It asks for the deploy's admin key as well as an
   administrator's account, because being signed in as an administrator is
   a thing a borrowed phone is, and this is not an action to leave one tap
   away from a menu.
   ------------------------------------------------------------------ */

function ClearScreen({ onClear, onClose }: {
  onClear: (adminKey: string, parts: string[]) => Promise<any>;
  onClose: () => void;
}) {
  /* Nothing ticked to begin with. A screen that opens with every box
     already ticked is a screen where the dangerous thing is one tap away,
     and the tap is the wrong one to make easy. */
  const [parts, setParts] = useState<string[]>([]);
  const [key, setKey] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState<any | null>(null);
  const [asking, setAsking] = useState(false);
  /* Clearing is redone only when Retry is pressed (0.636). */
  const reach = useReach({ auto: false });

  const naming = partsChosen(parts).map((p) => p.title.toLowerCase()).join(", ");

  return (
    <Screen
      title="Clear data"
      onBack={onClose}
      rise
      className="cardform"
      action={
        <Button
          variant="danger"
          size="sm"
          disabled={!parts.length || !key.trim() || busy}
          onClick={() => setAsking(true)}
        >
          <Icon name="delete" />
          {busy ? "Clearing…" : "Clear"}
        </Button>
      }
    >
      <Notice kind="warn">
        What this removes is gone from the site. There is no undo, and the only
        way back is a backup file — so take one first, even if you are sure.
      </Notice>

      <div className="at-field at-mt4">
        <label className="at-label">What to clear</label>
        <CheckList
          options={BACKUP_PARTS.map((p) => ({ id: p.key, title: p.title, note: p.what }))}
          chosen={parts}
          onToggle={(id, on) => setParts((x) => (on ? x.filter((k) => k !== id) : x.concat([id])))}
        />
        {parts.includes("people") && (
          <Help>
            Your own account is kept, whatever else goes: a site nobody can sign
            in to is not a site anyone can put right. Remove it from People
            afterwards if you mean to.
          </Help>
        )}
      </div>

      <Field
        label="Admin key"
        lede="The same key that makes someone an administrator. It lives with whoever runs the deploy, not on the site, which is what makes it worth asking for here."
      >
        <input
          className="at-input"
          type="password"
          autoComplete="off"
          value={key}
          placeholder="The key this deploy was set up with"
          onChange={(e) => setKey(e.target.value)}
        />
      </Field>

      <Notice kind="error">{error}</Notice>

      {done && (
        <div className="at-sub at-mt4">
          <p className="at-eyebrow">Cleared</p>
          <div className="at-flags">
            {BACKUP_PARTS.map((p) =>
              done[p.count] ? (
                <span className="at-flag" key={p.key}>
                  {plural(done[p.count], p.unit)}
                </span>
              ) : null
            )}
          </div>
        </div>
      )}

      {asking && (
        <ConfirmModal
          title={`Clear ${naming}?`}
          confirmLabel="Clear it"
          confirmWord="clear"
          busy={busy}
          body={
            <p>
              Every {naming.includes(",") ? "one of those" : naming} on the site
              goes, for everyone, with no undo. A backup file is the only way
              back.
            </p>
          }
          onCancel={() => setAsking(false)}
          onConfirm={async function clearIt() {
            setAsking(false);
            setBusy(true);
            setError("");
            try {
              const r = await onClear(key.trim(), parts);
              reach.ok();
              setDone(r.removed || {});
              setParts([]);
              setKey("");
            } catch (e) {
              if (!reach.caught(e, clearIt)) setError(API.explain(e));
            } finally {
              setBusy(false);
            }
          }}
        />
      )}
    </Screen>
  );
}

/* Locking a deck is set aside for now: a deck that was locked is shown
   and treated as open, and the flag itself is left where it is stored. */
const MODULE_LOCKS = false;
function unlockedModules(ds: Module[]): Module[] {
  return (ds || []).map((d) => (d.locked ? { ...d, locked: false } : d));
}

/* A range of a language's numbers as it stands in a deck's card list: not
   a card, but one entry the way the pronouns are one, marked as a word set.
   (`builtin` is the key's old name, kept: it is only ever read here.) */
type NumberPart = {
  id: string;
  part: string;
  /** Its full name, for a sentence about it: "Numbers · 0 to 9". */
  label: string;
  builtin: "numbers";
  /* As the entry shows itself among a deck's cards (0.758, the owner's
     word set card): a short name in the card's own place, its first few
     words where a card has its word, whether its words are still to be
     written, and what a tap opens. */
  name?: string;
  words?: string | null;
  waiting?: boolean;
  open?: () => void;
};
function isNumberPart(x: any): x is NumberPart {
  return !!x && typeof x === "object" && x.builtin === "numbers";
}

/*
 * A word set (0.569): a list every language has — its numbers and its
 * pronouns so far, months and days of the week to come — that the app knows
 * the shape of, the teacher writes once for the language, and a deck takes
 * as a whole (or, for numbers, a range at a time). Called "built-in" before
 * 0.569, which said the app supplied the words; it supplies only the list.
 *
 * One description of each, so the Word sets screen, a deck and the picker
 * that adds sets to a deck all say the same thing about it: how much of it
 * is written, counted in its own unit, and how many decks hold it.
 */
type WordSet = {
  kind: "numbers" | "pronouns" | "endings";
  lang: LangId;
  name: string;
  written: number;
  total: number;
  /** How much is written, in its own words where a count says nothing: the
      people are as many as the teacher wrote (0.925). */
  said?: string;
  /** What `written` and `total` count: "part" for numbers, "pronoun". */
  unit: string;
  decks: number;
  open: () => void;
};
/** "9 of 12 ranges written · in 2 decks", as a word set's tile says it. */
const peopleSaid = (n: number): string => (n ? `${n} written` : "Not started");
function wordSetLine(s: WordSet): string {
  /* "Not started" rather than "0 of 11 written" (0.732, the owner's 7a). */
  const done = s.said ? s.said : s.written === s.total
    ? `All ${plural(s.total, s.unit)} written`
    : s.written === 0
    ? "Not started"
    : `${s.written} of ${plural(s.total, s.unit)} written`;
  return `${done} · ${s.decks ? `in ${plural(s.decks, "module")}` : "not in a module yet"}`;
}
/* A row that opens something, drawn as a deck's tile is: a real button, so
   it answers a keyboard and a screen reader the way a tap does. */
function OpenRow({ title, meta, onOpen, label, icon }: { title: Node; meta?: Node; onOpen: () => void; label?: string;
  /** A picture ahead of the words: each kind on the New module panel (0.733). */
  icon?: string }) {
  return (
    <button type="button" className={`at-deckcard at-openrow${icon ? " withicon" : ""}`} data-open="" onClick={onOpen} aria-label={label}>
      <span className="at-deckrow2">
        {icon ? <span className="at-kindicon" aria-hidden="true"><Icon name={icon} size={22} /></span> : null}
        <span className="at-deckmain">
          <span className="at-decktitle">{title}</span>
          {meta ? <span className="at-deckmeta">{meta}</span> : null}
        </span>
      </span>
    </button>
  );
}

/* A padlock ahead of a deck's small print, where the deck is locked. */
function LockMark({ locked }: { locked?: boolean }) {
  if (!locked) return null;
  return (
    <span className="at-lockmark" title="Locked" aria-label="Locked" role="img">
      <Icon name="lock" size={12} />{" "}
    </span>
  );
}

/* Why a locked deck was not deleted, and how to delete it. */
function lockedDeleteNote(titles: string[]): string {
  const names = titles.map((t) => `"${t}"`).join(", ");
  return titles.length === 1
    ? `${names} is locked. Unlock it in its settings to delete it.`
    : `${names} are locked. Unlock them in their settings to delete them.`;
}


/* ------------------------------------------------------------------
   Naming a deck

   Same shape as the card editor — full screen, back at the top left, save
   at the top right — so the two feel like one app rather than two.
   ------------------------------------------------------------------ */

/*
 * A new deck: the deck's own screen as it is while being edited — the cross
 * that cancels where the back arrow is, Save on the right, and "This deck"
 * asking for what a deck needs before it exists. Everything else about a
 * deck (its courses, its lock, what it holds) is on the deck's screen once
 * it is saved, as a card's exercises wait for the card to be saved.
 */
/* The three kinds a new module can be (0.633), fixed once it is made.
   Chosen first, on a sheet, from New module and from To do's Create a
   module (0.722, as before 0.710). A unit can also be made from a
   course's path. */
type NewKind = "deck" | "unit" | "set";
/* Worded by the owner (0.733): what really tells a deck from a unit is
   that a deck stands alone and a unit builds on the ones before it.
   Sharing between courses is not it (a unit can be on several paths), so
   neither says so. */
const NEW_KINDS: { kind: NewKind; title: string; meta: string; icon: string }[] = [
  { kind: "deck", title: "Deck", icon: "cards", meta: "Cards on one topic, independent of your other decks." },
  { kind: "unit", title: "Unit", icon: "path", meta: "One lesson on a course's path. Each unit builds on the ones before it, so students do them in order." },
  { kind: "set", title: "Personal set", icon: "person", meta: "For words that are different for each student, like My family. Students answer about your pictures once, then practise their own words." },
];

function NewModule({
  choices,
  mustAsk,
  initialLang,
  busy,
  onSave,
  onClose,
  kind = "deck",
  courses = [],
  initialCourse = "",
}: {
  choices: Record<LangId, Lang>;
  mustAsk?: boolean;
  initialLang?: LangId;
  busy?: boolean;
  /** `courseId` for a unit, which goes at the end of that course's path. */
  onSave: (title: string, lang: LangId, courseId: string) => void;
  onClose: () => void;
  kind?: NewKind;
  /** The courses a unit can be made in. */
  courses?: { id: string; title: string }[];
  /** The course a unit starts in: the one To do's Create a module was for. */
  initialCourse?: string;
}) {
  const [title, setTitle] = useState("");
  const [lang, setLang] = useState(initialLang || "");
  const [courseId, setCourseId] = useState(
    initialCourse && courses.some((c) => c.id === initialCourse) ? initialCourse : courses.length === 1 ? courses[0].id : ""
  );
  const [discarding, setDiscarding] = useState(false);
  const snack = useSnackbar();
  const unit = kind === "unit";
  /* A unit's language is its course's. */
  const asksLang = !!mustAsk && !unit;
  const canSave = title.trim() && (!asksLang || lang) && (!unit || courseId);
  const changed = !!title.trim() || (asksLang && !!lang) || (unit && !!courseId && courses.length > 1);
  const noun = unit ? "unit" : kind === "set" ? "personal set" : "deck";

  return (
    <>
    <Screen
      title={`Create ${noun}`}
      onBack={() => (changed ? setDiscarding(true) : onClose())}
      backIcon="close"
      backLabel="Cancel"
      /* Save floats in the bottom corner, as on every screen that is
         written and saved — see ScreenFab. */
      fab={{
        icon: "save",
        label: "Save",
        off: !canSave,
        busy: !!busy,
        onClick: () => {
          if (busy) return;
          if (!canSave) snack("Some required fields are missing. They're marked with *.", "warn");
          else onSave(title.trim(), lang, courseId);
        },
      }}
      className="cardform"
    >
      <div className="at-formblock">
        <div className="at-formhead">
          <span className="at-formnum">{unit ? "This unit" : kind === "set" ? "This personal set" : "This deck"}</span>
        </div>
        <Field label={<>{unit ? "Unit name" : kind === "set" ? "Personal set name" : "Deck name"}<span className="at-reqstar" aria-hidden="true" /></>}>
          <input
            className="at-input"
            placeholder="e.g. Week 3 · Verbs"
            value={title}
            autoFocus
            onChange={(e) => setTitle(e.target.value)}
          />
        </Field>

        {unit && (
          courses.length ? (
            <RadioGroup
              label="Course"
              name="new-unit-course"
              lede="The unit goes at the end of this course's path, as a draft."
              value={courseId || null}
              onChange={setCourseId}
              options={courses.map((c) => ({ value: c.id, label: c.title }))}
            />
          ) : (
            <Help>A unit belongs to a course's path, and you teach no course yet.</Help>
          )
        )}

        {asksLang && (
          <LanguageRadio
            languages={choices}
            value={lang}
            onChange={setLang}
            label="Language"
            lede="A module holds cards in one language, and this sets the script and keyboard its cards are written with."
          />
        )}

        {asksLang && !lang && <Help>Choose the language it holds.</Help>}
        <Help className="at-mt3">
          {unit
            ? "Save the unit to add its words and sentences."
            : kind === "set"
            ? "Save the set to add its pictures. Once it is in a course, choose the decks its words come from on its screen."
            : "Save the deck to add cards to it and share it with a course."}
        </Help>
      </div>
    </Screen>
    {discarding && (
      <ConfirmModal
        title={`Discard this ${noun}?`}
        body={<p>Nothing has been saved yet.</p>}
        confirmLabel="Discard"
        onCancel={() => setDiscarding(false)}
        onConfirm={() => {
          setDiscarding(false);
          onClose();
        }}
      />
    )}
    </>
  );
}

/* What can be changed about a saved deck, held while it is being edited:
   nothing reaches the server until Save, as on a card. */
type ModuleDraft = { title: string; locked: boolean; courses: string[]; parts: string[]; pronouns: string[] };

const sameSet = (a: string[], b: string[]) => a.length === b.length && a.every((x) => b.includes(x));
const sameDraft = (a: ModuleDraft, b: ModuleDraft) =>
  a.title.trim() === b.title.trim() && a.locked === b.locked &&
  sameSet(a.courses, b.courses) && sameSet(a.parts, b.parts) && sameSet(a.pronouns, b.pronouns);

/*
 * How much of a deck can already be practiced in context.
 *
 * A phrase the teacher recorded that contains a word the teacher also
 * teaches is a context for that word — the one kind of variety this app can
 * offer without inventing content. This counts how much of that is sitting
 * in a deck already, so the question "is it worth building the exercises
 * that would use it?" is answered from real material instead of a guess.
 *
 * Read-only. It writes nothing and suggests nothing; the whole job is the
 * number at the top.
 */
/* ------------------------------------------------------------------
   Trying an exercise

   A teacher writing cards cannot see what a student is actually asked.
   Everything about that is one screen away in another space, and the one
   thing they most want to know — does this card work, and what does it
   look like when it does — was unanswerable without signing in as
   somebody's student.

   So: every exercise this card could be asked, one button each, at the
   foot of the card. Pressing one runs that question, for real, through
   the same screen a student sees; the ones the card cannot do are here
   too, out of reach and saying what they are waiting for.

   Nothing is recorded. The card being tried is the teacher's own
   material, turned into the shape a question is asked of and handed over
   for one question — not a card this device is learning, and not a card
   with progress to move.
   ------------------------------------------------------------------ */

/**
 * @param props  `back` travels with the plan and comes home again: where the
 *   teacher was standing when they pressed it, so answering the question
 *   puts them back there rather than at the front of the space.
 */
function TryExercises({ card, cards, lang, onTry, back }: {
  card: Card;
  cards: Card[];
  lang?: Lang;
  onTry?: (plan: { items: any[], exercise: any, back: any }) => void;
  back?: any;
}) {
  /*
   * The teacher's material in the shape a question is asked of.
   *
   * All of it, not just this card: a question about a word may need the
   * phrases that word turns up in, and a conversation needs its own
   * lines. One language at a time, because finding a word inside a phrase
   * is a language's own rule.
   */
  const material = useMemo(() => {
    if (!lang) return [];
    return (cards || [])
      .filter((c) => (c.lang || "") === lang.id)
      .map((c) => cardToItem(c, "", "", "", freshStates));
  }, [cards, lang]);

  const contexts = useMemo(
    () => (lang ? buildContextIndex(material, lang) : new Map()),
    [material, lang]
  );
  const scenes = useMemo(() => buildDialogIndex(material), [material]);
  /* What this teacher's own cards offer each variable, so the list says
     "Needs a card that fills {{name}}" rather than greying an exercise out
     for a reason nobody can see. Their whole library, not one deck: a value
     is borrowed by whichever phrase has a hole of its name. */
  const values = useMemo(
    /* Through the one door three screens ask this at — see fillersFor,
       which knows that {{word}} is filled by any word in the language with
       nothing written on it, which forms a card lends, and which tenses
       the frame has narrowed its blanks to. This was that question written
       out a second time, which is two answers to it waiting to disagree. */
    () => (unit: Form) => fillersFor(unit, material, lang),
    [material, lang]
  );

  const mine = material.find((i) => i.id === localIdFor(card.id));
  const offers = useMemo(() => {
    if (!mine || !lang) return [];
    return offersFor({
      units: unitsOf(mine).map((u) => ({ ...u, scene: scenes.get(u.unit.id) || null })),
      lang,
      card: mine,
      contextsFor: (unit) => contexts.get(unit.id) || [],
      valuesFor: values,
      /* How many other cards could stand beside it in a matching grid —
         the one thing a card cannot answer about itself. A card with a
         variable in it is not one of them: a grid pairs words, and a frame
         with a hole in it is not a word. Nor one of another shape: a
         phrase among single words gives itself away (see answerShape). */
      matesFor: (unit) => {
        const shape = answerShape(mine, unit, lang);
        return material.filter(
          (c) => !isDialog(c) && leadOf(c).ar && leadOf(c).en && !hasSlots(c) && c.drill !== false &&
            answerShape(c, leadOf(c), lang) === shape
        ).length - 1;
      },
      /* And how many have a picture, which is what "Listen → picture"
         draws its wrong answers from. */
      picturedFor: (unit) =>
        material.filter(
          (c) => !isDialog(c) && !hasSlots(c) && c.drill !== false &&
            formsOf(c).some((f: any) => f.ar && Array.isArray(f.images) && f.images.length)
        ).length - (Array.isArray(unit.images) && unit.images.length ? 1 : 0),
      /* And how many have a recording and could stand in a grid, which is
         the company the grid of recordings needs. */
      heardFor: (unit) =>
        material.filter(
          (c) => !isDialog(c) && !hasSlots(c) && c.drill !== false &&
            formsOf(c).some((f: any) => f.ar && (f.recs || []).length)
        ).length - ((unit.recs || []).length ? 1 : 0),
    });
  }, [mine, lang, contexts, scenes, values, material]);

  if (!offers.length) return null;

  /* Grouped by the level each stands on, lowest first: the order a student
     meets them in. */
  const levels = [...new Set(offers.map((o) => levelOf(o.type)))].sort((a, b) => a - b);

  const tryButton = (offer: (typeof offers)[number]) => (
    <button
      type="button"
      key={offer.type}
      className={`at-try${offer.ready ? "" : " out"}`}
      disabled={!offer.ready || !onTry || !mine}
      aria-label={
        offer.ready ? `Try ${offer.label}` : `${offer.label} — needs ${offer.missing.join(" and ")}`
      }
      onClick={() => {
        if (!onTry || !mine) return;
        /* Which phrase the gap-fill stands the word in. The first
           one here rather than the rotation a learner gets: a
           teacher is looking at one question, not meeting a word
           for the fourth time. */
        const ctx = (contexts.get(offer.unit.id) || [])[0];
        onTry({
          items: material,
          exercise: {
            id: mine.id,
            subId: offer.subId,
            type: offer.type,
            ...(ctx ? { ctx: ctx.id } : null),
          },
          back: back || { cardId: card.id },
        });
      }}
    >
      <span className="at-tryname">{offer.label}</span>
      <span className="at-trywhy">
        {offer.ready ? "Try it" : `Needs ${offer.missing.join(" and ")}`}
      </span>
    </button>
  );

  /* A section of the card like the ones above it, so it reads as part of
     the card rather than something hung underneath. Trying one records
     nothing: this is the teacher's material, not a card anybody here is
     learning. */
  return (
    <div className="at-formblock">
      <div className="at-formhead">
        <span className="at-formnum">Exercises</span>
        <span className="at-formrole">What a student is asked on this card. Trying one records nothing.</span>
      </div>
      {levels.map((level) => (
        <div key={level} className="at-trylevel">
          <p className="at-label">{LEVEL_NAME[level] || `Level ${level}`}</p>
          <div className="at-trylist">
            {offers.filter((o) => levelOf(o.type) === level).map(tryButton)}
          </div>
        </div>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------
   More than one meaning on a card

   One card per meaning is the rule — each meaning learnt, scheduled and
   put in decks on its own — and a card written before it, or by habit,
   may hold two: "cactus / patience". Only the teacher can say whether
   those are two meanings or two ways of saying one (big, large), so each
   card is a question with two answers. Split makes one card per meaning,
   in the same decks, and a student who had the card starts each of them
   where it stood. Keep says the meanings are learnt together, and the
   card is not asked about again.
   ------------------------------------------------------------------ */
function MeaningSplits({ cards, busy, langOf, onSplit, onKeep, onClose }: {
  cards: Card[];
  busy?: boolean;
  langOf: (card: Card) => Lang | undefined;
  onSplit: (card: Card) => void;
  onKeep: (card: Card) => void;
  onClose: () => void;
}) {
  /* After a decision the card goes from the list, and the button pressed
     with it, so a keyboard or a screen reader would be left at the top of
     the page. Its place in the list is remembered, and once the list has
     settled the card now in that place takes the focus: the next one to
     decide (0.763, the owner's 7a). */
  const [list, setList] = useState<HTMLUListElement | null>(null);
  const [left, setLeft] = useState<HTMLParagraphElement | null>(null);
  const decidedAt = useRef<number | null>(null);
  useEffect(() => {
    const at = decidedAt.current;
    if (at === null || busy) return;
    decidedAt.current = null;
    const next = list ? list.querySelectorAll<HTMLButtonElement>("li > .at-meaningacts > button")[Math.min(at, cards.length - 1) * 2] : null;
    if (next) next.focus();
    else if (left) left.focus();
  }, [cards, busy, list, left]);
  const decide = (at: number, then: () => void) => {
    decidedAt.current = at;
    then();
  };
  return (
    <Screen title="More than one meaning" onBack={onClose}>
      {/* Two lines, one per answer, rather than a paragraph to read before
          the first card (0.763, the owner's 5a). */}
      <p className="at-hint at-meaninghelp">
        <span><b>Split</b> if they are different meanings: one card each, in the same modules, and students keep their progress.</span>
        <span><b>Keep</b> if they are two ways of saying the same thing.</span>
      </p>
      {cards.length ? (
        <ul className="at-meaninglist" ref={setList}>
          {cards.map((c, i) => {
            const lang = langOf(c);
            const n = meaningsOnCard(c).length;
            return (
              /* One box per card, the word and its two buttons inside it, so
                 which word a button acts on is never in doubt (0.763, the
                 owner's 2a). The word in its own letters and size (3a); the
                 buttons at full height (4a); each button names its word to a
                 screen reader, read in the word's own language (7a). */
              <li key={c.id}>
                <div className="at-meaningword" id={`meaning-${c.id}`}>
                  <b lang={c.lang || (lang && lang.id) || undefined} dir={(lang && lang.direction) || "auto"}
                    style={lang ? { fontFamily: lang.fontStack, ...scriptVars(lang) } : undefined}>
                    {leadOf(c).ar}
                  </b>
                  <span>{meaningsOnCard(c).join(" · ")}</span>
                </div>
                <div className="at-row at-meaningacts">
                  <Button variant="primary" disabled={busy} id={`split-${c.id}`}
                    aria-labelledby={`split-${c.id} meaning-${c.id}`}
                    onClick={() => decide(i, () => onSplit(c))}>
                    Split into {n} cards
                  </Button>
                  <Button variant="ghost" disabled={busy} id={`keep-${c.id}`}
                    aria-labelledby={`keep-${c.id} meaning-${c.id}`}
                    onClick={() => decide(i, () => onKeep(c))}>
                    Keep as one card
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="at-hint" tabIndex={-1} ref={setLeft}>Nothing left to look at.</p>
      )}
    </Screen>
  );
}

/* ------------------------------------------------------------------
   In context

   What a teacher's own material already says about itself, as three lists
   and one number. Everything here is a proposal: the matcher behind it is
   a good guesser and an occasional liar, so every row ends in a decision
   somebody makes rather than a change the app made.

   It exists because the link between a phrase and the words inside it is
   written once, by hand, at the moment the phrase is written — so a phrase
   written in week one knows nothing about a word added in week three, and
   the share of a deck that can be taught in context falls quietly as the
   deck grows. This is the screen that stops that happening, by being the
   one place that reads all of the material at once.
   ------------------------------------------------------------------ */

function InContext({ cards, languages, langOfCard, busy, onLink, onAddWord, onOpenCard }: {
  cards: Card[];
  languages: Record<string, Lang>;
  langOfCard: (card: Card) => Lang | undefined;
  busy?: boolean;
  onLink: (card: Card, word: { id: string, ar: string, en: string }, line: number | null) => void;
  onAddWord: (text: string, lang: Lang) => void;
  onOpenCard: (id: string) => void;
}) {
  const ids = Object.keys(languages);
  const [langId, setLangId] = useState(ids[0] || "");
  const lang = languages[langId] || languages[ids[0]];
  /* Rows a teacher has dealt with this sitting. The report is rebuilt from
     the cards as they arrive back, but a save is a round trip and a row
     that sits there looking undone in the meantime invites a second tap. */
  const [done, setDone] = useState<string[]>([]);

  /* One language at a time, because finding a word inside a phrase is a
     language's own rule and running Arabic's over Vietnamese cards would
     pair words that have nothing to do with each other. */
  const mine = useMemo(
    () => cards.filter((c) => (langOfCard(c) || {}).id === (lang || {}).id),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [cards, lang && lang.id]
  );
  const report = useMemo(() => linkReport(mine, lang), [mine, lang]);

  if (!lang || !report.supported) {
    return (
      <div className="at-panel">
        <p className="at-eyebrow">In context</p>
        <Help>
          {(lang || {}).name || "This language"} does not describe how to find a word inside a
          phrase, so nothing here can be measured yet.
        </Help>
      </div>
    );
  }

  const { toConfirm, bare, missing, coverage } = report;
  const waiting = toConfirm.filter((p) => !done.includes(`${p.container.id}:${p.word.id}`));
  const byId = new Map(cards.map((c) => [c.id, c]));

  return (
    <>
      {/* Which language, before anything it decides. Finding a word inside
          a phrase is a language's own rule, so every number and every
          suggestion below is about one language — and being told them
          before being asked which is being told about the wrong ones. */}
      {ids.length > 1 && (
        <div className="at-panel">
          <LanguageRadio
            languages={languages}
            value={langId}
            onChange={setLangId}
            label="Which language"
          />
        </div>
      )}

      <div className="at-panel">
        <p className="at-eyebrow">In context</p>
        <Lede>
          {coverage && coverage.words
            ? `${coverage.covered} of ${plural(coverage.words, "word")} you teach turn up in a phrase a student can practise them inside.`
            : "Nothing here yet — write a word and a phrase that uses it, and this is where the two find each other."}
        </Lede>
        <Help>
          A word met inside a sentence somebody wrote is worth several met
          alone. Everything below is a suggestion read out of your own
          material: the app finds them and you decide, because finding a
          word inside another word is a guess that is occasionally wrong.
        </Help>
      </div>

      {/* Each of the three is a tile of its own: they are three different
          jobs — a tap, a card to write, a phrase to write — and a teacher
          reading them is choosing between them rather than reading down a
          page. */}
      <div className="at-panel">
        <p className="at-eyebrow">{`Links to confirm${waiting.length ? ` · ${waiting.length}` : ""}`}</p>
        {waiting.length === 0 ? (
          <Help>
            Nothing waiting. Every phrase that contains a word you teach says
            so.
          </Help>
        ) : (
          <>
            <Help>
              These phrases contain a word you teach and do not say so, so the
              word is never practised inside them. One tap each.
            </Help>
            <div className="at-findlist">
              {waiting.slice(0, 40).map((pair) => (
                <div className="at-findrow" key={`${pair.container.id}:${pair.word.id}`}>
                  <div className="at-findbody">
                    {/* The word runs in its own direction and the gloss
                        beside it runs in the page's. A line that switches
                        direction halfway reorders itself, which put the
                        English first on every right-to-left word. */}
                    <p className="at-findword">
                      <span lang={lang.id} dir={lang.direction}
                        style={{ fontFamily: lang.fontStack, ...scriptVars(lang) }}>
                        {pair.word.ar}
                      </span>
                      <span className="at-findgloss">{asMeaning(pair.word.en)}</span>
                    </p>
                    {/* A turn says whose it is. Without the name it reads
                        as a phrase from nowhere, and a teacher deciding
                        whether a word really sits in it wants to know it
                        came out of a conversation. */}
                    {pair.container.who ? (
                      <p className="at-findwho">{pair.container.who} says</p>
                    ) : null}
                    <button
                      type="button"
                      className="at-findphrase"
                      lang={lang.id}
                      dir={lang.direction}
                      style={{ fontFamily: lang.fontStack, ...scriptVars(lang) }}
                      onClick={() => onOpenCard(pair.container.cardId)}
                    >
                      {pair.container.ar}
                    </button>
                  </div>
                  <Button
                    size="sm"
                    disabled={busy}
                    icon="check"
                    onClick={() => {
                      setDone((x) => x.concat([`${pair.container.id}:${pair.word.id}`]));
                      const card = byId.get(pair.container.cardId);
                      if (card) onLink(card, pair.word, pair.container.line);
                    }}
                  >
                    It does
                  </Button>
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      <div className="at-panel">
        <p className="at-eyebrow">{`Words worth a card${missing.length ? ` · ${missing.length}` : ""}`}</p>
        {missing.length === 0 ? (
          <Help>
            Every word your phrases use has a card of its own.
          </Help>
        ) : (
          <>
            <Help>
              Words your own phrases keep using that nothing teaches, most used
              first. What is offered is the form it appears in — the first line
              of a card you finish.
            </Help>
            <div className="at-findlist">
              {missing.slice(0, 30).map((word) => (
                <div className="at-findrow" key={word.text}>
                  <div className="at-findbody">
                    <p className="at-findword">
                      <span lang={lang.id} dir={lang.direction}
                        style={{ fontFamily: lang.fontStack, ...scriptVars(lang) }}>
                        {word.text}
                      </span>
                      <span className="at-findgloss">in {plural(word.count, "phrase")}</span>
                      {word.forms.length > 1 && (
                        <span className="at-findgloss" lang={lang.id} dir={lang.direction}>
                          {/* Separated the way the app separates
                              everything, rather than with the punctuation
                              of whichever language this happens to be. */}
                          · also {word.forms.filter((f) => f !== word.text).join(" · ")}
                        </span>
                      )}
                    </p>
                    <button
                      type="button"
                      className="at-findphrase"
                      lang={lang.id}
                      dir={lang.direction}
                      style={{ fontFamily: lang.fontStack, ...scriptVars(lang) }}
                      onClick={() => onOpenCard(word.examples[0].cardId)}
                    >
                      {word.examples[0].ar}
                    </button>
                  </div>
                  <Button size="sm" icon="add" disabled={busy} onClick={() => onAddWord(word.text, lang)}>
                    Add it
                  </Button>
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      <div className="at-panel">
        <p className="at-eyebrow">{`Words in no phrase${bare.length ? ` · ${bare.length}` : ""}`}</p>
        {bare.length === 0 ? (
          <Help>Every word you teach turns up somewhere.</Help>
        ) : (
          <>
            <Help>
              These have a card and nothing to practise them inside. A phrase
              using one of them is the most useful card you could write next.
            </Help>
            <div className="at-tags">
              {bare.slice(0, 60).map((word) => (
                <button
                  type="button"
                  className="at-tag pick"
                  key={word.id}
                  lang={lang.id}
                  dir={lang.direction}
                  onClick={() => onOpenCard(word.id)}
                >
                  {word.ar}
                </button>
              ))}
            </div>
          </>
        )}
      </div>
    </>
  );
}

/*
 * `lang` is as much of a pack as there is, not a whole one: the first
 * thing this does is say so when the language describes no way to find a
 * word inside a phrase, and a prop typed `Lang` would make that branch
 * unreachable — which is the opposite of the point.
 */
/* ------------------------------------------------------------------
   Deck quality

   How well a deck is built to be learnt from, out of 100 — see
   module-quality.ts for what is counted. On each deck in the list as a
   number in its colour, and on the deck's own page with the few changes
   that would raise it most, folded away until asked for.
   ------------------------------------------------------------------ */


/* ------------------------------------------------------------------
   A course's Modules (0.740, the owner's choice)

   One list of everything a course teaches, as rows of one kind: its units
   first, "studied in order", each with Publish while it is a draft, small
   arrows to move it and three dots for the rest; then its decks and
   personal sets, "studied in any order", each with three dots. The labels
   say the one difference between the two groups a teacher has to know.
   Publish is on the row because an unpublished unit is one no student
   sees, and nothing else has to be cleared first: the checklist was
   withdrawn in the same release.
   ------------------------------------------------------------------ */

/* Material's line of explanation over each list shows while the list is
   shorter than this (0.740, the owner's choice). */
const EXPLAIN_UNDER = 5;

/* How many cards a module holds, as its tile says it. */
const heldIn = (m: Module): number => (typeof m.cardCount === "number" ? m.cardCount : (m.cardIds || []).length);

/*
 * A panel of things to add, each a row that says what tapping it does:
 * "Add", or "Added" for one already in (tapping takes it out again).
 * Stays open while several are picked; a row being saved says so and
 * waits. The course's "+ Add a deck" and a unit's course picker (0.740).
 */
function AddSheet({ title, lede, rows, none, find, create, onToggle, onClose }: {
  title: string;
  lede?: string;
  rows: { id: string; title: string; meta?: string; on: boolean; saving?: "add" | "drop";
    /** Listed, but nothing to add yet: its line says why. */ disabled?: boolean }[];
  /** Said where there is nothing to list. */
  none?: string;
  /** A search box over the list, with this placeholder. */
  find?: string;
  /** A first row that makes a new one: closes the panel and hands over. */
  create?: { label: string; onCreate: () => void };
  onToggle: (id: string, on: boolean) => void;
  onClose: () => void;
}) {
  const [q, setQ] = useState("");
  const wanted = q.trim().toLowerCase();
  const listed = wanted ? rows.filter((r) => r.title.toLowerCase().includes(wanted)) : rows;
  return (
    <PickSheet title={title} lede={lede} className="at-decksheet" onClose={onClose}>
      {find && rows.length > 0 && (
        <SearchBox boxClassName="at-mb3" placeholder={find} aria-label={find} value={q} dir="auto" onChange={setQ} />
      )}
      <div className="at-deckpicks">
        {create && (
          <button className="at-deckpick new" onClick={() => { onClose(); create.onCreate(); }}>
            <Icon name="add" size={18} />
            <span className="at-tickbody"><b>{create.label}</b></span>
          </button>
        )}
        {!rows.length && none ? <Help>{none}</Help> : null}
        {wanted && rows.length > 0 && !listed.length && <Help>Nothing matches that.</Help>}
        {listed.map((r) => (
          <button
            className={`at-deckpick${r.on ? " on" : ""}${r.saving ? " saving" : ""}`}
            key={r.id}
            aria-pressed={r.on}
            aria-busy={r.saving ? true : undefined}
            disabled={!!r.saving || !!r.disabled}
            onClick={() => !r.saving && !r.disabled && onToggle(r.id, r.on)}
          >
            <span className="at-tickbody">
              <b>{r.title}</b>
              {r.meta ? <i>{r.meta}</i> : null}
            </span>
            <span className="at-deckmark">
              {r.saving ? (
                <span className="at-decksaving" role="status">
                  <span className="at-spin" aria-hidden="true" />
                  {r.saving === "add" ? "Adding…" : "Removing…"}
                </span>
              ) : r.disabled ? "" : r.on ? "Added" : "Add"}
            </span>
          </button>
        ))}
      </div>
    </PickSheet>
  );
}

/**
 * Move units (0.750, the owner's 1a, 2a, 3b, 7a): the course's units on
 * slim lines with arrows. Nothing is saved as the arrows are tapped; Apply
 * sends the whole order at once, Cancel leaves it as it was, and leaving by
 * the cross with moves made asks first.
 */
function MoveUnits({ units, startId, busy, error, onApply, onClose }: {
  /** In path order. */
  units: Module[];
  /** The unit whose Move unit was tapped: highlighted, and scrolled to. */
  startId: string;
  busy?: boolean;
  error?: string;
  onApply: (order: string[]) => void;
  onClose: () => void;
}) {
  const [order, setOrder] = useState<string[]>(() => units.map((u) => u.id));
  const [asking, setAsking] = useState(false);
  const changed = order.join() !== units.map((u) => u.id).join();
  const titleOf = (id: string) => (units.find((u) => u.id === id) || { title: "" }).title;
  const swap = (i: number, j: number) => setOrder((now) => {
    const next = now.slice();
    [next[i], next[j]] = [next[j], next[i]];
    return next;
  });
  /* In state rather than a ref: a Screen draws once in place and again at
     the app's root, and only the second stays on the page. Each is a new
     element, so this runs for each, and the last is the one that counts;
     the row keeps its element as it moves, so it runs at no other time.
     A frame later, since the Screen puts its own scroll back to the top as
     it mounts, after this effect. */
  const [startRow, setStartRow] = useState<HTMLDivElement | null>(null);
  useEffect(() => {
    if (!startRow) return undefined;
    const frame = requestAnimationFrame(() => {
      if (startRow.isConnected && typeof startRow.scrollIntoView === "function") startRow.scrollIntoView({ block: "center" });
    });
    return () => cancelAnimationFrame(frame);
  }, [startRow]);
  return (
    <Screen
      title="Move units"
      className="at-movescreen"
      backIcon="close"
      backLabel="Close"
      onBack={() => (changed ? setAsking(true) : onClose())}
      footer={
        <div className="at-row">
          <Button onClick={onClose} disabled={busy}>Cancel</Button>
          <Button variant="primary" disabled={busy || !changed} onClick={() => onApply(order)}>Apply</Button>
        </div>
      }
    >
      <Notice kind="error">{error}</Notice>
      <p className="at-hint">Students study units in this order.</p>
      <div className="at-movelist" data-el="move-units">
        {order.map((id, i) => {
          const title = titleOf(id);
          return (
            <div className={"at-moverow" + (id === startId ? " on" : "")} data-el="move-unit" key={id}
              ref={id === startId ? setStartRow : undefined}>
              <span className="at-movenum">{i + 1}</span>
              <span className="at-movetitle">{title}</span>
              <IconButton icon="chevronUp" label={"Move " + title + " up"} disabled={busy || i === 0} onClick={() => swap(i, i - 1)} />
              <IconButton icon="chevronDown" label={"Move " + title + " down"} disabled={busy || i === order.length - 1} onClick={() => swap(i, i + 1)} />
            </div>
          );
        })}
      </div>
      {asking && (
        <ConfirmModal
          title="Apply the new order?"
          body="You moved units but have not applied the change."
          confirmLabel="Apply"
          danger={false}
          onConfirm={() => { setAsking(false); onApply(order); }}
          altLabel="Discard"
          onAlt={() => { setAsking(false); onClose(); }}
          onCancel={() => setAsking(false)}
        />
      )}
    </Screen>
  );
}

function CourseModules({ course, units, decks, spareUnits, deckChoices, othersOf, busy, saving, onOpen, onCreateUnit, onPublish, onEmptyPublish, onStartMove, onOpenForClass, onRemove, onDelete, onToggle, onCreateDeck, onAddCards }: {
  course: Course;
  /** The course's units in path order, drafts included. */
  units: Module[];
  /** Its decks and personal sets. */
  decks: Module[];
  /** The teacher's units not in this course, to add. */
  spareUnits: Module[];
  /** Every deck and personal set that could be in it, for "+ Add a deck". */
  deckChoices: Module[];
  /** How many other courses hold a unit. */
  othersOf: (unitId: string) => number;
  busy?: boolean;
  saving: Record<string, "add" | "drop">;
  onOpen: (id: string) => void;
  onCreateUnit: (title: string) => void;
  onPublish: (unitId: string) => void;
  /** Publish pressed on a unit with nothing in it. */
  onEmptyPublish: () => void;
  /** Move unit in a unit's three dots: opens Move units on it (0.750). */
  onStartMove: (unitId: string) => void;
  onOpenForClass: (unitId: string, open: boolean) => void;
  onRemove: (id: string) => void;
  onDelete: (unitId: string) => void;
  /** Puts a unit or deck in the course, or takes it out (on: it is in). */
  onToggle: (id: string, on: boolean) => void;
  /** A deck named here: made in the course's language and put in it. */
  onCreateDeck: (title: string) => void;
  /** Add cards (0.786): a new deck's worth, while the course holds nothing. */
  onAddCards?: () => void;
}) {
  /* A new unit or deck being named: one box for both (0.748, the owner's
     3a, 4a, 5a), so making either looks and goes the same way. */
  const [naming, setNaming] = useState<{ kind: "unit" | "deck"; title: string } | null>(null);
  /* Open, the panel's units in the order they had when it opened, so a
     row does not jump away under the finger as it is added or taken out. */
  const [addingUnit, setAddingUnit] = useState<string[] | null>(null);
  const allUnits = units.concat(spareUnits);
  const unitRows = addingUnit
    ? allUnits.slice().sort((a, b) => {
      const at = (id: string) => { const i = addingUnit.indexOf(id); return i < 0 ? addingUnit.length : i; };
      return at(a.id) - at(b.id);
    })
    : [];
  const [addingDeck, setAddingDeck] = useState(false);
  const [deleting, setDeleting] = useState<Module | null>(null);
  const opened = new Set(course.opened || []);
  const inCourse = new Set(decks.map((d) => d.id));
  /* While the course holds nothing at all, each group says in a line what
     it is for (0.748, the owner's 1a). The dotted add buttons stay as
     they are once it is filled (2a): the screen keeps one shape throughout. */
  const fresh = !units.length && !decks.length;
  /* The controls at a row's right: a press on them is theirs alone, not
     the row's, which opens the module. */
  const hold = (e: React.SyntheticEvent) => e.stopPropagation();
  return (
    <>
      {/* The quickest start (0.786): a deck made and filled in one go. */}
      {fresh && onAddCards && (
        <div className="at-addstart" data-el="course-add-cards">
          <Button variant="primary" wide icon="add" disabled={busy} onClick={onAddCards}>Add cards</Button>
        </div>
      )}
      <p className="at-eyebrow at-modgroup">Units, studied in order</p>
      {fresh && <p className="at-hint at-modhint" data-el="course-units-hint">Students work through units one after another.</p>}
      <div className="at-decklist2" data-el="course-units">
        {units.map((u, i) => {
          const live = isLiveIn(course, u.id);
          const early = live && opened.has(u.id);
          const empty = heldIn(u) === 0 && !(u.parts || []).length;
          return (
            /* Since 0.741 (the owner's wish): no "Unit ·" on the line, which
               the heading above already says; the three dots in the row's
               top right corner. Since 0.750 the arrows are gone from the
               tile (Move unit in its dots opens Move units), so its foot
               holds Open to students alone, and only while it is not open. */
            <div key={u.id} data-el="path-unit" className="at-unitrow">
              <Tile
                title={`${i + 1} · ${u.title}`}
                /* "Open to students" rather than "Publish" (0.743, the owner's 1a):
                   a card's Publish is another thing. */
                meta={`${live ? "Open to students" : "Not open yet"}${early ? " · Opened early" : ""} · ${plural(heldIn(u), "card")}`}
                onOpen={() => onOpen(u.id)}
                footer={live ? undefined : (
                  <span className="at-unitfoot" onClick={hold}>
                    <Button size="sm" variant="primary" off={empty || undefined} disabled={busy}
                      onClick={() => (empty ? onEmptyPublish() : onPublish(u.id))}>Open to students</Button>
                  </span>
                )}
                actions={
                  <span className="at-unitacts" onClick={hold}>
                    <MoreMenu
                      bare
                      label={`More for ${u.title}`}
                      title={u.title}
                      items={[
                        units.length > 1 ? {
                          label: "Move unit",
                          note: "Change the order students study units in.",
                          icon: "sort",
                          onClick: () => onStartMove(u.id),
                        } : null,
                        live ? {
                          label: early ? "Stop opening it early" : "Open it early",
                          note: early ? "Students reach this unit in order again." : "Students can start this unit now, without finishing the earlier ones.",
                          icon: early ? "lock" : "unlock",
                          onClick: () => onOpenForClass(u.id, !early),
                        } : null,
                        { label: `Remove from ${course.title}`, note: "It stays in Material, and in any other course it is in.", icon: "folderRemove", onClick: () => onRemove(u.id) },
                        { label: "Delete this unit", note: "From every course, for good. You will be asked to confirm.", icon: "delete", danger: true, onClick: () => setDeleting(u) },
                      ]}
                    />
                  </span>
                }
              />
            </div>
          );
        })}
      </div>
      {/* With no unit to choose from, the panel would hold New unit alone:
          go straight to naming one (0.748, 3a). Likewise a deck (4a). */}
      <button type="button" className="at-deckadd at-addwide" disabled={busy}
        onClick={() => (allUnits.length ? setAddingUnit(allUnits.map((u) => u.id)) : setNaming({ kind: "unit", title: "" }))}>
        <Icon name="add" size={17} />
        Add a unit
      </button>

      <p className="at-eyebrow at-modgroup">Decks, studied in any order</p>
      {fresh && <p className="at-hint at-modhint" data-el="course-decks-hint">Students practise decks whenever they like.</p>}
      <div className="at-decklist2" data-el="course-decks">
        {decks.map((d) => (
          <div key={d.id} data-el="course-deck" className="at-unitrow">
            <Tile
              title={d.title}
              /* "Deck" is the heading's word; only a personal set, the one
                 thing here that is not a deck, says what it is (0.741). */
              meta={`${d.set ? "Personal set · " : ""}${plural(heldIn(d), "card")}`}
              onOpen={() => onOpen(d.id)}
              actions={
                <span className="at-unitacts" onClick={hold}>
                  <MoreMenu
                    bare
                    label={`More for ${d.title}`}
                    title={d.title}
                    items={[
                      { label: `Remove from ${course.title}`, note: "It stays in Material, and in any other course it is in.", icon: "folderRemove", onClick: () => onRemove(d.id) },
                    ]}
                  />
                </span>
              }
            />
          </div>
        ))}
      </div>
      <button type="button" className="at-deckadd at-addwide" disabled={busy}
        onClick={() => (deckChoices.length ? setAddingDeck(true) : setNaming({ kind: "deck", title: "" }))}>
        <Icon name="add" size={17} />
        Add a deck
      </button>

      {/* The same panel as Add a deck (0.749, the owner's 6a): every unit
          you have, Add or Added, searchable, open while several are added.
          Tapping Added takes one out, as the panel does wherever else it
          is used (a unit's Courses, any module picker). */}
      {addingUnit && (
        <AddSheet
          title="Add a unit"
          lede={`Choose the units ${course.title} teaches. They join the end of its path.`}
          find="Search units"
          create={{ label: "Create a new unit", onCreate: () => { setAddingUnit(null); setNaming({ kind: "unit", title: "" }); } }}
          rows={unitRows.map((u) => ({ id: u.id, title: u.title, meta: plural(heldIn(u), "card"), on: units.some((x) => x.id === u.id), saving: saving[u.id] }))}
          onToggle={onToggle}
          onClose={() => setAddingUnit(null)}
        />
      )}
      {addingDeck && (
        <AddSheet
          title="Add a deck"
          lede={`Choose the decks ${course.title} teaches. Students see them at their next check.`}
          find="Search decks"
          /* A deck, not "a module" with a kind to choose: this is Add a
             deck (0.748, 5a). Units are made from Add a unit. */
          create={{ label: "Create a new deck", onCreate: () => { setAddingDeck(false); setNaming({ kind: "deck", title: "" }); } }}
          rows={deckChoices.map((d) => ({ id: d.id, title: d.title, meta: moduleSize(d), on: inCourse.has(d.id), saving: saving[d.id] }))}
          none="You have no decks yet."
          onToggle={onToggle}
          onClose={() => setAddingDeck(false)}
        />
      )}
      {naming !== null && (
        <ConfirmModal
          title={naming.kind === "unit" ? "New unit" : "New deck"}
          danger={false}
          confirmLabel={naming.kind === "unit" ? "New unit" : "New deck"}
          busy={busy}
          body={
            <Field label={naming.kind === "unit" ? "Unit title" : "Deck title"}>
              <input className="at-input" autoFocus value={naming.title} onChange={(e) => setNaming({ ...naming, title: e.target.value })} />
            </Field>
          }
          onCancel={() => setNaming(null)}
          onConfirm={() => {
            const title = naming.title.trim();
            if (!title) return;
            setNaming(null);
            (naming.kind === "unit" ? onCreateUnit : onCreateDeck)(title);
          }}
        />
      )}
      {deleting && (
        <ConfirmModal
          title={`Delete ${deleting.title}?`}
          confirmLabel="Delete unit"
          confirmWord={deleting.title}
          busy={busy}
          body={
            <>
              <p>Its cards stay in your library. There is no undoing this.</p>
              {othersOf(deleting.id) > 0 ? <p>{deleteUnitLine(othersOf(deleting.id))}</p> : null}
            </>
          }
          onCancel={() => setDeleting(null)}
          onConfirm={() => {
            const id = deleting.id;
            setDeleting(null);
            onDelete(id);
          }}
        />
      )}
    </>
  );
}

/* What the score is made of, said under the Deck quality heading before
   the score rather than after it, as the card editor explains a section. */
const QUALITY_LEDE =
  "Words stick better when students meet them in sentences. Add sentences that use this module's words to raise the score.";

/* The picture beside each suggestion: what it asks you to go and add. */
const FIX_ICON: Record<string, string> = {
  words: "cards", sentences: "add", confirm: "check", unlinked: "edit", unknown: "search", both: "edit",
  starved: "edit", "starved-unknown": "edit",
  recordings: "mic", pictures: "image", pronunciation: "language", reviewed: "verify",
  repeats: "copy", long: "sort", scene: "group",
};

/* What the top suggestions would take the score to, and the score's
   colour, for the bar and the advice under it on a module's Quality tab. */
function qualityPlan(quality: Quality) {
  const score = quality.score || 0;
  const fixes = quality.fixes.slice(0, FIXES_SHOWN);
  const gainOf = (g: number) => Math.max(1, Math.round(g));
  const reach = Math.min(100, score + fixes.reduce((t, f) => t + gainOf(f.gain), 0));
  return { score, fixes, gainOf, reach, tone: qualityTone(score) };
}

/* The score's bar, with where the suggestions would take it drawn on after
   it, faint. A span, so it can sit inside the row's button. */
function QualityBar({ quality }: { quality: Quality }) {
  const { score, fixes, reach, tone } = qualityPlan(quality);
  return (
    <span className="at-qualitybar" aria-hidden="true">
      <span className={`now ${tone}`} style={{ width: `${score}%` }} />
      {fixes.length ? <span className="then" style={{ left: `${score}%`, width: `${reach - score}%` }} /> : null}
    </span>
  );
}

/*
 * A deck's quality (0.561): the score with a bar and where the top
 * suggestions would take it; the suggestions, each with what to do,
 * why, what it is worth and, where it is about particular cards, those
 * cards to tap (0.563). On a screen of its own since 0.736, a tab since
 * 0.753, each suggestion a row that opens.
 *
 * Since 0.812 (the owner's decisions 4, 5, 6, 8 and 9): open, a
 * suggestion lists its cards as rows, each saying what that card lacks —
 * how many sentences a word is in and needs, which of its forms were never
 * used, how long a sentence is against the limit, and the two cards of a
 * repeated word together. The top three are shown, then "N more ways to
 * improve"; a sentence using words the course doesn't teach is always
 * shown, and the words are said there, once.
 */
/* One card in a suggestion: the card's words on the left, what it lacks
   under them, a chevron at the right edge. The whole of it opens the card.
   `action` sits beside the row and `children` under it, siblings of the
   button rather than inside it. */
function QRow({ text, dir, sub, onOpen, bare, action, children }: {
  text: Node;
  /* The script's direction, so a sentence too long for the row is cut at
     its end, not its beginning. */
  dir?: string;
  sub?: Node;
  /* What tapping the row opens. A word with no card has nothing to open:
     its row is words and its button (0.813). */
  onOpen?: () => void;
  /* No chevron: a sentence offered to add, which still opens to read. */
  bare?: boolean;
  action?: Node;
  children?: Node;
}) {
  const words = (
    <span className="at-qrowtext">
      <b dir={dir}>{text}</b>
      {sub ? <small>{sub}</small> : null}
    </span>
  );
  return (
    <li className="at-qrow">
      <div className="at-qrowmain">
        {onOpen ? (
          <button type="button" className="at-qrowopen" onClick={onOpen}>
            {words}
            {bare ? null : <span className="at-qrowgo" aria-hidden="true"><Icon name="chevronRight" size={20} /></span>}
          </button>
        ) : <span className="at-qrowopen">{words}</span>}
        {action ? <span className="at-qrowact">{action}</span> : null}
      </div>
      {children}
    </li>
  );
}

/* How many of the teacher's own sentences are shown under a word before
   "Show N more" (0.813, assumption D). */
const READY_SHOWN = 3;

/* What a word still lacks (decision 4): "In 1 sentence, needs 2 · form
   كتب never used". The needs are the data's, never a written 2. */
function wordLacks(row: Quality["words"][number], say: (t: string) => Node): Node {
  const [own, ...rest] = row.forms;
  const parts: Node[] = [];
  if (own && own.met === 0) parts.push(`In no sentence yet, needs ${own.need}`);
  else if (own && own.met < own.need) parts.push(`In ${plural(own.met, "sentence")}, needs ${own.need}`);
  const never = rest.filter((f) => f.met === 0);
  if (never.length === 1) parts.push(<>form {say(never[0].ar)} never used</>);
  else if (never.length > 1 && never.length <= 3) {
    parts.push(<>{never.map((f, i) => <Fragment key={f.ar}>{i ? ", " : ""}{say(f.ar)}</Fragment>)} never used</>);
  } else if (never.length > 3) parts.push(`${never.length} forms never used`);
  if (!parts.length) return null;
  return <>{parts.map((p, i) => <Fragment key={i}>{i ? " · " : ""}{p}</Fragment>)}</>;
}

/* What every card of a suggestion lacks, where it is the same for each. */
const LACKS: Record<string, string> = {
  recordings: "No recording yet",
  pictures: "No picture yet",
  pronunciation: "No pronunciation written",
  reviewed: "Sentences waiting to be checked",
  unlinked: "Not linked to a word",
  starved: "Nothing fills its blank",
  earlier: "No word from an earlier unit",
};

function ModuleQuality({ quality, cards, lang, onOpenCard, busy, onAdd, rises, onMakeCard, onTeach, onWriteSentence, onConfirm }: {
  quality: Quality;
  /** Every card of the teacher's, so a card outside the module can be
      named and opened (0.813). */
  cards: Card[];
  lang: Partial<Lang>;
  onOpenCard: (id: string) => void;
  /** While a save is under way: every button here is off, so a second tap
      cannot add twice. */
  busy?: boolean;
  /** Put a card of the teacher's own into this module. With `forWord`, a
      sentence offered under that word, it is linked to the word too, so it
      counts for it as soon as it is added. */
  onAdd: (id: string, forWord?: string, into?: { id: string; line?: number }) => void;
  /** Whether that Add would raise the score (0.816). An Add that would
      not is left out: following a suggestion must never lower it. */
  rises?: (id: string, forWord?: string, into?: { id: string; line?: number }) => boolean;
  /** A new word card in this module, the word already written, linked
      to the sentences it was found in once saved (0.828). */
  onMakeCard: (text: string, into: { id: string; line?: number }[]) => void;
  /** The teacher's own card for an untaught word, into this module, with
      the sentences it was found in linked to it (0.828). */
  onTeach: (id: string, word: string, into: { id: string; line?: number }[]) => void;
  /** A new sentence card in this module, already linked to the word. */
  onWriteSentence: (wordId: string) => void;
  /** Yes to a word the app spotted in a sentence (0.814): what confirming
      it on the In context tab does. */
  onConfirm: (spot: Quality["spotted"][number]) => void;
}) {
  /* Which suggestions are open, and whether the rest are: all closed to
     begin with, every time the tab opens. */
  const [open, setOpen] = useState<Set<string>>(() => new Set());
  const [more, setMore] = useState(false);
  /* The spotted words answered No (0.814): hidden until the module's page
     is left, and stored nowhere (assumption A). */
  const [refused, setRefused] = useState<Set<string>>(() => new Set());
  /* The words whose ready-made sentences are all shown. */
  const [allReady, setAllReady] = useState<Set<string>>(() => new Set());
  /* Each Add's answer, worked out once for this score: each is the whole
     module scored again. */
  const risen = useMemo(() => new Map<string, boolean>(), [quality]); // eslint-disable-line react-hooks/exhaustive-deps
  const helps = (id: string, forWord?: string, into?: { id: string; line?: number }) => {
    if (!rises) return true;
    const key = JSON.stringify([id, forWord || "", into || null]);
    if (!risen.has(key)) risen.set(key, rises(id, forWord, into));
    return risen.get(key) as boolean;
  };
  if (quality.score === null) return null;
  const { gainOf, reach, tone } = qualityPlan(quality);
  const byId = new Map(cards.map((c) => [String(c.id), c]));
  const rowOf = new Map(quality.words.map((w) => [w.id, w]));
  const longOf = new Map(quality.long.map((l) => [l.id, l]));
  const script = { fontFamily: lang.fontStack, ...scriptVars(lang as Lang) };
  const say = (text: string) => <span lang={lang.id} dir={lang.direction} style={script}>{text}</span>;
  /* A card's words as its row shows them. A verb saved with its own word
     (the past "he") blank goes by the first form that is written, as
     everywhere else it is named (wordOf): read by its lead alone it was a
     row with no word, and "Practises ?" (0.815). */
  const wordsOf = (id: string) => {
    const card = byId.get(id) as Card;
    const lead = leadOf(card);
    const word = wordOf(card);
    const shown = word === lead ? card : { ...card, forms: [word, ...formsOf(card).filter((f) => f !== word)] };
    const words = cardWords(shown, lang as Lang);
    /* A card with no word written at all (0.816): its meaning, or failing
       that a plain "A card with no word written", never an empty row.
       `dir` is the language's only when the row shows its words. */
    const first: any = isDialog(card as never) ? linesOf(card as never)[0] : leadOf(shown);
    const blank = !String((first && first.ar) || (card as any).numeral || "").trim();
    if (!blank) return { ...words, blank: false, dir: lang.direction };
    return { ...words, blank: true, dir: undefined, word: words.meaning ? <i>{words.meaning}</i> : "A card with no word written" };
  };
  /* A card's own word as written, to tell it from another of its forms. */
  const ownOf = (id: string) => String(wordOf(byId.get(id) as Card).ar || "").trim();
  /* What a row says under it, with "No word written" first when its
     meaning stands in for the word. */
  const subOf = (id: string, sub: Node): Node => {
    const w = wordsOf(id);
    if (!w.blank || !w.meaning) return sub;
    return sub ? <>No word written · {sub}</> : "No word written";
  };
  const { top, always, rest } = fixesShown(quality.fixes);
  const shown = [...top, ...always, ...(more ? rest : [])];
  const toggle = (key: string) => setOpen((was) => {
    const next = new Set(was);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    return next;
  });
  /* Where a card for an untaught word is linked once it is in the module:
     the sentence, or a conversation's line. One of a verb's own examples
     (0.820) is linked to nothing. */
  const intoOf = (u: Quality["untaught"][number]) =>
    u.example !== undefined ? null : { id: u.id, ...(u.line !== undefined ? { line: u.line } : {}) };
  const rowsOf = (f: Quality["fixes"][number]) => {
    const ids = (f.cards || []).filter((id) => byId.has(id));
    if (UNTAUGHT_FIXES.includes(f.key)) {
      /* By word, not by sentence (0.828, the owner's 4a): each word no
         card teaches once, the sentences using it named under it, and its
         three steps — make the card or add the teacher's own, then two
         sentences with it (the owner's 3a), with why under the word (6a).
         Then the words begun here whose sentences are not all written. */
      const claimed = (f.untaught || []).map((at) => ({ ...quality.untaught[at], at })).filter((u) => byId.has(u.id));
      const byWord = new Map<string, { sentences: typeof claimed; have: string[] }>();
      for (const u of claimed) {
        for (const w of u.words) {
          const entry = byWord.get(w) || { sentences: [], have: [] };
          entry.sentences.push(u);
          for (const id of (u.have || {})[w] || []) if (byId.has(id) && !entry.have.includes(id)) entry.have.push(id);
          byWord.set(w, entry);
        }
      }
      const begun = f.key === "unknown" ? (quality.following || []).filter((x) => byId.has(x.id) && !byWord.has(x.word)) : [];
      const why = <p className="at-qwhy">{`Learners practise a word on its own first, then in sentences. Each word needs ${SENTENCES_FOR_WORD} sentences in the module so they meet it often enough to remember it.`}</p>;
      const step = (n: number, text: Node, done: boolean, action: Node) => (
        <li className={`at-qstep${done ? " done" : ""}`} key={n}>
          <span className="at-qstepno" aria-hidden="true">{done ? <Icon name="check" size={14} /> : n}</span>
          <span className="at-qsteptext">{text}{done ? <span className="at-sr"> (done)</span> : null}</span>
          {done ? null : action}
        </li>
      );
      const writes = (cardId: string | null, written: number) => Array.from({ length: WRITE_STEPS }, (_, i) => step(i + 2,
        i ? "Write another sentence using this word" : "Write a sentence using this word",
        written > i,
        <Button size="sm" variant={cardId && written === i ? "primary" : "ghost"} disabled={busy || !cardId} onClick={() => cardId && onWriteSentence(cardId)}>Write</Button>));
      const sentencesOf = (list: typeof claimed) => (
        <ul className="at-qrows at-qsub">
          {list.map((u) => <QRow key={u.at} text={say(u.text)} dir={lang.direction} onOpen={() => onOpenCard(u.id)} />)}
        </ul>
      );
      return [
        ...[...byWord].map(([w, { sentences, have }]) => {
          const into = sentences.map(intoOf).filter((x): x is { id: string; line?: number } => !!x);
          const n = new Set(sentences.map((u) => `${u.id}|${u.line}|${u.example}`)).size;
          return (
            <QRow key={`w|${w}`} text={say(w)} dir={lang.direction}
              sub={`In ${plural(n, "sentence")} · ${have.length ? "you have a card for it" : "no card yet"}`}>
              {sentencesOf(sentences)}
              {why}
              <ol className="at-qsteps">
                {have.length
                  ? have.map((id, k) => {
                    const meaning = wordsOf(id).meaning;
                    return (
                      <Fragment key={id}>
                        {step(1, <>{k ? "Or add" : "Add"} your card{meaning ? <> · {meaning}</> : null}</>, false,
                          <Button size="sm" variant="primary" disabled={busy} onClick={() => onTeach(id, w, into)}>Add</Button>)}
                      </Fragment>
                    );
                  })
                  : step(1, "Make a card", false,
                    <Button size="sm" variant="primary" disabled={busy} onClick={() => onMakeCard(w, into)}>Make</Button>)}
                {writes(null, 0)}
              </ol>
            </QRow>
          );
        }),
        ...begun.map((x) => (
          <QRow key={`f|${x.id}`} text={wordsOf(x.id).word} dir={wordsOf(x.id).dir}
            sub={`${plural(WRITE_STEPS - x.written, "sentence")} still to write`} onOpen={() => onOpenCard(x.id)}>
            {why}
            <ol className="at-qsteps">
              {step(1, "Card in this module", true, null)}
              {writes(x.id, x.written)}
            </ol>
          </QRow>
        )),
      ];
    }
    if (f.key === "confirm") {
      /* Each sentence and the word spotted in it, with Yes and No
         (decision 7). */
      const keyOf = (x: Quality["spotted"][number]) => `${x.cardId}|${x.line}|${x.wordId}`;
      return (quality.spotted || []).filter((x) => byId.has(x.cardId) && byId.has(x.wordId) && !refused.has(keyOf(x))).map((x) => (
        <QRow key={keyOf(x)} text={say(x.text)} dir={lang.direction} onOpen={() => onOpenCard(x.cardId)}
          /* The form found, where it is not the word itself (0.818, the
             owner's 2b): "Practises إنتَ?", not the card's own word. */
          sub={<>Practises {x.form && x.form.trim() !== ownOf(x.wordId) ? say(x.form.trim()) : wordsOf(x.wordId).word}?</>}
          action={
            <span className="at-qyesno">
              <Button size="sm" variant="primary" disabled={busy} onClick={() => onConfirm(x)}>Yes</Button>
              <Button size="sm" variant="ghost" disabled={busy} onClick={() => setRefused((was) => new Set(was).add(keyOf(x)))}>No</Button>
            </span>
          } />
      ));
    }
    if (f.key === "repeats") {
      /* Both cards of each pair, boxed together (decision 5). */
      return quality.repeats.filter((r) => ids.includes(r.id)).map((r) => (
        <li className="at-qpair" key={r.id}>
          <ul className="at-qrows">
            {[r.of, r.id].filter((id) => byId.has(id)).map((id) => (
              <QRow key={id} text={wordsOf(id).word} dir={wordsOf(id).dir} sub={wordsOf(id).blank ? subOf(id, null) : wordsOf(id).meaning} onOpen={() => onOpenCard(id)} />
            ))}
          </ul>
        </li>
      ));
    }
    return ids.map((id) => {
      const row = f.key === "words" ? rowOf.get(id) : null;
      const long = f.key === "long" ? longOf.get(id) : null;
      const sub = row ? wordLacks(row, say)
        : long ? `${plural(long.words, "word")} · aim for ${long.limit} or fewer`
        : LACKS[f.key] || null;
      if (!row) return <QRow key={id} text={wordsOf(id).word} dir={wordsOf(id).dir} sub={subOf(id, sub)} onOpen={() => onOpenCard(id)} />;
      /* A word short of sentences (decisions 2, 3 and 10): one Write a
         sentence, and the teacher's own sentences that would count. */
      /* Only those whose Add would raise the score (0.816), each checked
         as it comes to be shown, so a long list costs no more than the
         three it shows. "Show N more" counts the rest unchecked. */
      const offered = ((quality.ready || {})[id] || []).filter((x) => byId.has(x));
      const all = allReady.has(id);
      const listed: string[] = [];
      let at = 0;
      for (; at < offered.length && (all || listed.length < READY_SHOWN); at++) {
        if (helps(offered[at], id)) listed.push(offered[at]);
      }
      const left = offered.length - at;
      const count = listed.length + left;
      /* The form each holds (0.818, the owner's 1a): named in the heading
         when they all hold the same one and it is not the word itself, or
         on each row that holds another. */
      const formOf = (x: string) => ((quality.readyForm || {})[id] || {})[x] || ownOf(id);
      const forms = [...new Set(listed.map(formOf))];
      const shared = forms.length === 1 ? forms[0] : "";
      return (
        <QRow key={id} text={wordsOf(id).word} dir={wordsOf(id).dir} sub={subOf(id, sub)} onOpen={() => onOpenCard(id)}
          action={<Button size="sm" variant="primary" disabled={busy} onClick={() => onWriteSentence(id)}>Write a sentence</Button>}>
          {count ? (
            <div className="at-qready">
              <p className="at-qreadyhead">
                {count === 1 ? "You already have 1 that uses " : `You already have ${count} that use `}
                {shared && shared !== ownOf(id) ? say(shared) : "it"}:
              </p>
              <ul className="at-qrows at-qsub">
                {listed.map((x) => (
                  <QRow key={x} bare text={wordsOf(x).word} dir={wordsOf(x).dir}
                    sub={wordsOf(x).blank ? subOf(x, null) : !shared && formOf(x) !== ownOf(id) ? <>{wordsOf(x).en} · uses {say(formOf(x))}</> : wordsOf(x).en}
                    onOpen={() => onOpenCard(x)}
                    action={<Button size="sm" variant="primary" disabled={busy} onClick={() => onAdd(x, id)}>Add</Button>} />
                ))}
              </ul>
              {left > 0 ? (
                <button type="button" className="at-qreadymore" onClick={() => setAllReady((was) => new Set(was).add(id))}>
                  {`Show ${left} more`}
                </button>
              ) : null}
            </div>
          ) : null}
        </QRow>
      );
    });
  };
  return (
    <>
      <p className={`at-qualityscore ${tone}`}>
        <b>{quality.score}</b> <span>out of 100</span>
      </p>
      <QualityBar quality={quality} />
      {shown.length > 0 && (
        <>
              <p className="at-qualityreach">
                {reach >= 100 ? "These would take it to 100." : `These would take it to about ${reach}.`}
              </p>
              <ul className="at-qfixes">
                {shown.map((f) => {
                  const isOpen = open.has(f.key);
                  const rows = isOpen ? rowsOf(f) : [];
                  return (
                    <li className={`at-qfix${isOpen ? " open" : ""}`} key={f.key} data-fix={f.key}>
                      <button type="button" className="at-qfixhead" aria-expanded={isOpen} onClick={() => toggle(f.key)}>
                        <span className="at-qfixico"><Icon name={FIX_ICON[f.key] || "star"} size={20} /></span>
                        <span className="at-qfixtitle">{f.title}</span>
                        <span className="at-qfixgain"><b>{`+${gainOf(f.gain)}`}</b><small>points</small></span>
                        <span className="at-qfixgo" aria-hidden="true"><Icon name={isOpen ? "chevronUp" : "chevronDown"} size={20} /></span>
                      </button>
                      {isOpen ? (
                      <div className="at-qfixbody">
                        <p className="at-qfixtext">{f.text}</p>
                        {rows.length ? <ul className="at-qrows">{rows}</ul> : null}
                      </div>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
              {rest.length > 0 && (
                <button type="button" className="at-qmore" aria-expanded={more} onClick={() => setMore(!more)}>
                  <span>{more ? "Show fewer" : `${rest.length} more ${rest.length === 1 ? "way" : "ways"} to improve`}</span>
                  <Icon name={more ? "chevronUp" : "chevronDown"} size={20} />
                </button>
              )}
        </>
      )}
    </>
  );
}

/* ------------------------------------------------------------------
   Ordering and narrowing a list of cards

   Kept as plain functions of a card so they can be tested without a
   browser, and so the two card lists — the Cards tab and an open deck —
   can share one answer to "does this card have a recording".
   ------------------------------------------------------------------ */

/* Recordings live on each form, not on the card, so a card counts as having
   one if any of its forms does. */
export const cardHasAudio: (c: Card) => boolean = (c) =>
  formsOf(c).some(formHasAudio);

/* How much of a card is recorded, 0 to 1 (0.913, the owner's 4a): each form
   and each accepted answer is a word a student may hear. A card with nothing
   of the kind to record goes by whether it has a recording at all. */
export const cardAudioShare = (c: Card): number => {
  const { done, of } = countOf(c);
  return of ? done / of : cardHasAudio(c) ? 1 : 0;
};

/* Images live on each form too, so a card counts as having one if any of
   its forms does. */
export const cardHasImage: (c: Card) => boolean = (c) =>
  formsOf(c).some((f) => Array.isArray(f.images) && f.images.length > 0);

/* The main form is a form. A card with two subs has three. */
export const cardFormCount: (c: Card) => number = (c) => formsOf(c).length;

/*
 * When a card was added.
 *
 * Cards made before the server stamped `created` have none, and falling
 * back to `updated` is the closest true thing available: for a card never
 * edited it is exactly when it was made, and for one that has been it is an
 * upper bound. Backfilling would have been worse — it would have written
 * today's date over the answer.
 */
export const cardAdded: (c: Card) => number = (c) => c.created || c.updated || 0;
export const cardChanged: (c: Card) => number = (c) => c.updated || c.created || 0;

/* Each order with the words the list says it in (0.728): `down` and `up`
   are its two directions in the Sort panel, `saysDown` and `saysUp` what
   the line over the list reads while it is in force. "Most first" had
   been the word for every one of them, which was wrong about a date. */
export const CARD_SORTS: Record<
  string,
  {
    label: string;
    of: (c: Card) => any;
    numeric?: boolean;
    then?: (c: Card) => any;
    down: string;
    up: string;
    saysDown: string;
    saysUp: string;
  }
> = {
  added: {
    label: "Added", of: cardAdded, numeric: true,
    down: "Newest first", up: "Oldest first", saysDown: "Newest added", saysUp: "Oldest added",
  },
  changed: {
    label: "Changed", of: cardChanged, numeric: true,
    down: "Newest first", up: "Oldest first", saysDown: "Newest changes", saysUp: "Oldest changes",
  },
  /* Ordering by a yes/no puts one group first and leaves the other
     untouched behind it, so a second key decides within each group —
     otherwise the order inside a group would be whatever the server
     happened to return. */
  audio: {
    label: "Recordings", of: cardAudioShare, then: cardChanged,
    down: "Most recorded first", up: "Least recorded first", saysDown: "Most recorded first", saysUp: "Least recorded first",
  },
  forms: {
    label: "Forms", of: cardFormCount, then: cardChanged,
    down: "Most first", up: "Fewest first", saysDown: "Most forms", saysUp: "Fewest forms",
  },
};

/*
 * The orders the Modules tab offers (0.731), in the Sort panel's words as
 * CARD_SORTS gives the Cards tab's. `cmp` puts the "up" order first; the
 * list turns it round for "down". "Down" is each one's usual order —
 * oldest first, newest changes, A to Z — because the panel keeps the
 * direction when another order is picked, and Name after Oldest added
 * must not land on Z to A. `made` is each module's place in the order the
 * server sent them, which is the order they were made; `scores`, each
 * module's quality score as its tile shows it, null where it shows none.
 * `last` names the modules an order cannot place, which stay at the end
 * whichever way it runs: a module with no score is not a bad one.
 */
export const MODULE_SORTS: Record<
  string,
  {
    label: string;
    cmp: (a: Module, b: Module, made: Map<string, number>, scores: Map<string, number | null>) => number;
    last?: (d: Module, scores: Map<string, number | null>) => boolean;
    down: string;
    up: string;
    saysDown: string;
    saysUp: string;
  }
> = {
  added: {
    label: "Added", cmp: (a, b, made) => (made.get(b.id) || 0) - (made.get(a.id) || 0),
    down: "Oldest first", up: "Newest first", saysDown: "Oldest added", saysUp: "Newest added",
  },
  changed: {
    label: "Changed", cmp: (a, b) => (a.updated || 0) - (b.updated || 0),
    down: "Newest first", up: "Oldest first", saysDown: "Newest changes", saysUp: "Oldest changes",
  },
  name: {
    label: "Name", cmp: (a, b) => b.title.localeCompare(a.title),
    down: "A to Z", up: "Z to A", saysDown: "Names A to Z", saysUp: "Names Z to A",
  },
  /* The score at the end of each tile's line (0.874). */
  quality: {
    label: "Quality score", cmp: (a, b, _made, scores) => (scores.get(a.id) ?? 0) - (scores.get(b.id) ?? 0),
    last: (d, scores) => (scores.get(d.id) ?? null) === null,
    down: "Highest first", up: "Lowest first", saysDown: "Highest quality", saysUp: "Lowest quality",
  },
};

export function sortCards(cards: Card[], key: string, newestFirst: boolean = true) {
  const sort = CARD_SORTS[key || ""];
  if (!sort) return cards;
  const dir = newestFirst ? -1 : 1;
  return [...cards].sort((a, b) => {
    const d = (sort.of(a) - sort.of(b)) * dir;
    if (d) return d;
    if (!sort.then) return 0;
    return (sort.then(a) - sort.then(b)) * -1;
  });
}

/*
 * A card list's filter as it starts, narrowing nothing — and what "Clear
 * all filters" puts it back to.
 */
/* Where a card stands with students, said in a list only where it is not
   simply published: a draft, or a published card with changes waiting. */
const statusWords = (c: Card): string =>
  c.status && c.status !== "published"
    ? c.status === "review" ? "Ready for review" : "Draft"
    : c.changes === "review"
      ? "Changes ready for review"
      : c.changes
        ? "Changes in draft"
        : "";

/* The same, as a small pill at the start of a line or a table row, and
   nothing on a card students simply have. Allowed two lines, so the
   longest ("Changes ready for review") stays narrow on a phone. */
const statusPill = (c: Card): React.ReactNode =>
  statusWords(c) ? <span className="at-statuspill">{statusWords(c)}</span> : null;

/* The same words on a teacher's card tile (0.751, the owner's 1a and 6a):
   quiet text after a dot, where it was an outlined label in capitals, and
   said whatever filter is on. The dot is brass for a card ready to be
   looked at and grey for a draft. Tiles only: a table row keeps
   statusPill. */
const statusNote = (c: Card): React.ReactNode => {
  const words = statusWords(c);
  return words ? <span className={`at-statusbadge quiet${/draft/i.test(words) ? " draft" : ""}`}>{words}</span> : null;
};

/* A card naming a recording the server does not hold — see clipsMissing on
   the server. Beside the status pill, in the colour of something to fix:
   students get the card without being able to hear it. */
/* "1 of 16 recorded", while a card is on its way (0.913, the owner's 4a).
   One with none says nothing: Recordings lists those. */
const recordedNote = (c: Card): React.ReactNode => {
  const { done, of } = countOf(c);
  return done && done < of ? <span className="at-statusbadge quiet">{`${done} of ${of} recorded`}</span> : null;
};
const lostPill = (c: Card): React.ReactNode =>
  cardLostRecordings(c) ? <span className="at-statuspill lost">Recording missing</span> : null;

/* What a card carries about itself rather than about the word: never what
   a save changed. See touchedBy. */
const SAVE_BOOKKEEPING = new Set([
  "id", "owner", "lang", "rev", "created", "updated", "decks", "inDecks",
  "status", "changes", "changed", "review",
]);

type StatusTo = "draft" | "review" | "published" | "discard" | "unpublish" | "unpublish:review";

/**
 * The status menu's choices, by what the card is now, each with a line
 * saying what it does (0.740, the owner's choice). A published card goes
 * straight to Draft or Ready for review: there is no Unpublish step of
 * its own. "Draft" there is what Unpublish was; "Ready for review" is
 * that and then marked to be checked, one action with one confirmation.
 */
function statusChoices(card: Card): { value: string; label: string; note: string }[] {
  if (card.status && card.status !== "published") {
    return [
      { value: "draft", label: "Draft", note: "Only teachers see it." },
      { value: "review", label: "Ready for review", note: "Only teachers see it. Marked to be checked." },
      { value: "published", label: "Publish", note: "Students see it." },
    ];
  }
  if (!card.changes) {
    return [
      { value: "published", label: "Published", note: "Students see it." },
      { value: "unpublish", label: "Draft", note: "Takes it back from students." },
      { value: "unpublish:review", label: "Ready for review", note: "Takes it back from students. Marked to be checked." },
    ];
  }
  return [
    /* Short, because it is what the menu reads as while it is shut, on a
       phone, beside the card's name. A card with changes is published:
       "changes" says both. */
    { value: "changes:draft", label: "Changes in draft", note: "Students still see the old version." },
    { value: "changes:review", label: "Changes ready for review", note: "Students still see the old version. Marked to be checked." },
    { value: "published", label: "Publish changes", note: "Students see the new version." },
    { value: "discard", label: "Discard changes", note: "The card goes back to what students see." },
    { value: "unpublish", label: "Draft", note: "Takes the whole card back from students, with its changes." },
  ];
}
/* Which icon the status menu wears while it is shut: out, a draft not
   yet out, waiting for review, or out with changes on it not yet out. */
const STATUS_ICON: Record<string, string> = {
  published: "verify",
  draft: "draft",
  review: "view",
  changed: "refresh",
};
/* Each choice's icon in the status panel: what it leaves the card as. */
const CHOICE_ICON: Record<string, string> = {
  draft: "draft",
  review: "view",
  published: "verify",
  "changes:draft": "draft",
  "changes:review": "view",
  discard: "refresh",
  unpublish: "draft",
  "unpublish:review": "view",
};
/* The status as the menu reads while it is shut — "Published", "Draft",
   "Changes in draft". */
const statusLabel = (card: Card): string =>
  (statusChoices(card).find((c) => c.value === statusNow(card)) || { label: "Published" }).label;
const statusNow = (card: Card): string =>
  card.status && card.status !== "published" ? card.status : card.changes ? `changes:${card.changes}` : "published";

/**
 * Draft, Ready for review, Published — beside Edit on a card's screen.
 *
 * A menu rather than three buttons, because which choices there are
 * depends on where the card stands: a published card with changes waiting
 * has the changes' status to set, and two ways to be done with them. What
 * the button says is where the card stands now; choosing is doing. The two
 * choices that throw something away ask first.
 *
 * The app's own button and menu, the ones the filters over a card list
 * use, rather than the phone's picker: the same height as Export and Edit
 * beside it, and the same look as every other menu in the app.
 */
function StatusMenu({ card, disabled, onStatus }: {
  card: Card;
  disabled?: boolean;
  onStatus: (to: StatusTo) => void;
}) {
  const [asking, setAsking] = useState<"discard" | "unpublish" | "unpublish:review" | null>(null);
  const [open, setOpen] = useState(false);
  const now = statusNow(card);
  const choices = statusChoices(card);
  const shown = statusLabel(card);
  const pick = (value: string) => {
    setOpen(false);
    if (value === now) return;
    if (value === "discard" || value === "unpublish" || value === "unpublish:review") {
      setAsking(value);
      return;
    }
    const to = value.startsWith("changes:") ? value.slice("changes:".length) : value;
    onStatus(to as StatusTo);
  };
  const tone = card.status && card.status !== "published" ? card.status : card.changes ? "changed" : "published";
  return (
    <>
      <span className="at-statusmenu" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          className={`at-btn sm ghost at-menubtn at-statusbtn ${tone}`}
          aria-label={`Status: ${shown}`}
          title={`Status: ${shown}`}
          aria-haspopup="dialog"
          aria-expanded={open}
          disabled={disabled}
          onClick={() => setOpen(true)}
        >
          {/* Where the card stands, in words and in its colour, opening
              like the other menus on the screen. */}
          <Icon name={STATUS_ICON[tone] || "verify"} size={16} />
          {shown}
          <Icon name={open ? "chevronUp" : "chevronDown"} size={16} />
        </button>
        {/* The statuses open in the app's one panel (0.690, the owner's
            1a), its status now ticked. No "Now: …" line over them (0.716):
            the tick already says it. */}
        {open && (
          <PickSheet title="Card status" className="at-statussheet" onClose={() => setOpen(false)}>
            <div className="at-sheetacts">
              {choices.map((c) => (
                <SheetAction
                  key={c.value}
                  icon={CHOICE_ICON[c.value] || "verify"}
                  label={c.label}
                  note={c.note}
                  on={c.value === now}
                  onClick={() => pick(c.value)}
                />
              ))}
            </div>
          </PickSheet>
        )}
      </span>
      {asking === "discard" && (
        <ConfirmModal
          title="Discard your changes?"
          body={<p>The card goes back to what students have now. This can&apos;t be undone.</p>}
          confirmLabel="Discard changes"
          onCancel={() => setAsking(null)}
          onConfirm={() => {
            setAsking(null);
            onStatus("discard");
          }}
        />
      )}
      {(asking === "unpublish" || asking === "unpublish:review") && (
        <ConfirmModal
          title="Take this card back from students?"
          body={
            <p>
              Students stop seeing it. Their progress on it is kept, and comes back if you publish it
              again. {asking === "unpublish:review"
                ? "The card is kept, marked ready for review."
                : card.changes ? "Your changes are kept, as a draft." : "The card is kept, as a draft."}
            </p>
          }
          confirmLabel="Take it back"
          onCancel={() => setAsking(null)}
          onConfirm={() => {
            const to = asking;
            setAsking(null);
            onStatus(to);
          }}
        />
      )}
    </>
  );
}

/* The table view of a teacher's card lists, column by column. */
/* Five columns, so the table fits a desktop and reads on a phone (0.714,
   the owner's 5a). Status is last: it is empty on most cards, and first it
   was an empty column across every phone. What went — transliteration,
   subtype, recording, review and the two dates — the filter and sort
   still reach; a missing recording is said in Status. */
/* The first is "Card" rather than "Word" (0.717, the owner's wish): a
   sentence or a scene is in it as often as a word. */
const TEACHER_COLUMNS = [
  { key: "word", label: "Card" },
  { key: "meaning", label: "Meaning" },
  { key: "kind", label: "Kind" },
  { key: "decks", label: "Modules" },
  { key: "status", label: "Status" },
];

export const NO_CARD_FILTER = {
  audio: "any",
  images: "any",
  forms: "any",
  /* Which decks a card is in: "any" until a mode is picked, and narrowing
     nothing until a deck is ticked — or "none", the cards in no deck. */
  deckMode: "any",
  deckIds: [] as string[],
  /* And which side of a blank it is on — the sentence that leaves one,
     or the word that fills it — with the blanks to keep, where the
     teacher has named any. */
  blankMode: "any",
  blankNames: [] as string[],
  /* And where a card stands with review — see filterCards. */
  review: "any",
  /* And whether students have it as it is — see filterCards. */
  status: "any",
  /* What kind of card, and which of its kind: see filterCards. */
  kinds: [] as string[],
  subtypes: [] as string[],
  sceneKinds: [] as string[],
};

/** Whether a card has anything students don't have yet (0.679): a draft, a
    card ready for review, or a published card with changes on it. */
export const waitingToPublish = (c: { status?: string; changes?: unknown }): boolean =>
  (!!c.status && c.status !== "published") || !!c.changes;

/*
 * What a card list leaves out.
 *
 * `deckMode` is "in" or "out" against `deckIds`: the cards that are in any
 * one of the chosen decks, or the cards that are in none of them. Any rather
 * than all, because that is what picking three decks reads as — show me
 * these three — and "in all of them at once" is a question nobody asked of a
 * deck list.
 *
 * "none" is the third answer and needs no decks ticked: the cards in no
 * deck at all, which therefore reach no student. A card's deck list is the
 * decks that exist and that the teacher can see, so one whose only deck was
 * deleted is in none.
 *
 * A mode with no decks chosen narrows nothing. It is the state the filter is
 * in for as long as it takes to tick the first box, and hiding every card
 * until then would read as a list that had emptied itself.
 *
 * `blankMode` is the same question about blanks, and it has a side to it
 * because a blank has two. "leaves" keeps the cards with a hole in their
 * own words — the sentences {{name}} is written into; "fills" keeps the
 * cards that stand in for one; "none" keeps everything that fills nothing,
 * which is how a teacher gets their material back after forty names have
 * been added to it. `blankNames` narrows the first two to particular
 * blanks and is the answer to "show me everything to do with {{name}}",
 * asked from whichever side. It does not narrow "none": "cards that do not
 * fill {{name}}" is a question nobody asks, and the list is not offered
 * there.
 *
 * `kinds` keeps the cards of any of the kinds ticked — word or phrase,
 * sentence, scene — and none ticked narrows nothing. Each kind's own
 * subtypes narrow only that kind: `subtypes` the words, by their part of
 * speech ("none" for a word nobody has said one for), and `sceneKinds` the
 * scenes, text or conversation. So "nouns, and every sentence" is a thing
 * the filter can say. A subtype of a kind that is not ticked narrows
 * nothing, which is also what the filter clears it to.
 */
export function filterCards(
  cards: Card[],
  {
    audio = "any", images = "any", forms = "any", deckMode: moduleMode = "any", deckIds: moduleIds = [], blankMode = "any", blankNames = [], review = "any",
    kinds = [], subtypes = [], sceneKinds = [], status = "any",
  }: {
    audio?: string;
    images?: string;
    forms?: string;
    deckMode?: string;
    deckIds?: string[];
    blankMode?: string;
    blankNames?: string[];
    /* Where a card stands with review: "waiting" keeps the sentence cards
       a teacher has still to read — never reviewed, or with new sentences
       since — and "sentences" keeps every card that makes any. */
    review?: string;
    kinds?: string[];
    subtypes?: string[];
    sceneKinds?: string[];
    /* Whether students have the card as it is (0.679): "waiting" keeps
       the drafts, the cards ready for review and the published cards with
       changes not yet published — everything Publish would send — and
       "published" keeps the cards students have, with nothing waiting. */
    status?: string;
  } = {},
  /* The ids of the cards waiting for review, worked out by the caller —
     it takes the whole collection to know what a frame makes. */
  waiting: Set<string> = new Set(),
) {
  const byModule = moduleIds.length && (moduleMode === "in" || moduleMode === "out");
  return cards.filter((c) => {
    if (audio === "with" && cardAudioShare(c) < 1) return false;
    if (audio === "some" && (cardAudioShare(c) === 1 || !cardHasAudio(c))) return false;
    if (audio === "without" && cardHasAudio(c)) return false;
    if (audio === "lost" && !cardLostRecordings(c)) return false;
    if (images === "with" && !cardHasImage(c)) return false;
    if (images === "without" && cardHasImage(c)) return false;
    if (forms === "one" && cardFormCount(c) !== 1) return false;
    if (review === "waiting" && !waiting.has(c.id)) return false;
    if (review === "sentences" && !needsReview(c)) return false;
    if (status === "waiting" && !waitingToPublish(c)) return false;
    if (status === "published" && waitingToPublish(c)) return false;
    /* A draft, or a card ready for review, alone (0.819): what a deck's
       own "2 draft cards" and "3 cards waiting for review" open on. */
    if (status === "draft" && c.status !== "draft") return false;
    if (status === "review" && c.status !== "review") return false;
    if (forms === "several" && cardFormCount(c) < 2) return false;
    if (kinds.length) {
      const kind = cardKindOf(c);
      if (!kinds.includes(kind)) return false;
      if (kind === "word" && subtypes.length && !subtypes.includes(String(c.category || "") || "none")) return false;
      if (kind === "scene" && sceneKinds.length && !sceneKinds.includes(sceneKindOf(c as any))) return false;
    }
    if (moduleMode === "none" && (c.decks || []).length) return false;
    if (byModule) {
      const inOne = (c.decks || []).some((id) => moduleIds.includes(id));
      if (moduleMode === "in" ? !inOne : inOne) return false;
    }
    /* The blanks a card leaves and the blanks it fills are two lists and
       never both: fillsOf gives a card with a hole in it nothing to fill,
       because a sentence dropped into somebody else's hole is a sentence
       with a gap where the point was. So the side is the mode's to say. */
    if (blankMode === "leaves") {
      const holes = slotsOf(c);
      if (!holes.length) return false;
      if (blankNames.length && !holes.some((name) => blankNames.includes(name))) return false;
    }
    if (blankMode === "fills" || blankMode === "none") {
      /* Every blank the card says it fills, because a card may say several
         — "fills one" is any of them, and a named filter is met by a card
         that fills that blank among others. */
      const fills = fillNames(c);
      if (blankMode === "none" ? !!fills.length : !fills.length) return false;
      if (blankMode === "fills" && blankNames.length &&
          !fills.some((name) => blankNames.includes(name))) return false;
    }
    return true;
  });
}

/*
 * Every blank a teacher's cards have written, with what each is worth.
 *
 * Two numbers, because a blank has two sides and a teacher choosing one
 * wants both: how many cards leave it — the sentences it is a hole in —
 * and how many fill it. A blank with sentences and nothing to put in them
 * is a card that cannot be practised, and a blank with words and no
 * sentence is vocabulary nobody has written a use for; the filter's list
 * is where both are visible at a glance.
 *
 * Read off the cards rather than kept anywhere: a blank is not a thing
 * that is declared, it is a name two cards happen to agree on, and a list
 * held beside them would be a second place for the answer to be wrong.
 * Sorted by name, so it does not reorder itself as cards are written.
 */
export function blanksInUse(cards: Card[]): { name: string; leaves: number; fills: number }[] {
  const rows: Map<string, { name: string; leaves: number; fills: number }> = new Map();
  const row = (name: string) => {
    let had = rows.get(name);
    if (!had) rows.set(name, (had = { name, leaves: 0, fills: 0 }));
    return had;
  };
  for (const c of cards) {
    for (const name of slotsOf(c)) row(name).leaves += 1;
    /* And the one blank a verb's own example may have (0.872). */
    for (const name of new Set(tenseExamplesOf(c).map(extraBlank).filter(Boolean))) row(name).leaves += 1;
    for (const name of fillNames(c)) row(name).fills += 1;
  }
  /* A card's own ID fills the blank of that name too — but it is not a
     blank until some sentence asks for it. Counted only where a row
     already exists, or every card in the collection would be a line in a
     list of blanks. */
  for (const c of cards) {
    const own = cardRef(c);
    const had = own ? rows.get(own) : null;
    if (had) had.fills += 1;
  }
  return [...rows.values()].sort((a, b) => a.name.localeCompare(b.name));
}

/*
 * The Numbers grid lived here.
 *
 * Two screens wrote the same thing and agreed about nothing: this one
 * wrote a `value` onto a card and the card editor did not, this one knew
 * about the feminine cell and the editor showed it as an unlabelled extra
 * form, and neither could say the word a numeral takes directly before a
 * noun because nothing in the app could. There is one screen now — see
 * src/number-system-editor.tsx — and it edits a document rather than
 * fifty-five cards.
 *
 * The cards this wrote are still in every teacher's collection and are
 * not touched by its going. They are what the migration reads.
 */

/**
 * @param props  `onTry` runs one question on one of these cards, through the
 *   screen a student is asked on. The teaching space has no such screen of
 *   its own and should not grow one: a preview that is not the real thing
 *   is worse than none.
 *
 *   `resume` is that trip in reverse. The question is asked on a screen
 *   this space is not on — it unmounts while the teacher answers — so the
 *   card they pressed the button on comes back as a prop and is read once,
 *   here, at the first render.
 */
/* Whether Teaching offers its In context section. Off for now; turning it
   back on is this line. */
const SHOW_IN_CONTEXT = false;

/* Said at the top of an open word set (0.725, the owner's 3a): the Word
   sets tab says what a set is, the set itself that it is shared. */
const SHARED_SET = "Any teacher here can edit it.";

/* The tabs inside Material. */
const isMaterial = (tab: string): boolean => ["decks", "cards", "wordsets", "recordings"].includes(tab);

/**
 * Modules, Cards and Word sets, inside Material (0.550): their tab row.
 * The line about My space being retired went with My space (0.725). Word
 * sets is a tab of its own since 0.689, left off where no language taught
 * has one.
 */
function ModulesOrCards({ tab, onTab, withSets, withRecordings }: {
  tab: string;
  onTab: (key: string) => void;
  /** Whether any language switched on has a word set to write. */
  withSets: boolean;
  /** The space's voices and accents (0.912); not in a teacher's own space. */
  withRecordings: boolean;
}) {
  return (
    <>
      <Tabs
        tabs={[
          ["decks", "Modules", "folder"],
          ["cards", "Cards", "cards"],
          ...(withSets ? [["wordsets", "Word sets", "hash"] as [string, string, string]] : []),
          ...(withRecordings ? [["recordings", "Recordings", "mic"] as [string, string, string]] : []),
        ]}
        value={tab}
        onChange={onTab}
        label="What to show of the material"
      />
    </>
  );
}

/* ------------------------------------------------------------------
   Add cards (0.786)

   A list of cards written at once, each with the things it can be asked
   about, checked on one screen, then published — the owner's 5a, 9a, 10a,
   14a, 15a and 16a. What a row is and when it is ready live in
   add-cards.ts; this is the screen. The saving is the caller's, which has
   the deck to make and the lists to update.
   ------------------------------------------------------------------ */

type AddPart = "en" | "desc" | "lat";

/* "Five", for the line about how many cards every exercise needs: the
   number is the scheduler's, the word is for reading. */
const COUNT_WORDS = ["None", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten"];
const countWord = (n: number) => COUNT_WORDS[n] || String(n);

/* A picture added to a row, small, as its card's tile would show it. */
function AddedPicture({ hash }: { hash: string }) {
  const { src } = usePicture(hash);
  return src ? <img className="at-addthumb" src={src} alt="" /> : <span className="at-addthumb" aria-hidden="true" />;
}

/*
 * A text, checked (0.840): its lines, its new words and what still needs
 * the teacher, on one screen above one Publish. Everything here edits the
 * draft the screen holds; nothing is saved until Publish. The lines'
 * words are worked out again whenever a line's words change, keeping what
 * was typed for a word still there (see rewords).
 */
function TextCheck({ draft, onDraft, lang, cards, modules, meaningsOptional = false }: {
  draft: TextDraft;
  onDraft: (next: TextDraft) => void;
  lang: Lang;
  cards: Card[];
  modules: Module[];
  /** For a course without translation (0.848): meanings may be left out. */
  meaningsOptional?: boolean;
}) {
  const [splitting, setSplitting] = useState<number | null>(null);
  const [waved, setWaved] = useState<Record<string, string[]>>({});
  const script = { lang: lang.id, dir: "auto" as const, style: { fontFamily: lang.fontStack, ...scriptVars(lang) } };
  const need = needs(draft, lang);
  const missing = meaningsOptional ? 0 : need.noMeaningLines + need.noMeaningWords;
  const meaningHint = meaningsOptional ? "What it means (optional)" : "What it means";
  const parts = partsOf(draft.lines).length;
  const kept = draft.words.filter((w) => !w.off);
  const hidden = draft.lines.reduce((n, l) => n + l.holes.length, 0);
  const long = longSentenceOf(lang);
  const setLine = (i: number, patch: Partial<DraftLine>) =>
    onDraft({ ...draft, lines: draft.lines.map((l, k) => (k === i ? { ...l, ...patch } : l)) });
  const setWord = (id: string, patch: Partial<DraftWord>) =>
    onDraft({ ...draft, words: draft.words.map((w) => (w.id === id ? { ...w, ...patch } : w)) });
  const alikeOf = useMemo(() => {
    const out: Record<string, Card[]> = {};
    for (const w of draft.words) {
      if (w.off || !w.ar.trim() || !w.en.trim()) continue;
      const like = cardsLike(cards, { id: "", lang: lang.id }, { id: "", ar: w.ar, en: w.en, lat: "" } as any, (x) => plainWordOf(x, lang));
      if (like.length) out[w.id] = like;
    }
    return out;
  }, [draft.words, cards, lang]);
  const splitAt = splitting === null ? null : draft.lines[splitting];
  const splitWords = splitAt ? splitAt.ar.split(/\s+/).filter(Boolean) : [];
  const lineWord = (n: number) => (n === 1 ? "1 line" : `${n} lines`);
  const wordWord = (n: number) => (n === 1 ? "1 word" : `${n} words`);
  return (
    <>
      {(missing > 0 || need.longLines > 0) && (
        <div data-el="text-needs">
          {missing > 0 && (
            <Notice kind="info">
              <b>{missing === 1 ? "1 thing needs you" : `${missing} things need you`}</b>
              <br />
              {[
                need.noMeaningLines ? `${lineWord(need.noMeaningLines)} ${need.noMeaningLines === 1 ? "has" : "have"} no meaning` : "",
                need.noMeaningWords ? `${wordWord(need.noMeaningWords)} ${need.noMeaningWords === 1 ? "has" : "have"} no meaning` : "",
              ].filter(Boolean).join(" · ")}
            </Notice>
          )}
          {need.longLines > 0 && (
            <Notice kind="warn">
              {`${lineWord(need.longLines)} ${need.longLines === 1 ? "is" : "are"} long to practise. You can split ${need.longLines === 1 ? "it" : "them"}.`}
            </Notice>
          )}
        </div>
      )}
      {meaningsOptional && (
        <Help data-el="text-meanings-optional">This course is set to No translation, so meanings are optional. Learners never see them.</Help>
      )}
      {parts > 1 && (
        <Help data-el="text-parts">{`This text is long, so it will be saved as ${parts} texts of up to ${MAX_TEXT_LINES} lines each, in order.`}</Help>
      )}
      <h3 className="at-eyebrow at-mt5">{`The text · ${lineWord(draft.lines.length)}`}</h3>
      <Help>Tap words to hide them in the last exercise. Learners put them back, first from tiles, later by typing. Tap none and that exercise is not asked.</Help>
      <div className="at-textlines">
        {draft.lines.map((l, i) => {
          const many = l.ar.split(/\s+/).filter(Boolean).length;
          return (
            <div className="at-textline" key={l.id} data-el="text-line">
              <div className="at-addtop">
                <input
                  key={`${l.id}:${l.ar}`}
                  className="at-input at-addword"
                  {...script}
                  defaultValue={l.ar}
                  aria-label={`Line ${i + 1}`}
                  autoComplete="off"
                  onBlur={(e) => {
                    const v = e.currentTarget.value.replace(/\s+/g, " ").trim();
                    if (v && v !== l.ar) onDraft(setLineText(draft, i, v, cards, lang));
                  }}
                />
                {l.times > 1 && (
                  <span className="at-texttimes" aria-label={`In the text ${l.times} times`}>{`×${l.times}`}</span>
                )}
                <MoreMenu
                  label={`More for line ${i + 1}`}
                  title={`Line ${i + 1}`}
                  items={[
                    i < draft.lines.length - 1 && { label: "Join with the next line", icon: "add", onClick: () => onDraft(joinLines(draft, i, cards, lang)) },
                    many >= 2 && { label: "Split in two", icon: "edit", onClick: () => setSplitting(i) },
                    draft.lines.length > 1 && { label: "Remove this line", icon: "delete", danger: true, onClick: () => onDraft(removeLine(draft, i, cards, lang)) },
                  ]}
                />
              </div>
              <input className="at-input at-addpart" lang="en" dir="auto" placeholder={meaningHint} aria-label={`What line ${i + 1} means`}
                value={l.en} onChange={(e) => setLine(i, { en: e.target.value })} />
              <input className="at-input at-addpart" dir="auto" placeholder={translitHint(lang)} aria-label={`${lang.translitLabel} of line ${i + 1}`}
                value={l.lat} onChange={(e) => setLine(i, { lat: e.target.value })} />
              <HoleWords text={l.ar} holes={l.holes} lang={lang} onChange={(holes) => setLine(i, { holes })} />
              {wordCount(l.ar, lang) > long && <Help>Long to practise. Split it if you can.</Help>}
            </div>
          );
        })}
      </div>
      <h3 className="at-eyebrow at-mt5">The song (optional)</h3>
      <SongField
        song={draft.song || null}
        lang={lang}
        /* Another song, or none: the old one's timing goes with it (0.844). */
        onSong={(song) => onDraft(withSong(draft, song))}
        timing={{
          lines: draft.lines.map((l) => ({ id: l.id, text: l.ar, at: l.at || [] })),
          onMarks: (marks) => onDraft({
            ...draft,
            lines: draft.lines.map(({ at: _old, ...l }) => (marks[l.id] && marks[l.id].length ? { ...l, at: marks[l.id] } : l)),
          }),
        }}
      />
      {parts > 1 && <Help>{`This text is saved as ${parts} texts. Each one plays the same song.`}</Help>}
      <h3 className="at-eyebrow at-mt5">{`New words · ${kept.length}`}</h3>
      {draft.words.length ? (
        <>
          {draft.song ? (
            /* A song is one piece (0.850, the owner's 22a): its words are
               left out until the teacher puts one in. */
            <Help data-el="text-words-song">A song is learnt line by line, so its words don't become cards. Add the few worth practising on their own.</Help>
          ) : (
            <Help>These had no card. Each becomes a word card.</Help>
          )}
          <div className="at-textwords">
            {draft.words.map((w) => {
              const like = (alikeOf[w.id] || []).filter((c) => !(waved[w.id] || []).includes(c.id));
              return (
                <div className={`at-textword${w.off ? " off" : ""}`} key={w.id} data-el="text-word">
                  <div className="at-addtop">
                    <input className="at-input at-addword" {...script} value={w.ar} aria-label={`New word ${w.seen}`} autoComplete="off"
                      disabled={w.off} onChange={(e) => setWord(w.id, { ar: e.target.value })} />
                    <IconButton icon={w.off ? "add" : "remove"}
                      label={draft.song ? (w.off ? "Make a card of this word" : "Don't make a card of this word") : w.off ? "Bring this word back" : "Leave this word out"}
                      className="at-addremove" onClick={() => setWord(w.id, { off: !w.off, chosen: true })} />
                  </div>
                  {!w.off && w.ar !== w.seen && (
                    <div className="at-textseen">
                      <Help>In the text: <span {...script}>{w.seen}</span></Help>
                      <Button variant="ghost" size="sm" onClick={() => setWord(w.id, { ar: w.seen })}>Keep it as written</Button>
                    </div>
                  )}
                  {!w.off && (
                    <>
                      <input className="at-input at-addpart" lang="en" dir="auto" placeholder={meaningHint} aria-label={`What ${w.ar || w.seen} means`}
                        value={w.en} onChange={(e) => setWord(w.id, { en: e.target.value })} />
                      <input className="at-input at-addpart" dir="auto" placeholder={translitHint(lang)} aria-label={`${lang.translitLabel} of ${w.ar || w.seen}`}
                        value={w.lat} onChange={(e) => setWord(w.id, { lat: e.target.value })} />
                      {like.length > 0 && (
                        <LooksLike cards={like} lang={lang} modules={modules}
                          onDismiss={() => setWaved((now) => ({ ...now, [w.id]: (now[w.id] || []).concat(like.map((c) => c.id)) }))} />
                      )}
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </>
      ) : (
        <Help>Every word in this text already has a card.</Help>
      )}
      <p className="at-addsum" data-el="text-sum">
        {`${parts === 1 ? "1 text" : `${parts} texts`} · ${lineWord(draft.lines.length)} · ${kept.length === 1 ? "1 new word" : `${kept.length} new words`}${hidden > 0 ? ` · ${hidden === 1 ? "1 word" : `${hidden} words`} to hide` : ""}`}
      </p>
      {splitAt && splitting !== null && (
        <PickSheet title="Split in two" lede="Where the first line ends." onClose={() => setSplitting(null)}>
          {splitWords.slice(0, -1).map((wd, k) => (
            <SheetAction key={k} icon="edit"
              label={<span {...script}>{`${wd} | ${splitWords[k + 1]}`}</span>}
              onClick={() => {
                onDraft(splitLine(draft, splitting, k, cards, lang));
                setSplitting(null);
              }} />
          ))}
        </PickSheet>
      )}
    </>
  );
}

export type AddCardsResult = { saved: string[]; error?: string };

export type TextSaveResult = { draft: TextDraft; error?: string };
export type SavePlan = { title: string; drafts: boolean; progress: (done: number, total: number) => void };

export function AddCardsScreen({ lang, handle, keyFor, newDeck, cards = [], modules = [], onBack, onSave, onSaveText, meaningsOptional = false }: {
  lang: Lang;
  /** Every course the cards go to is set to No translation (0.848): a text's meanings may be left out. */
  meaningsOptional?: boolean;
  handle: string;
  /** The teacher's cards, for the note that a word looks like one they have (0.839). */
  cards?: Card[];
  /** The modules those cards may be in, for that note's line about each card. */
  modules?: Module[];
  /** Where the list is kept on this device while it is written. */
  keyFor: string;
  /** The deck to make, with its name to start from; absent when the cards go into a deck that exists. */
  newDeck?: { title: string };
  onBack: () => void;
  /** Saves the rows in order; answers which were saved, and why it stopped if it did. */
  onSave: (rows: Row[], plan: SavePlan) => Promise<AddCardsResult>;
  /** Saves a checked text: its words, its lines, then the text; answers the draft with every saved id, and why it stopped if it did (0.840). */
  onSaveText?: (draft: TextDraft, plan: SavePlan) => Promise<TextSaveResult>;
}) {
  const kept = useMemo(() => {
    try {
      return readKept(localStorage.getItem(keyFor), handle);
    } catch {
      /* No storage (private browsing): nothing kept, a fresh list. */
      return null;
    }
  }, [keyFor, handle]);
  const [rows, setRows] = useState<Row[]>(() => (kept && kept.rows.length ? kept.rows : [blankRow()]));
  const [title, setTitle] = useState(() => (kept && kept.title) || (newDeck ? newDeck.title : ""));
  const [open, setOpen] = useState<Record<string, AddPart[]>>({});
  const [picturing, setPicturing] = useState<string | null>(null);
  /* The row being recorded, on the screen every recording is made on. */
  const [recordingRow, setRecordingRow] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  const [saving, setSaving] = useState<{ done: number; total: number; drafts: boolean } | null>(null);
  const [note, setNote] = useState<{ kind: "error" | "warn"; text: string } | null>(null);
  /*
   * A text, as a second way in (0.840, the owner's 1a and 7a): its name,
   * what was pasted, and once checked, the draft of what it becomes. Kept
   * with the list, so going back or leaving loses nothing; a draft is kept
   * only while it is the draft of what is pasted.
   */
  const [mode, setMode] = useState<"list" | "text">(() => (kept && kept.mode) || "list");
  const [name, setName] = useState(() => (kept && kept.text ? kept.text.name : ""));
  const [raw, setRaw] = useState(() => (kept && kept.text ? kept.text.raw : ""));
  const [draft, setDraft] = useState<TextDraft | null>(() => (kept && kept.text && kept.text.lines.length ? kept.text : null));
  const mine = useMemo(() => (cards || []).filter((c) => !c.lang || c.lang === lang.id), [cards, lang]);
  const inputs = useRef(new Map<string, HTMLInputElement>());
  /*
   * The row whose box is to have the focus once drawn. A Screen draws once
   * in place and again at the app's root, so a box focused on the first
   * drawing is thrown away with it: the wish is held for a moment and
   * every drawing of that box takes it, the last one winning.
   */
  const pending = useRef<string | null>(null);
  const pendingTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const focusSoon = (id: string) => {
    pending.current = id;
    const el = inputs.current.get(id);
    if (el && el.isConnected) el.focus();
    if (pendingTimer.current) clearTimeout(pendingTimer.current);
    pendingTimer.current = setTimeout(() => { pending.current = null; }, 800);
  };
  /*
   * A box with the focus is put where it can be seen: under the screen's
   * head, above the pinned foot, and above an iPhone's keyboard, which
   * covers the page rather than shrinking it. Measured on an emulated
   * phone: with the keyboard up, every other new card's box landed behind
   * the Check button (see docs/DEBUGGING-on-a-phone.md).
   */
  const inView = (el: HTMLElement) => {
    const body = el.closest(".at-screenbody") as HTMLElement | null;
    const screen = el.closest(".at-screen");
    if (!body || !screen) return;
    const box = el.closest(".at-addrow") || el;
    const r = box.getBoundingClientRect();
    const head = screen.querySelector(".at-screenhead");
    const foot = screen.querySelector(".at-screenfoot");
    const vv = typeof window !== "undefined" ? window.visualViewport : null;
    const top = Math.max(head ? head.getBoundingClientRect().bottom : 0, body.getBoundingClientRect().top) + 8;
    const seen = vv ? vv.offsetTop + vv.height : window.innerHeight;
    const bottom = Math.min(foot ? foot.getBoundingClientRect().top : seen, seen) - 8;
    if (r.bottom > bottom) body.scrollTop += Math.min(r.bottom - bottom, r.top - top);
    else if (r.top < top) body.scrollTop -= top - r.top;
  };
  const boxRef = (id: string) => (el: HTMLInputElement | null) => {
    if (!el) {
      if (inputs.current.get(id) && !(inputs.current.get(id) as HTMLInputElement).isConnected) inputs.current.delete(id);
      return;
    }
    inputs.current.set(id, el);
    if (pending.current === id) el.focus();
  };

  /* Kept on every change, so Back loses nothing. */
  useEffect(() => {
    try {
      const text: TextDraft | null = draft && draft.raw === raw
        ? { ...draft, name }
        : name.trim() || raw.trim() ? { name, raw, lines: [], words: [] } : null;
      if (worthKeeping(rows) || text) {
        localStorage.setItem(keyFor, JSON.stringify({ handle, rows, title, mode, ...(text ? { text } : {}) }));
      } else localStorage.removeItem(keyFor);
    } catch {
      /* Private browsing, or no room: the list lasts as long as the screen. */
    }
  }, [rows, title, keyFor, handle, mode, name, raw, draft]);

  /* A fresh list opens on its first box. */
  if (mode === "list" && pending.current === null && !pendingTimer.current && !(kept && kept.rows.length) && rows[0]) {
    pending.current = rows[0].id;
    pendingTimer.current = setTimeout(() => { pending.current = null; }, 800);
  }
  useEffect(() => () => {
    if (pendingTimer.current) clearTimeout(pendingTimer.current);
  }, []);

  const patch = (id: string, change: Partial<Row>) =>
    setRows((now) => now.map((r) => (r.id === id ? { ...r, ...change } : r)));
  const isOpen = (id: string, part: AddPart) => (open[id] || []).includes(part);
  const toggle = (id: string, part: AddPart) =>
    setOpen((now) => {
      const was = now[id] || [];
      return { ...now, [id]: was.includes(part) ? was.filter((p) => p !== part) : was.concat([part]) };
    });

  /* Next on the keyboard, or Another card: the next row's box, a new row
     after the last. Drawn and focused in the same press, so a phone's
     keyboard stays up. */
  const next = (id: string) => {
    const at = rows.findIndex((r) => r.id === id);
    const after = rows[at + 1];
    if (after) {
      const el = inputs.current.get(after.id);
      if (el) el.focus();
      return;
    }
    const made = blankRow();
    pending.current = made.id;
    flushSync(() => setRows((now) => now.concat([made])));
    focusSoon(made.id);
  };
  const another = () => {
    const last = rows[rows.length - 1];
    if (last && !hasWord(last)) {
      const el = inputs.current.get(last.id);
      if (el) el.focus();
      return;
    }
    const made = blankRow();
    pending.current = made.id;
    flushSync(() => setRows((now) => now.concat([made])));
    focusSoon(made.id);
  };
  const remove = (id: string) =>
    setRows((now) => {
      const left = now.filter((r) => r.id !== id);
      return left.length ? left : [blankRow()];
    });

  /* A list pasted into a box: one card a line, the box's own first. */
  const pasted = (id: string, e: React.ClipboardEvent<HTMLInputElement>) => {
    const text = e.clipboardData ? e.clipboardData.getData("text") : "";
    if (!/[\r\n]/.test(text.trim())) return;
    const made = rowsFromPaste(text, lang);
    if (!made.length) return;
    e.preventDefault();
    setRows((now) => {
      const at = now.findIndex((r) => r.id === id);
      const here = now[at];
      if (!here) return now.concat(made);
      const [first, ...rest] = made;
      const fill = !hasWord(here) ? [{ ...here, ar: first.ar, en: here.en || first.en }, ...rest] : [here, ...made];
      return now.slice(0, at).concat(fill, now.slice(at + 1));
    });
  };

  /*
   * A word typed with its article, and a word like one the teacher has
   * (0.839): the same two notes the card editor gives a new card, under each
   * row. Neither stops anything. Keep and the cross put a note away for that
   * row while the screen is open; being told again after a reload is
   * harmless, so they are not kept.
   */
  const [whole, setWhole] = useState<Record<string, true>>({});
  const [waved, setWaved] = useState<Record<string, string[]>>({});
  const alikeOf = useMemo(() => {
    const out: Record<string, Card[]> = {};
    for (const r of rows) {
      if (!r.ar.trim() || !r.en.trim()) continue;
      const like = cardsLike(cards, { id: "", lang: lang.id }, { id: "", ar: r.ar, en: r.en, lat: "" } as any, (w) => plainWordOf(w, lang));
      if (like.length) out[r.id] = like;
    }
    return out;
  }, [rows, cards, lang]);

  const words = rows.filter(hasWord);
  const ready = words.filter((r) => rowReady(r, lang));
  const unready = words.length - ready.length;
  const enough = MIN_PAIR_MATES + 1;

  const save = async (drafts: boolean) => {
    if (saving) return;
    setNote(null);
    if (isOffline()) {
      setNote({ kind: "warn", text: "Publishing needs a connection. Your cards are kept here until you're back online." });
      return;
    }
    const going = words.slice();
    setSaving({ done: 0, total: going.length, drafts });
    const r = await onSave(going, {
      title: title.trim() || (newDeck ? newDeck.title : ""),
      drafts,
      progress: (done, total) => setSaving({ done, total, drafts }),
    });
    setSaving(null);
    if (r.error) {
      /* What went is out of the list; what did not is still here. */
      const gone = new Set(r.saved);
      setRows((now) => {
        const left = now.filter((x) => !gone.has(x.id));
        return left.length ? left : [blankRow()];
      });
      setNote({ kind: r.error === "offline" ? "warn" : "error",
        text: r.error === "offline" ? "Publishing needs a connection. Your cards are kept here until you're back online." : r.error });
      return;
    }
    try {
      /* A text being written beside the list stays (0.840). */
      if (name.trim() || raw.trim()) localStorage.setItem(keyFor, JSON.stringify({ handle, rows: [], mode: "text", text: { name, raw, lines: [], words: [] } }));
      else localStorage.removeItem(keyFor);
    } catch {
      /* Nothing to clear where nothing could be kept. */
    }
  };

  /*
   * The module's name: what the teacher typed, or for a text, the text's
   * name where they typed none (the module starts as "Lesson N").
   */
  const titled = !!title.trim() && (!newDeck || title.trim() !== newDeck.title);
  const deckTitle = mode === "text" && !titled && name.trim() ? name.trim() : title.trim() || (newDeck ? newDeck.title : "");

  /* A text, saved: what is already saved is skipped, so pressing Publish
     again after a dropped connection carries on where it stopped. */
  const saveText = async (drafts: boolean) => {
    if (saving || !draft || !onSaveText) return;
    setNote(null);
    if (isOffline()) {
      setNote({ kind: "warn", text: "Publishing needs a connection. Your text is kept here until you're back online." });
      return;
    }
    const going = { ...draft, name: name.trim() };
    const total = going.words.filter((w) => !w.off).length + going.lines.length + partsOf(going.lines).length;
    setSaving({ done: 0, total, drafts });
    const r = await onSaveText(going, {
      title: deckTitle,
      drafts,
      progress: (done, all) => setSaving({ done, total: all, drafts }),
    });
    setSaving(null);
    if (r.error) {
      setDraft(r.draft);
      setNote({ kind: r.error === "offline" ? "warn" : "error",
        text: r.error === "offline" ? "Publishing needs a connection. Your text is kept here until you're back online." : r.error });
      return;
    }
    try {
      /* The list being written beside the text stays. */
      if (worthKeeping(rows)) localStorage.setItem(keyFor, JSON.stringify({ handle, rows, title, mode: "list" }));
      else localStorage.removeItem(keyFor);
    } catch {
      /* Nothing to clear where nothing could be kept. */
    }
  };
  const checkText = () => {
    setNote(null);
    if (raw.length > MAX_TEXT_CHARS) {
      setNote({ kind: "warn", text: "That is too long for one text. Paste it in parts of up to 6,000 characters." });
      return;
    }
    setDraft((was) => (was && was.raw === raw ? { ...was, name: name.trim() } : draftFrom(name, raw, mine, lang)));
    setChecking(true);
  };

  const savingLabel = saving
    ? saving.total > 1 && saving.done < saving.total ? `Saving ${saving.done + 1} of ${saving.total}…` : "Saving…"
    : "";
  const label = (part: AddPart | "pic" | "rec"): string =>
    part === "en" ? "Meaning" : part === "desc" ? "Description" : part === "lat" ? lang.translitLabel : part === "rec" ? "Recording" : "Picture";

  /* A row's pictures, on the editor's own screen, over the list. */
  const picRow = picturing && !checking ? rows.find((r) => r.id === picturing) : null;
  const pictures = picRow ? (
    <ImageScreen
      title={picRow.ar.trim() ? `Pictures for ${picRow.ar.trim()}` : "Pictures"}
      images={picRow.images}
      onChange={(images) => patch(picRow.id, { images })}
      onClose={() => setPicturing(null)}
    />
  ) : null;
  const recRow = recordingRow && !checking ? rows.find((r) => r.id === recordingRow) : null;
  const recordings = recRow ? (
    <RecordingScreen
      lang={lang.id}
      name={recRow.ar.trim()}
      form={recRow}
      voices={recRow.voices}
      names={rows.flatMap((r) => Object.values(r.voices))}
      onChange={(next) => patch(recRow.id, next)}
      onClose={() => setRecordingRow(null)}
    />
  ) : null;

  if (checking && mode === "text" && draft) {
    const ok = canPublish({ ...draft, name }, lang, meaningsOptional);
    return (
      <Screen title="Check your text" onBack={() => setChecking(false)} backLabel="Back to the text" className="at-addcards"
        footer={
          <div className="at-addfoot">
            <Button variant="primary" wide disabled={!ok || !!saving} aria-busy={saving && !saving.drafts ? "true" : undefined}
              onClick={() => void saveText(false)}>
              {saving && !saving.drafts ? savingLabel : "Publish"}
            </Button>
            <button type="button" className="at-addquiet" disabled={!!saving || !name.trim() || !draft.lines.length} onClick={() => void saveText(true)}>
              {saving && saving.drafts ? savingLabel : "Save all as drafts instead"}
            </button>
          </div>
        }>
        <div data-el="text-check">
          <Notice kind={note ? note.kind : "info"}>{note ? note.text : null}</Notice>
          <TextCheck draft={draft} onDraft={setDraft} lang={lang} cards={mine} modules={modules} meaningsOptional={meaningsOptional} />
        </div>
      </Screen>
    );
  }

  if (checking) {
    return (
      <Screen title="Check your cards" onBack={() => setChecking(false)} backLabel="Back to the list" className="at-addcards"
        footer={
          <div className="at-addfoot">
            <Button variant="primary" wide disabled={!ready.length || !!saving} aria-busy={saving && !saving.drafts ? "true" : undefined}
              onClick={() => void save(false)}>
              {saving && !saving.drafts ? savingLabel : `Publish ${plural(ready.length, "card")}`}
            </Button>
            <button type="button" className="at-addquiet" disabled={!!saving} onClick={() => void save(true)}>
              {saving && saving.drafts ? savingLabel : "Save all as drafts instead"}
            </button>
          </div>
        }>
        <div data-el="add-check">
          <Notice kind={note ? note.kind : "info"}>{note ? note.text : null}</Notice>
          <div className="at-addchecklist">
            {words.map((r) => {
              const has = rowHas(r, lang);
              return (
                <button type="button" key={r.id} className="at-addcheckrow" data-el="add-check-row"
                  onClick={() => { focusSoon(r.id); setChecking(false); }}>
                  <b dir="auto" lang={lang.id} style={{ fontFamily: lang.fontStack, ...scriptVars(lang) }}>{r.ar.trim()}</b>
                  <span className={rowReady(r, lang) ? "at-addhas" : "at-addhas none"}>{rowReady(r, lang) ? has.join(" · ") : has.length ? `${has.join(" · ")} · nothing to ask yet` : "nothing yet"}</span>
                </button>
              );
            })}
          </div>
          <p className="at-addsum" data-el="add-check-sum">
            {ready.length === 1 ? "1 is ready." : `${ready.length} are ready.`}
            {unready > 0 ? ` ${unready === 1 ? "1 will be kept as a draft." : `${unready} will be kept as drafts.`}` : ""}
          </p>
        </div>
      </Screen>
    );
  }

  return (
    <>
    <Screen title="Add cards" onBack={onBack} backLabel="Back" className="at-addcards"
      footer={
        <div className="at-addfoot">
          {mode === "text" ? (
            <Button variant="primary" wide disabled={!name.trim() || !raw.trim()} onClick={checkText}>Check</Button>
          ) : (
            <Button variant="primary" wide disabled={!words.length} onClick={() => { setNote(null); setChecking(true); }}>
              {`Check ${plural(words.length, "card")}`}
            </Button>
          )}
        </div>
      }>
      <div data-el="add-cards">
        <Notice kind={note ? note.kind : "info"}>{note ? note.text : null}</Notice>
        {onSaveText && (
          <Tabs tabs={[["list", "A list"], ["text", "A text"]]} value={mode} label="What to add"
            onChange={(k) => { setNote(null); setMode(k === "text" ? "text" : "list"); }} />
        )}
        {newDeck && (
          <Field label="Goes into the deck">
            <input className="at-input" value={mode === "text" && !titled && name.trim() ? name : title} maxLength={120} aria-label="Goes into the deck"
              onChange={(e) => setTitle(e.target.value)} />
          </Field>
        )}
        {mode === "text" ? (
          <div data-el="add-text">
            <Field label="Name">
              <input className="at-input" value={name} maxLength={120} aria-label="Name" required
                onChange={(e) => setName(e.target.value)} />
            </Field>
            <Field label="Paste the song or text">
              <textarea className="at-input at-textpaste" rows={8} lang={lang.id} dir={raw ? "auto" : lang.direction}
                style={{ fontFamily: lang.fontStack, ...scriptVars(lang) }} data-el="text-paste" aria-label="Paste the song or text"
                value={raw} onChange={(e) => setRaw(e.target.value)} />
            </Field>
            <Help>The app cuts it into lines and finds the words that have no card. You check everything before anyone sees it.</Help>
          </div>
        ) : (
        <>
        <div className="at-addlist">
          {rows.map((r, i) => {
            const ticked = (part: AddPart | "pic" | "rec") =>
              part === "pic" ? r.images.length > 0 : part === "rec" ? rowHeard(r) : String(r[part] || "").trim() !== "";
            const chip = (part: AddPart | "pic" | "rec") => (
              <button type="button" key={part} className={`at-addchip${ticked(part) ? " on" : ""}`}
                aria-expanded={part === "pic" || part === "rec" ? undefined : isOpen(r.id, part)}
                onClick={() => (part === "pic" ? setPicturing(r.id) : part === "rec" ? setRecordingRow(r.id) : toggle(r.id, part))}>
                {ticked(part) ? `${label(part)} ✓` : `+ ${label(part)}`}
              </button>
            );
            return (
              <div className="at-addrow" key={r.id} data-el="add-row">
                <div className="at-addtop">
                  <input
                    ref={boxRef(r.id)}
                    className="at-input at-addword"
                    lang={lang.id}
                    dir={r.ar ? "auto" : lang.direction}
                    style={{ fontFamily: lang.fontStack, ...scriptVars(lang) }}
                    placeholder="Word or phrase"
                    aria-label={`Card ${i + 1}: word or phrase`}
                    enterKeyHint="next"
                    autoComplete="off"
                    value={r.ar}
                    onChange={(e) => patch(r.id, { ar: e.target.value })}
                    onPaste={(e) => pasted(r.id, e)}
                    onFocus={(e) => {
                      const el = e.currentTarget;
                      /* After the phone has had its own go at it. */
                      setTimeout(() => el.isConnected && inView(el), 60);
                    }}
                    onKeyDown={(e) => {
                      if (e.key !== "Enter" || e.shiftKey || (e.nativeEvent as KeyboardEvent).isComposing) return;
                      e.preventDefault();
                      next(r.id);
                    }}
                  />
                  <IconButton icon="close" label={`Remove ${rowName(r) || `card ${i + 1}`}`} className="at-addremove" onClick={() => remove(r.id)} />
                </div>
                {!whole[r.id] && hasArticle(r.ar, lang) && (
                  <PlainOffer word={r.ar} lang={lang}
                    onPlain={(plain) => patch(r.id, { ar: plain })}
                    onKeep={() => setWhole((now) => ({ ...now, [r.id]: true }))} />
                )}
                <div className="at-addchips">
                  {chip("en")}
                  {chip("desc")}
                  {chip("pic")}
                  {chip("rec")}
                  {chip("lat")}
                </div>
                {isOpen(r.id, "en") && (
                  <input className="at-input at-addpart" lang="en" dir="auto" placeholder="Meaning in English" aria-label={`Meaning of card ${i + 1}`}
                    value={r.en} onChange={(e) => patch(r.id, { en: e.target.value })} />
                )}
                {isOpen(r.id, "desc") && (
                  <div className="at-addpart">
                    <ScriptInput lang={lang} value={r.desc} label={`Description of card ${i + 1}`} placeholder={`A few words in ${lang.scriptLabel}`}
                      onChange={(v) => patch(r.id, { desc: v.slice(0, DESC_MAX) })} />
                  </div>
                )}
                {r.images.length > 0 && (
                  <div className="at-addpics">
                    {r.images.map((h) => <AddedPicture key={h} hash={h} />)}
                    <button type="button" className="at-addquiet" onClick={() => setPicturing(r.id)}>Change</button>
                  </div>
                )}
                {rowHeard(r) && <ClipList clips={voicedClips(r)} />}
                {isOpen(r.id, "lat") && (
                  <input className="at-input at-addpart" dir="auto" placeholder={translitHint(lang)} aria-label={`${lang.translitLabel} of card ${i + 1}`}
                    value={r.lat} onChange={(e) => patch(r.id, { lat: e.target.value })} />
                )}
                {(() => {
                  const like = (alikeOf[r.id] || []).filter((c) => !(waved[r.id] || []).includes(c.id));
                  return like.length ? (
                    <LooksLike cards={like} lang={lang} modules={modules}
                      onDismiss={() => setWaved((now) => ({ ...now, [r.id]: (now[r.id] || []).concat(like.map((c) => c.id)) }))} />
                  ) : null;
                })()}
              </div>
            );
          })}
        </div>
        <button type="button" className="at-deckadd at-addwide" onClick={another}>
          <Icon name="add" size={17} />
          Another card
        </button>
        {words.length < enough && <Help>{`${countWord(enough)} or more cards let every exercise work.`}</Help>}
        </>
        )}
      </div>
    </Screen>
    {pictures}
    {recordings}
    </>
  );
}

/* ------------------------------------------------------------------
   First steps (0.789)

   On Teaching's Home, above To do, for a teacher getting a class going:
   four rows, the first already done — the owner's 4a, 11a, 12a and 3d.
   When all four are done, one line for the rest of the day. Outside the
   To do section on purpose: that one holds no box and no green button.
   ------------------------------------------------------------------ */
function FirstStepsBlock({ name, mode, done, step3Open, onStep, onHide }: {
  name: string;
  mode: "list" | "done-line";
  done: boolean[];
  step3Open: boolean;
  onStep: (n: number) => void;
  onHide: () => void;
}) {
  if (mode === "done-line") {
    return (
      <section className="at-section at-firststeps" data-el="first-steps">
        <p className="at-fsdoneline"><Icon name="check" size={18} /> Your class is set up.</p>
      </section>
    );
  }
  /*
   * The same words throughout (0.791, the owner's answers 2–12): each step
   * says what to do, its action word underlined while it can be done, and
   * the whole open row answers a tap. A done step is plain text, struck
   * through, and does nothing; step 3 is greyed until step 2 is done.
   */
  const rows: { verb: string; rest: string; sub?: string }[] = [
    { verb: "Join", rest: " a course" },
    { verb: "Create", rest: " your first cards" },
    { verb: "Practise", rest: " as a student", sub: "A trial run, as if you were one of your students." },
    { verb: "Invite", rest: " your class" },
  ];
  const count = done.filter(Boolean).length;
  return (
    <section className="at-section at-coursesection at-firststeps" data-el="first-steps">
      <h3 className="at-sectionhead">{name ? `Welcome, ${name}` : "Welcome"}</h3>
      {/* The app's small-capitals label (0.793, the owner's 13b): under
          Welcome without competing with it. Hide at its right. */}
      <div className="at-fshead">
        <h3 className="at-eyebrow at-fscount">{`Get your class going\u00a0\u00b7\u00a0${count}\u00a0of\u00a04`}</h3>
        <button type="button" className="at-fshide" onClick={onHide}>Hide</button>
      </div>
      <div className="at-fslist">
        {rows.map((r, i) => {
          const n = i + 1;
          const shut = n === 3 && !step3Open;
          const words = (
            <span className="at-fstext">
              {done[i] || shut ? r.verb : <span className="at-fsverb">{r.verb}</span>}{r.rest}
              {r.sub ? <span className="at-fssub">{r.sub}</span> : null}
            </span>
          );
          const tick = <span className="at-fstick" aria-hidden="true">{done[i] ? <Icon name="check" size={16} /> : null}</span>;
          /* Done: a line to read, not a button. */
          if (done[i] || n === 1) {
            return (
              <div key={n} className="at-fsrow done" data-el="first-step" data-step={String(n)}>
                {tick}
                <span className="at-sr">Done: </span>
                {words}
              </div>
            );
          }
          return (
            <button type="button" key={n} className={`at-fsrow${shut ? " shut" : ""}`} data-el="first-step" data-step={String(n)}
              disabled={shut} onClick={() => onStep(n)}>
              {tick}
              {words}
            </button>
          );
        })}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------
   Invite your class (0.788)

   The course's invite link, to share or copy, and its student code; under
   them, the names of the students as they join (the owner's 7b and 8a:
   a link and a Share button, no QR code; names only). Looked at again
   every eight seconds while open, so a name appears soon after its
   student joins.
   ------------------------------------------------------------------ */
function InviteClass({ course, slug, refresh, onClose, onInvited }: {
  course: Course;
  slug: string;
  refresh: () => unknown;
  onClose: () => void;
  /** Said when the link or the code was shared or copied. */
  onInvited?: () => void;
}) {
  useLiveRefresh(refresh as () => void, 8000);
  const copy = useCopy();
  const code = String(course.code || "");
  const link = courseInviteLink(typeof window === "undefined" ? "" : window.location.origin, slug, code);
  const students = course.students || [];
  const nameOf = (h: string) => (course.people && course.people[h]) || h;
  const copyLink = async () => {
    if (await copy(link, "Invite link copied") && onInvited) onInvited();
  };
  /* The phone's own share sheet where there is one; copying otherwise, or
     when sharing fails for any reason but the teacher closing the sheet. */
  const share = async () => {
    const nav = typeof navigator === "undefined" ? null : (navigator as Navigator & { share?: (d: ShareData) => Promise<void> });
    if (nav && typeof nav.share === "function") {
      try {
        await nav.share({ title: course.title, text: `Join ${course.title} on ManyTongues`, url: link });
        if (onInvited) onInvited();
        return;
      } catch (e) {
        if (e && (e as Error).name === "AbortError") return;
        /* Refused or unsupported for this link: copied instead, below. */
      }
    }
    await copyLink();
  };
  return (
    <Screen title="Invite your class" onBack={onClose} backLabel="Back" className="at-invite">
      <div data-el="invite-class">
        <BeforeInviting>
        <Help>Send this to your class. Opening it joins the course.</Help>
        <div className="at-codebox long">
          <b data-el="invite-link">{link}</b>
        </div>
        <div className="at-invitebtns">
          <Button variant="primary" wide icon="upload" disabled={!code} onClick={() => void share()}>Share link</Button>
          <Button wide icon="copy" disabled={!code} onClick={() => void copyLink()}>Copy link</Button>
        </div>
        <p className="at-invitecode">
          <span>Or the code: <b>{code}</b></span>
          <IconButton icon="copy" label="Copy the student code" className="at-invitecopy" disabled={!code}
            onClick={() => void copy(code, "Student code copied").then((ok) => { if (ok && onInvited) onInvited(); })} />
        </p>
        </BeforeInviting>
        <div className="at-invitejoined" data-el="invite-joined">
          {students.length ? (
            <>
              <p className="at-label">{`${students.length} ${students.length === 1 ? "has" : "have"} joined`}</p>
              <div className="at-invitees">
                {students.map((h) => <span className="at-invitee" key={h}>{nameOf(h)}</span>)}
              </div>
            </>
          ) : (
            <Help>Nobody has joined yet.</Help>
          )}
        </div>
      </div>
    </Screen>
  );
}

/* ------------------------------------------------------------------
   Share a module with a student (0.848)

   The students who have this module, each with a Share button that hands
   the phone's share sheet a message and that student's own link: it signs
   them in and opens the module's page. The answer carries sign-in codes,
   so it lives in this screen's state alone and is never kept anywhere.
   ------------------------------------------------------------------ */
type ShareRow = { handle: string; name: string; linkKey: string; why: string };
const SHARE_WHY: Record<string, string> = {
  "runs-space": "Runs this space, so signs in with a key and has no link.",
  "many-spaces": "Is in another space too. A link would open that one as well, so there is none.",
  "no-links": "Sign-in links are not set up on this site.",
};
function ShareModule({ module, onClose }: { module: Module; onClose: () => void }) {
  const copy = useCopy();
  const [answer, setAnswer] = useState<{ slug: string; draft: boolean; students: ShareRow[] } | null>(null);
  const [failed, setFailed] = useState("");
  const [shared, setShared] = useState<Set<string>>(() => new Set());
  const [tries, setTries] = useState(0);
  useEffect(() => {
    let live = true;
    setFailed("");
    API.moduleShare(String(module.id)).then(
      (r: any) => {
        if (!live) return;
        setAnswer({ slug: String(r.slug || ""), draft: !!r.draft, students: Array.isArray(r.students) ? r.students : [] });
      },
      (e: unknown) => { if (live) setFailed(API.explain(e)); },
    );
    return () => { live = false; };
  }, [module.id, tries]);
  const share = async (row: ShareRow) => {
    if (!answer) return;
    const link = moduleShareLink(typeof window === "undefined" ? "" : window.location.origin, answer.slug, String(module.id), row.linkKey);
    const message = `${row.name}, this is your private link to practice ${module.title} on ManyTongues. Keep it to yourself, because it opens your account.\n${link}`;
    const done = () => setShared((prev) => new Set(prev).add(row.handle));
    const nav = typeof navigator === "undefined" ? null : (navigator as Navigator & { share?: (d: ShareData) => Promise<void> });
    if (nav && typeof nav.share === "function") {
      try {
        /* The text alone, so no app puts a title before it or moves the link. */
        await nav.share({ text: message });
        done();
        return;
      } catch (e) {
        if (e && (e as Error).name === "AbortError") return;
        /* Refused or unsupported: copied instead, below. */
      }
    }
    if (await copy(message, `Link copied for ${row.name}`)) done();
  };
  const unit = isPathUnit(module);
  return (
    <Screen title="Share with a student" onBack={onClose} backLabel="Back">
      <div data-el="share-module">
        <Help>{`Each link signs one student in and opens ${module.title}. Send it to that student alone, never to a group.`}</Help>
        {unit && <Help>If a student has not reached this unit yet, the link lets them practice it anyway.</Help>}
        {failed ? (
          <>
            <Notice kind="error">{failed}</Notice>
            <Button onClick={() => { setAnswer(null); setTries((n) => n + 1); }}>Retry</Button>
          </>
        ) : !answer ? (
          <Notice kind="busy">Loading…</Notice>
        ) : answer.draft ? (
          <Help>Students do not have this unit yet. Publish it in a course first.</Help>
        ) : !answer.students.length ? (
          <Help>No student is on a course with this module yet.</Help>
        ) : (
          <div data-el="share-students">
            {answer.students.map((row) => (
              <div className="at-item at-rosterrow" key={row.handle} data-el="share-student" data-handle={row.handle}>
                <div className="grow">
                  <div className="en">{row.name}</div>
                  {row.linkKey ? null : <Help>{SHARE_WHY[row.why] || SHARE_WHY["no-links"]}</Help>}
                </div>
                <span className="at-sharemod-end">
                  {!row.linkKey ? (
                    <span className="at-sharemod-note">No link</span>
                  ) : shared.has(row.handle) ? (
                    <>
                      <span className="at-sharemod-note">Shared ✓</span>
                      <Button size="sm" variant="ghost" aria-label={`Share with ${row.name} again`} onClick={() => void share(row)}>Share again</Button>
                    </>
                  ) : (
                    <Button icon="upload" aria-label={`Share with ${row.name}`} onClick={() => void share(row)}>Share</Button>
                  )}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </Screen>
  );
}

/* The columns last switched from Teaching, and what the account said when
   they were (0.851) — see TeachSpace. */
let COLUMNS_SET: { from: string; cols: Record<string, string[]> } | null = null;

export function TeachSpace({ account, spaceName: shownName, setsOn = false, improveOn = true, columnsOn, languages, settings, langsOff, onLangChoices, onTry, onTryStudent, onInvited, firstSteps, firstStepsForced = false, onFirstSteps, onHideFirstSteps, onFirstStepsShown, resume, onResend, onClose, personalOnly = false }: {
  account: User;
  /** The name of the space on screen — for an App admin, the one at the
      address rather than their own. */
  spaceName?: string | null;
  /** Whether this space offers personal sets (0.683): the App admin's
      choice, off unless they switched it on. */
  setsOn?: boolean;
  /** Whether holding a module's Quality tab opens Improve (0.858): the App
      admin's choice, on unless they switched it off. */
  improveOn?: boolean;
  /** The optional columns this space switched on, by language (0.851). */
  columnsOn?: Record<string, string[]>;
  /** A learner's My space (0.545): only their own decks and cards, no courses. */
  personalOnly?: boolean;
  languages: Record<LangId, Lang>;
  settings?: any;
  /* The languages switched off by the switch above the space, which lives
     in the app's own bar rather than in here — see onLangChoices. */
  langsOff?: LangId[];
  /* Told which languages this space holds, so that switch has something to
     offer; told nothing is held on the way out. */
  onLangChoices?: (choices: LangChoice[]) => void;
  onTry?: (plan: { items: any[], exercise: any, back: any, modules?: Module[] }) => void;
  /** Try it as a student (0.787): a session over these cards, as a student
      of the course gets it. Answers whether one could be started. */
  onTryStudent?: (plan: { items: any[]; modules?: Module[]; practice?: CoursePractice | null; back?: any }) => boolean;
  /** The course's invite link or code was shared or copied (0.788). */
  onInvited?: (courseId: string) => void;
  /** First steps on Home (0.789): what the device remembers of them, kept by the app. */
  firstSteps?: FirstStepsKept;
  /** Brought back from the You menu. */
  firstStepsForced?: boolean;
  onFirstSteps?: (patch: Partial<FirstStepsKept>) => void;
  onHideFirstSteps?: () => void;
  /** Told whether there is a course to have them for, and whether they show. */
  onFirstStepsShown?: (state: { hasCourse: boolean; showing: boolean }) => void;
  resume?: { cardId?: string; tab?: string; deckId?: string | null; courseId?: string | null; unitCourse?: string | null } | null;
  /* Sends a recording the server lacks from this device, where the device
     still has it. True when it went up. */
  onResend?: (hash: string) => Promise<boolean>;
  onClose: () => void;
}) {
  /* The space's optional columns — Arabic's feminine plurals (0.851) — as
     last told, or as a tick here just set them. Set for the whole app on
     every render of Teaching, before anything below reads a table. */
  const columnsKey = JSON.stringify(columnsOn || {});
  /* A tick set here outlives Teaching being closed and opened again, while
     the account on screen still holds what it held before it. */
  const [columns, setColumnsHere] = useState<Record<string, string[]>>(() =>
    COLUMNS_SET && COLUMNS_SET.from === columnsKey ? COLUMNS_SET.cols : columnsOn || {});
  const setColumns = (f: (c: Record<string, string[]>) => Record<string, string[]>) =>
    setColumnsHere((c) => {
      const cols = f(c);
      COLUMNS_SET = { from: columnsKey, cols };
      return cols;
    });
  useEffect(() => {
    if (COLUMNS_SET && COLUMNS_SET.from === columnsKey) return;
    setColumnsHere(columnsOn || {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [columnsKey]);
  setColumnSwitches(switchesOf(columns));
  /* What this space was showing when it was last left — see lastShown.
     Asked once, at the first render: recall forgets another person's
     contents when it is asked for them, which is not something to do
     again on every keystroke. */
  const held: React.MutableRefObject<{ courses: Course[], decks: Module[], cards: Card[] } | null> = useRef(null);
  if (held.current === null) {
    held.current = recallSpace("teach", account.handle) || false;
    /* And who spoke here, as last known: another space's voices are not this one's. */
    setVoicesHere(readVoices(held.current && (held.current as any).voices));
  }
  const last: { courses: Course[], decks: Module[], cards: Card[] } | null = held.current || null;
  /* Coming back from a trial: the tab, the deck and the card that was
     being read, in that order — the card sits on top of the screen it was
     opened from, and closing it has to land somewhere that makes sense.
     Read from the prop at the first render only, so this is where the
     teacher was rather than where they have since gone. */
  const back = useRef(resume || null).current;
  const [tab, setTab] = useState((back && back.tab) || (personalOnly ? "decks" : "courses"));
  const [courses, setCourses] = useState<Course[]>(last ? last.courses : []);
  /* Everything this person may work on, both sides; `decks` and `cards`
     below are the side on screen (0.545): the space's, or My space. Every
     write goes through the setters, whole or by function, so the side not
     on screen is never lost. */
  const [allModules, setModules] = useState<Module[]>(last ? unlockedModules(last.decks) : []);
  const [side, setSide] = useState<"space" | "mine">(personalOnly ? "mine" : "space");
  const mineSide = side === "mine";
  /* A My space deck on its way into the space, and the courses ticked for it. */
  const [toSpace, setToSpace] = useState<{ deck: Module; move: boolean } | null>(null);
  const [toCourses, setToCourses] = useState<string[]>([]);
  /* A My space card on its way into a deck of the space, and that deck. */
  const [cardToSpace, setCardToSpace] = useState<{ card: Card; move: boolean } | null>(null);
  const [cardModule, setCardModule] = useState("");
  /* The space's own name on the toggle (0.549), cut short when long, in full on hover. */
  const spaceName = shownName || (account.org && typeof account.org === "object" && account.org.name) || "Space";
  const modules = useMemo(() => allModules.filter((d) => !!d.personal === mineSide), [allModules, mineSide]);
  /* See useRun. A locked deck the server kept as it was outranks "done":
     the teacher asked for a change that did not all happen. */
  const { run, busy, setBusy, error, setError } = useRun({
    snackErrors: true,
    before: () => lockedHits.current.clear(),
    instead: () => (lockedHits.current.size ? lockedNote(lockedHits.current) : null),
  });

  const [courseView, setCourseView] = useState<any | null>((back && back.courseId) || null);
  /* A course's new name while an administrator renames it (0.753). */
  const [courseDraft, setCourseDraft] = useState<string | null>(null);
  useEffect(() => { setCourseDraft(null); }, [courseView]);
  /* Which part of the open course is on screen (0.693, the owner's 4b):
     Modules (named Course until 0.750), People or Exercises. Each course
     opens on Modules. */
  const [courseTab, setCourseTab] = useState("course");
  /* The unit Move units was opened on (0.750), while it is open. */
  const [movingUnit, setMovingUnit] = useState<string | null>(null);
  useEffect(() => {
    setCourseTab("course");
    setMovingUnit(null);
  }, [courseView]);
  /* The course a unit's page was opened from (0.616): the course its
     quality is read in. Publishing and the checklist left the unit's
     page in 0.740; its place in each course is said there and arranged
     on the course's screen. */
  const [unitCourse, setUnitCourse] = useState<string | null>((back && back.unitCourse) || null);
  /* The course picker on a unit's page: its amber box's button, or Add
     to another course in its three dots (0.740). */
  const [pickingCourse, setPickingCourse] = useState(false);
  /* The decks a course is still saving, and which way: shown on the
     deck's row as "Adding…" or "Removing…" until the server answers, and
     not tappable meanwhile, so a second tap cannot undo the first. */
  const [moduleSaving, setModuleSaving] = useState<Record<string, "add" | "drop">>({});
  /* Cards and word sets on their way out of a deck: a ring where their
     Remove was until the server answers, and no second Remove meanwhile. */
  const [leaving, setLeaving] = useState<Set<string>>(() => new Set());
  /* Add existing cards' Done while it saves: how many of the cards that
     change have been saved, said on the button. */
  const [applying, setApplying] = useState<{ done: number; total: number } | null>(null);
  const [openModule, setOpenModule] = useState<any | null>((back && back.deckId) || null);
  /* A song opened in the module's list, its lines and words under it (0.850). */
  const [songOpen, setSongOpen] = useState<string | null>(null);
  useEffect(() => setSongOpen(null), [openModule]);
  /* The personal sets, and the decks they name as lists, with the cards
     each holds — what a trial of a set's picture is set up from (0.632). */
  const setModulesForTrial = (): Module[] => {
    const sets = modules.filter((d) => d.set);
    const wanted = new Set(sets.flatMap((d) => [d.id, ...((d.set && d.set.lists) || [])]));
    return modules
      .filter((d) => wanted.has(d.id))
      .map((d) => ({ ...d, cardIds: allCards.filter((c) => (c.decks || []).includes(d.id)).map((c) => String(c.id)) }));
  };
  const [allCards, setCards] = useState<Card[]>(last ? last.cards : []);
  /* Whether the server has answered since this opened (0.789): until it
     has, the courses are what was kept, and may predate their students. */
  const [pulled, setPulled] = useState(false);
  const cards = useMemo(() => allCards.filter((c) => !!c.personal === mineSide), [allCards, mineSide]);
  /*
   * Try it as a student (0.787): the cards a student of these decks gets
   * (see try-as-student.ts), as a student's device holds them, handed to
   * the learner's screen with the course's switches and the way back.
   */
  const studentCards = (decks: Module[], via: Course[]): Card[] => trialCards(decks, allCards, via);
  const tryStudent = (decks: Module[], via: Course[], back: Record<string, unknown>, course?: Course) => {
    if (!onTryStudent) return;
    const picked = studentCards(decks, via);
    if (!picked.length) return;
    onTryStudent({
      items: picked.map((c) => cardToItem(c, "", "", "", freshStates)),
      modules: setModulesForTrial(),
      practice: course ? readPractice(course.practice) : null,
      back,
    });
  };
  /* Which recordings those cards name that the server does not hold, told
     with the cards. Set for the screens that show it as this renders —
     see setLostRecordings. */
  const [missingClips, setMissingClips] = useState<string[]>((last && (last as any).missingClips) || []);
  setLostRecordings(missingClips);
  /* And forgotten on the way out, so nothing outside Teaching says it. */
  useEffect(() => () => setLostRecordings([]), []);
  const lostCards = useMemo(() => {
    const lost = new Set(missingClips);
    return lost.size ? cards.filter((c) => recordingsOfCard(c).some((h) => lost.has(h))).length : 0;
  }, [cards, missingClips]);
  /* Held in a ref so the fetch below, which runs once as this opens, does
     not start again whenever the parent draws a new function. */
  const resend = useRef(onResend);
  resend.current = onResend;
  /* The ones this device has already tried to send, once each per visit. */
  const resent = useRef(new Set<string>());
  /* The same, for a save to compare against — see touchedBy. */
  const cardsNow = useRef(cards);
  cardsNow.current = cards;
  /* Whether the list of cards holding more than one meaning is open — see
     MeaningSplits. */
  const [splitting, setSplitting] = useState(false);
  /* The card being edited, with the decks it is to land in. null when the
     editor is shut. */
  const [editing, setEditing] = useState<{
    card: Card | null;
    decks: string[];
    lang?: LangId;
    /* Which of the three is being made, where a card is being made — the
       answer given on the way in, before the editor opened. A card that
       exists says what it is itself. */
    making?: CardShape;
    draft?: Record<string, any>;
    /* When this card was opened, where one editor hands straight on to
       the next — another meaning, another word, a card the Meanings block
       names. The editor is drawn afresh for it, rather than keeping the
       card it was just showing. */
    opened?: number;
    /* A card read rather than edited: the same editor, locked — see
       CardEditor's `locked`. How a card opens from a list, a deck, a
       report or a trial; Edit unlocks it in place. */
    locked?: boolean;
    /* A word card made from the untaught suggestion (0.828): the sentences
       it was found in, linked to it once it is saved, so they count for
       it as an added card's do. */
    linkInto?: { id: string; line?: number }[];
    /* A copy being made (0.930): the card it was made from. */
    copyOf?: string;
  } | null>(() => {
    /* On the way back from a trial, the card the trial was asked about,
       found in the copy this space had in hand when it left — nothing to
       fetch, it is the same list the button was pressed from, kept across
       the round trip. */
    const c = back && back.cardId && last
      ? (last.cards || []).find((x: Card) => x.id === back.cardId) || null
      : null;
    return c ? { card: c, decks: c.decks || [], locked: true } : null;
  });
  /*
   * A card being started: which decks it is going into, and which language
   * it is in, both known by the time the button is pressed or asked for
   * first where they are not. It opens straight onto the Basic tab as a
   * word; a sentence or a scene is chosen on the Content tab — see
   * opensAdvanced in card-editor.tsx.
   */
  const setMaking = (m: { decks: string[]; lang?: LangId } | null) => {
    /* `opened` so a card already on screen is not reused: the editor is
       keyed on it, and a new card starts from nothing. */
    if (m) setEditing({ card: null, decks: m.decks, lang: m.lang, making: "word", opened: Date.now() });
  };

  /* Saves the server refused when they were sent from the queue, named
     until the teacher dismisses them (0.580, audit finding 5) — whichever
     part of the app sent them (0.669). How many cards are waiting is the
     You menu's to say now, with everything else waiting to sync. */
  const [lastDropped, setLastDropped] = useState(droppedCards);
  useEffect(() => watchDropped(setLastDropped), []);
  /* The teacher's own number systems, one per language they teach. Read
     when the screen that edits them is opened rather than on every visit
     to the card list: it is one request and most visits never want it. */
  const [systems, setSystems] = useState<{
    numbers: NumberSystem[];
    times: TimeSystem[];
    /* Which version of each a teacher signed off — see sign-system. */
    signed?: Record<string, number | null>;
  } | null>(null);
  const [naming, setNaming] = useState<"new" | null>(null);
  /* The course a new module is being made for, from To do on Home
     (0.695): it is made in that course's language and put in it. */
  const [namingFor, setNamingFor] = useState<Course | null>(null);
  /* What kind of module naming makes: chosen on a sheet first (0.633,
     back in 0.722 after 0.710 took it out), except in My space, where
     only a deck can be made. */
  const [choosingKind, setChoosingKind] = useState(false);
  const [newKind, setNewKind] = useState<NewKind>("deck");
  const newModule = () => {
    setNewKind("deck");
    if (mineSide) setNaming("new");
    else setChoosingKind(true);
  };
  const [confirm, setConfirm] = useState<Pending | null>(null); // whatever is awaiting a yes
  /* Open a card to read it: the editor, locked. */
  const openCard = (c: Card | null | undefined) => {
    if (c) setEditing({ card: c, decks: c.decks || [], locked: true, opened: Date.now() });
  };
  const [selCards, setSelCards] = useState(() => new Set<string>());
  const [cardAction, setCardAction] = useState<"add" | "remove" | null>(null); // "add" | "remove"
  /* The same two-way question for group tags: which to put on the
     selected cards or take off them, and the name of one being made on the
     spot. See tagActionScreen. */
  const [tagAction, setTagAction] = useState<"add" | "remove" | null>(null);
  /* Changing the status of the selected cards: the screen is open while
     this is set, holding the status chosen on it, if any yet. See
     statusActionScreen. */
  const [statusAction, setStatusAction] = useState<null | { to: "draft" | "review" | "published" | null; asking?: boolean }>(null);
  const [pickedTags, setPickedTags] = useState<string[]>([]);
  const [newTagName, setNewTagName] = useState("");
  const [newCardLang, setNewCardLang] = useState<LangId | null>(null);
  /* The language whose numbers are being filled in, where one is.
     A language rather than a deck: the words a language builds its numbers
     out of are a fact about the language, not about any one deck, and the
     same eleven words serve every deck written in it. */
  const [numbering, setNumbering] = useState<LangId | null>(null);
  /* Which language's pronouns are open. */
  const [pronouning, setPronouning] = useState<LangId | null>(null);
  /* Which group of the people it opens on, or 0 for the list of them. */
  const [peopleStep, setPeopleStep] = useState(0);
  /* Which language's endings are open (0.851), and whether the picker of
     words to practise them on is up. */
  const [ending, setEnding] = useState<LangId | null>(null);
  const [endingPick, setEndingPick] = useState(false);
  /* Whose set is open from Material's Word sets (0.696): another teacher's
     shared set, or null for the teacher's own. Read by the pronouns and the
     numbers screens alike, and cleared as either closes. */
  const [setOwner, setSetOwner] = useState<string | null>(null);
  /* Every teacher's word sets shared with the space, for Material's Word
     sets screen (0.696) — fetched as it opens, and again after a save. */
  const [spaceSets, setSpaceSets] = useState<{ pronouns: API.SharedPronouns[]; endings: API.SharedPronouns[]; numbers: API.SharedNumbers[]; school: API.SchoolSets } | null>(null);
  const loadSpaceSets = useCallback(async () => {
    const r = await API.spaceWordSets();
    setSpaceSets({ pronouns: r.pronouns || [], endings: r.endings || [], numbers: r.numbers || [], school: r.school || { numbers: {}, pronouns: {} } });
  }, []);
  /* A teacher's own set on its way into the space's Material, awaiting a yes. */
  const [sharing, setSharing] = useState<WordSet | null>(null);
  /* The Word sets screen (0.569), off the Cards tab: every set, each
     language's under its name, which is where Numbers and Pronouns are
     opened from. It replaced an icon for each and a "Which language?" step
     before either. */
  /* Material's Word sets lists every teacher's shared sets (0.696): fetched
     each time the tab opens, so a set shared from another device is there. */
  useEffect(() => {
    if ((tab !== "wordsets" && tab !== "recordings") || mineSide) return;
    void loadSpaceSets().catch((e) => setError(API.explain(e)));
  }, [tab, mineSide, loadSpaceSets, setError]);
  /* Fetched already on Cards, the tab beside it, the first time (0.777):
     a swipe from Cards brings Word sets in with the finger, and it used to
     come in saying "Fetching…", its list arriving once the swipe was over. */
  useEffect(() => {
    if (tab !== "cards" || mineSide || spaceSets) return;
    void loadSpaceSets().catch(() => {});
  }, [tab, mineSide, spaceSets, loadSpaceSets]);
  /* And when a module of the space is open (0.758): its number entries
     show the first words of the set its course uses, which may be another
     teacher's. Quietly: the entries say less without it, nothing breaks. */
  useEffect(() => {
    if (!openModule || mineSide || spaceSets) return;
    void loadSpaceSets().catch(() => {});
  }, [openModule, mineSide, spaceSets, loadSpaceSets]);
  /* The open deck, being edited: null while it is only read. */
  const [moduleDraft, setModuleDraft] = useState<ModuleDraft | null>(null);
  const [discardingModule, setDiscardingModule] = useState(false);
  /* Which tab the open module's screen is on (0.753, the owner's 14a):
     its cards, its courses, or its quality. */
  const [moduleTab, setModuleTab] = useState("cards");
  /* The module whose Improve screen is open (0.857). */
  const [improving, setImproving] = useState<string | null>(null);
  /* The panel the green + opens inside a module (0.736): a new card or
     cards the teacher already has. */
  const [addingHow, setAddingHow] = useState(false);
  /* Add cards (0.786): the screen of several new cards, for a course that
     needs a deck made for them or for a deck that exists. */
  const [addingCards, setAddingCards] = useState<{ courseId?: string; deckId?: string } | null>(null);
  /* Invite your class (0.788): the course whose invite screen is open. */
  const [inviting, setInviting] = useState<string | null>(null);
  /* Share with a student (0.848): the module whose share screen is open. */
  const [sharingModule, setSharingModule] = useState<string | null>(null);
  /* The module whose recordings are open over its page (0.913). */
  const [recordingModule, setRecordingModule] = useState<string | null>(null);
  /* The deck Add cards made, kept so that a save stopped part way and
     tried again goes on into the same deck rather than making another. */
  const addedDeck = useRef<{ courseId: string; deckId: string } | null>(null);
  /* Both belong to the module that was open: another module, or none,
     starts without them, however it was left. */
  useEffect(() => { setModuleTab("cards"); setAddingHow(false); setImproving(null); }, [openModule]);
  /* The picker a deck's screen opens to add
     cards the teacher already has: what is ticked, held until Done. */
  const [adding, setAdding] = useState<{ ids: string[] } | null>(null);
  /* Add word sets (0.808, the owner's 1a, 2a): a panel of the language's
     word sets, each in or out of the module as it is tapped. */
  const [addingSets, setAddingSets] = useState(false);
  const [setSaving, setSetSaving] = useState<Record<string, "add" | "drop">>({});
  /* Already teaching something? Then this is a rare errand, folded away. */
  const [joinNote, setJoinNote] = useState("");
  const [selModules, setSelModules] = useState(() => new Set<string>());
  /* What the Export screen is about to put in a file, or null. */
  const [exportAsk, setExportAsk] = useState<ExportAsk | null>(null);
  /* Whether the Import screen is open. */
  const [importing, setImporting] = useState(false);
  const [moduleAction, setModuleAction] = useState<"add" | "remove" | null>(null); // "add" | "remove"
  const [pickedModules, setPickedModules] = useState<string[]>([]);
  /* The name of a deck being made from the add-to-a-deck screen, or null
     when nothing is being made. "" is a form that is open and empty, which
     is not the same as no form at all. */
  const [pickedCourses, setPickedCourses] = useState<string[]>([]);
  /* The card whose sentences are being reviewed — it takes over the
     screen, like the editor. Reports from students are not here at all:
     they are read in the admin space alone, even by an admin who also
     teaches, so this space neither shows nor announces them. */
  const [reviewing, setReviewing] = useState<Card | null>(null);
  /* As in AdminSpace: whether it worked, for the poll's own backoff. A
     partial answer counts as a failure for that purpose — something is
     wrong out there — while still putting on screen whatever did arrive. */
  /* A reload that could not reach the server: the snackbar's Retry
     reloads (0.636). Only one asked for — a background poll that fails
     says nothing, and one that works lets go of the failure. */
  const reach = useReach();
  const refreshRef = useRef<(background?: boolean) => Promise<boolean>>(async () => false);
  const refresh = useCallback(async (background: boolean = false) => {
    if (!background) setBusy(true);
    try {
      /* pullTeaching takes what arrives and says what didn't, so a failing
         call leaves the rest of the screen standing. It is the same fetch
         Sync now makes for this space when it is not the one open. */
      let fresh = await pullTeaching(account.handle);
      /* A recording the server lacks may still be on this device — made
         here, or heard here before it went missing. Sent up again without
         asking, and the cards asked for again if any went, so the teacher
         is only told about the ones nothing here can fix. */
      const sendAgain = resend.current;
      if (sendAgain && fresh.missingClips.length) {
        let sent = 0;
        for (const h of fresh.missingClips) {
          if (resent.current.has(h)) continue;
          resent.current.add(h);
          if (await sendAgain(h).catch(() => false)) sent += 1;
        }
        if (sent) fresh = await pullTeaching(account.handle);
      }
      setCourses(fresh.courses);
      setModules(unlockedModules(fresh.decks));
      setCards(fresh.cards);
      setMissingClips(fresh.missingClips);
      /* Part of it may have failed while the rest arrived. */
      if (!fresh.failed) {
        setPulled(true);
        reach.ok();
        setError("");
      } else if (!background) {
        const failed = fresh.failed;
        setError(reach.caught(failed, () => refreshRef.current()) ? LOAD_UNREACHED : API.explain(failed));
      }
      return !fresh.failed;
    } catch (e) {
      if (!background) {
        setError(reach.caught(e, () => refreshRef.current()) ? LOAD_UNREACHED : API.explain(e));
      }
      return false;
    } finally {
      if (!background) setBusy(false);
    }
  }, [account.handle, setBusy, setError, reach]);
  refreshRef.current = refresh;

  /* See AdminSpace: how this mount arrived, read once. Arriving with the
     last contents means the check for what has changed runs quietly. */
  const arrivedWithSomething = useRef(Boolean(last));
  useEffect(() => {
    refresh(arrivedWithSomething.current);
  }, [refresh]);

  /* Fed from the state, so a card saved or a deck renamed is what comes
     back next time, not what the last fetch happened to return. */
  useEffect(() => {
    rememberSpace("teach", account.handle, { courses, decks: modules, cards, missingClips, voices: voicesHere() });
  }, [account.handle, courses, modules, cards, missingClips]);

  /* What Sync now fetched for this space, when this space is the one being
     looked at. See AdminSpace. */
  useFreshSpace("teach", account.handle, (shown) => {
    setCourses(shown.courses);
    setModules(unlockedModules(shown.decks));
    setCards(shown.cards);
    setError("");
  });

  /* Courses are changed by the administrator elsewhere. Without this, a course
     that has been deleted — and the decks and cards that went with it — stays
     on screen until the app is reloaded. */
  const backgroundRefresh = useCallback(() => refresh(true), [refresh]);
  useLiveRefresh(backgroundRefresh);

  /* The languages this person actually teaches. One means nothing to ask
     about; several mean every new deck and card has to say which it is. */
  const teachingLangs = useMemo(() => {
  const ids: string[] = [];
    for (const c of courses) {
      if (c.language && languages[c.language] && !ids.includes(c.language)) ids.push(c.language);
    }
    return ids;
  }, [courses, languages]);
  /* If the courses say nothing, the decks already made may still say it.
     Falling back here means a teacher with one course is never asked, even
     while that course's language is still being sorted out. */
  const knownLangs = useMemo(() => {
    if (teachingLangs.length) return teachingLangs;
  const ids: string[] = [];
    for (const d of modules) {
      if (d.lang && languages[d.lang] && !ids.includes(d.lang)) ids.push(d.lang);
    }
    return ids;
  }, [teachingLangs, modules, languages]);

  const multiLang = knownLangs.length > 1;
  const soleLang = knownLangs[0] || Object.keys(languages)[0];
  const taught = useMemo(
    () =>
      knownLangs.length
        ? Object.fromEntries(knownLangs.map((id) => [id, languages[id]]))
        : languages,
    [knownLangs, languages]
  );
  /*
   * The languages whose numbers can be built, of the ones this teacher has.
   *
   * What decides whether the Numbers button is on the card list at all: a
   * pack that does not say how its numbers go together has nothing to put
   * on that screen, and a button leading to an empty one is a promise the
   * app has not kept.
   */
  const numberLangs = useMemo(
    () => Object.keys(taught).filter((id) => !!composerFor(id)),
    [taught]
  );
  /* And those whose verbs change with the person, which are the ones with
     pronouns to write — see hasPronouns. */
  const pronounLangs = useMemo(
    () => Object.keys(taught).filter((id) => hasPronouns(taught[id]) || hasPeople(taught[id])),
    [taught]
  );

  const langOfModule: (module: Module) => Lang | undefined = useCallback((module) => {
    if (module && module.lang && languages[module.lang]) return languages[module.lang];
    for (const link of (module && module.courses) || []) {
      const c = courses.find((x) => x.id === link.courseId);
      if (c && languages[c.language]) return languages[c.language];
    }
    return languages[soleLang] || languages[Object.keys(languages)[0]];
  }, [languages, courses, soleLang]);

  const langOfCard: (card: Card) => Lang | undefined = useCallback((card) =>
    (card && card.lang && languages[card.lang]) ||
    langOfModule(modules.find((d) => ((card && card.decks) || []).includes(d.id)) || ({} as any)),
  [languages, modules, langOfModule]);

  /* The decks a card can go into: those in its language, since a deck holds
     cards in one — offering the rest only lists decks the switch at the top
     has put away, and a card put in one of them lands in the wrong script.
     Any it is in already stay, so they can still be seen and taken off. */
  const modulesIn = useCallback(
    (langs: Set<LangId>, keep: string[] = []) =>
      modules.filter((d) => keep.includes(d.id) || langs.has((langOfModule(d) || ({} as Lang)).id)),
    [modules, langOfModule]
  );

  /*
   * The language switch, as it reaches this space.
   *
   * The languages on offer are every one this teacher's courses, decks and
   * cards are in, read the way each of them is labelled on screen — a deck
   * by its own language or its course's, a card by its own or its deck's —
   * so a thing is never hidden under a language other than the one it
   * says it is in. Handed up as they change, and taken back on the way
   * out, so the switch is not left offering Teaching's languages over
   * Learning.
   */
  const langChoices = useMemo(
    () =>
      teachingChoices(
        courses.map((c) => c.language),
        modules.map((d) => (langOfModule(d) || ({} as Lang)).id),
        cards.map((c) => (langOfCard(c) || ({} as Lang)).id),
        languages,
      ),
    [courses, modules, cards, languages, langOfModule, langOfCard]
  );
  useEffect(() => {
    if (onLangChoices) onLangChoices(langChoices);
  }, [langChoices, onLangChoices]);
  useEffect(() => () => {
    if (onLangChoices) onLangChoices([]);
  }, [onLangChoices]);

  /* What the switch leaves: the courses, decks and cards every list in
     this space is drawn from. Opening a course or a deck still shows all
     of it — the switch narrows what is listed, not what a thing holds. */
  /* Keyed by what is off rather than by the list handed down, which is a
     new one whenever a background refresh brings new cards. */
  const offKey = (langsOff || []).join("\u0000");
  const off: LangId[] = useMemo(() => (offKey ? offKey.split("\u0000") : []), [offKey]);
  /* A ticked card or deck the switch has just hidden would still be acted
     on by Delete, out of sight — so switching lets go of what was ticked. */
  useEffect(() => {
    setSelCards(new Set());
    setSelModules(new Set());
  }, [offKey]);
  const onCourses = useMemo(
    () => (off.length ? courses.filter((c) => inPlayWith(off, c.language)) : courses),
    [courses, off]
  );
  const onCards = useMemo(
    () => (off.length ? cards.filter((c) => inPlayWith(off, (langOfCard(c) || ({} as Lang)).id)) : cards),
    [cards, off, langOfCard]
  );
  /* The cards written with more than one meaning on them, which the
     teacher may want as one card each — see meaningsOnCard. */
  const twoMeanings = useMemo(() => onCards.filter((c) => meaningsOnCard(c).length > 1), [onCards]);
  /* And the languages it leaves, for the things asked a language at a
     time — Numbers, Pronouns, In context — so a teacher looking at one
     language is not asked which. */
  const taughtOn = useMemo(() => {
    const kept = Object.keys(taught).filter((id) => !off.includes(id));
    return kept.length ? Object.fromEntries(kept.map((id) => [id, taught[id]])) : taught;
  }, [taught, off]);
  const numberLangsOn = numberLangs.filter((id) => !!taughtOn[id]);
  const pronounLangsOn = pronounLangs.filter((id) => !!taughtOn[id]);
  /* The languages with any word set to write, in the order they are
     taught: what the Word sets tab lists, and whether there is one. */
  const wordSetLangsOn = Object.keys(taughtOn).filter((id) => numberLangsOn.includes(id) || pronounLangsOn.includes(id));
  /* My space is gone (0.719). Its Word sets only ever showed a teacher's
     own pronouns there. */
  const minePronouns = allCards.some((c) => c.personal && isPronounCard(c));
  const setsHere = wordSetLangsOn.length > 0 && (!mineSide || minePronouns);
  const recordingsHere = !mineSide && Object.keys(taughtOn).length > 0;
  /* Every number system of the space: this teacher's own, and those the
     other teachers share, which arrive as they are stored. */
  const heldSystems = useMemo(() => {
    const all = [
      ...(systems ? [...systems.numbers, ...systems.times] : []),
      ...((spaceSets && spaceSets.numbers) || []).flatMap((n) => [readNumberSystem(n.numbers), n.times ? readTimeSystem(n.times) : null]),
    ].filter((x): x is NumberSystem | TimeSystem => !!x);
    return [...new Map(all.map((x) => [x.id, x])).values()];
  }, [systems, spaceSets]);
  /* The names already on recordings, offered wherever one is made. */
  useMemo(() => setNamesUsed(namesUsed(cards, heldSystems)), [cards, heldSystems]);
  /* And for making a card or a deck: with the switch on one language,
     that is the one — see langsToMakeIn. Exactly one is the only case
     where there is nothing to ask. None is not the same as one: it means
     nothing has said yet, and guessing silently is how every card ended
     up in the wrong script. */
  const knownOn = useMemo(() => langsToMakeIn(knownLangs, off), [knownLangs, off]);
  const mustAskOn = knownOn.length !== 1;
  const soleLangOn = knownOn.length === 1 ? knownOn[0] : soleLang;
  const choicesOn = useMemo(
    () => (knownOn.length ? Object.fromEntries(knownOn.map((id) => [id, languages[id]])) : taught),
    [knownOn, languages, taught]
  );

  const snack = useSnackbar();
  /* How the card list is ordered and what it leaves out. Newest first by
     default, because the card just made is the one most likely wanted. */
  const [sortKey, setSortKey] = useState("changed");
  const [newestFirst, setNewestFirst] = useState(true);
  const [cardFilter, setCardFilter] = useState(NO_CARD_FILTER);
  /* The cards the last import brought in (0.679). They come in Ready for
     review, which students do not get, and the import itself said nothing
     about that: a teacher could import a course's material, add its decks
     to the course, and leave every student with empty decks. Held for as
     long as this is open, so the band below can say so until they are
     published. */
  const [importedIds, setImportedIds] = useState<string[]>([]);
  const importedWaiting = useMemo(() => {
    if (!importedIds.length) return 0;
    const ids = new Set(importedIds);
    return cards.filter((c) => ids.has(c.id) && waitingToPublish(c)).length;
  }, [cards, importedIds]);
  /*
   * Where every sentence card stands with review, and which are waiting.
   *
   * Worked out over the whole collection, because what a frame makes is
   * a fact about every word that fills it; rebuilt only when the cards
   * change. See review.ts.
   */
  /*
   * The collection as a sentence borrows from it: every card, and the
   * numbers each part of a number system lends to the blanks it names —
   * see fillerCards. What is behind a blank, what a review lists and what
   * a trial is filled with all read this, so a number in a sentence is
   * met the same way a name is. Counted with this teacher's own nouns.
   */
  const lendable: Card[] = useMemo(() => {
    if (!systems) return cards;
    const extra = systems.numbers.flatMap((sys) =>
      fillerCards(composerFor(sys.languageId), withNouns(sys, countedNouns(cards as unknown as Record<string, unknown>[], sys.languageId))),
    );
    return extra.length ? cards.concat(extra as unknown as Card[]) : cards;
  }, [cards, systems]);
  /* The sentences each card with blanks makes, worked out once: review
     reads them, and so does each deck's quality. */
  const sentenceParts: Map<string, PartSentences[]> = useMemo(() => {
    const out: Map<string, PartSentences[]> = new Map();
    for (const c of lendable) {
      if (!c || !needsReview(c)) continue;
      out.set(String(c.id), cardSentences(c, lendable, languages[String(c.lang || "")] || languages[soleLang]));
    }
    return out;
  }, [lendable, languages, soleLang]);
  const lentById: Map<string, Card> = useMemo(
    () => new Map(lendable.map((c) => [String(c.id), c])),
    [lendable],
  );
  const reviewMap: Map<string, ReviewState> = useMemo(
    () => new Map([...sentenceParts].map(([id, parts]) => [id, stateFrom(lentById.get(id) as Card, parts)])),
    [sentenceParts, lentById],
  );
  const waitingIds = useMemo(
    () => new Set([...reviewMap].filter(([, st]) => toReview(st)).map(([id]) => id)),
    [reviewMap],
  );
  /*
   * How well each deck is built to be learnt from — see module-quality.ts.
   *
   * A sentence may use any word a deck of the same course teaches, so what
   * counts as known is the cards of every deck in the deck's courses, and
   * the words the number system writes; a deck in no course yet may use
   * anything of the teacher's. The sentences a blank makes are the ones
   * review already worked out.
   */
  /*
   * A course's path (0.616). What may count toward a unit's five, in one
   * course: the cards of the units drawsFrom names, every card never asked
   * on its own, and the number values of the parts those units hold —
   * countingCards in path.ts, the server's rule too. For the checklist and
   * the quality score only: never handed to the card editor or the review
   * sheet, whose pools are exactly what they were.
   */
  const countingFor = useCallback(
    (unitId: string, course: Course): Card[] =>
      countingCards({ course, modules: allModules, unitId, cards: lendable, moduleIdsOf: (c) => c.decks || [], fillers: lendable }),
    [allModules, lendable],
  );
  /* The course a unit is judged in: the one its page was opened from, or
     else the first whose path holds it. */
  const courseOfUnit = useCallback(
    (unitId: string): Course | null =>
      (unitCourse && courses.find((c) => c.id === unitCourse && (c.path || []).includes(unitId))) ||
      courses.find((c) => (c.path || []).includes(unitId)) ||
      null,
    [courses, unitCourse],
  );
  /* What a module is judged against: its cards, what counts as taught in
     it, the units before it, and the teacher's other cards. One answer for
     the score and for Improve (0.857), which is handed the same. */
  const readingOfModule = useCallback(
    (module: Module, now: Card[] = cards) => {
      const held = now.filter((c) => (c.decks || []).includes(module.id));
      const owned = new Set(cards.map((c) => c.id));
      const linked = new Set(
        (module.courses || []).flatMap((l) => (courses.find((c) => c.id === l.courseId) || { decks: [] as string[] }).decks),
      );
      /* A unit's words may come only from what the path has taught by
         then, so a word a later unit teaches reads as not taught (R15). */
      const onPath = isPathUnit(module) ? courseOfUnit(module.id) : null;
      /* A deck in no course teaches only its own cards (0.828, the
         owner's 5a), where it once counted every card of the teacher's.
         And the module's own cards always teach, as they are after a
         change too: a card being added counts for the sentences it is
         offered under (0.828). */
      const taughtBy: TaughtBy = onPath ? "unit" : linked.size ? "course" : "deck";
      const known = (onPath
        ? countingFor(module.id, onPath)
        : linked.size
        ? lendable.filter((c) => !owned.has(c.id) || (c.decks || []).some((id) => linked.has(id)))
        : []).filter((c) => !(c.decks || []).includes(module.id)).concat(held);
      /* The units before it on that path, for whether their words come
         back (0.820): none for a deck, or for the first unit. */
      const before = onPath ? drawsFrom(onPath, allModules, module.id) : new Set<string>();
      before.delete(module.id);
      /* Its cards that another module counted here teaches too. */
      const elsewhere = new Set(held
        .filter((c) => (c.decks || []).some((id) => id !== module.id && (onPath ? before : linked).has(id)))
        .map((c) => String(c.id)));
      const earlier = before.size ? lendable.filter((c) => (c.decks || []).some((id) => before.has(id))) : [];
      /* What the teacher could add (0.813): their own cards in the
         module's language, not in it. */
      const others = () =>
        cards.filter((c) => !(c.decks || []).includes(module.id) && (langOfCard(c) || { id: "" }).id === (langOfModule(module) || { id: "" }).id);
      return { held, known, earlier, taughtBy, others, elsewhere };
    },
    [cards, courses, lendable, langOfModule, langOfCard, courseOfUnit, countingFor, allModules],
  );
  const qualityOf = useCallback(
    (module: Module, pending = false, swap: Card[] = []): Quality => {
      /* `swap`: cards as they would be after a change, for the score a
         suggestion would leave (0.816). */
      const swapped = new Map(swap.map((c) => [String(c.id), c]));
      const now = swap.length
        ? cards.map((c) => swapped.get(String(c.id)) || c)
        : cards;
      const { held, known, earlier, taughtBy, others } = readingOfModule(module, now);
      return moduleQuality(held, {
        lang: langOfModule(module),
        pool: lendable,
        known,
        ...(earlier.length ? { earlier } : null),
        partsOf: (c) => sentenceParts.get(String(c.id)) || [],
        cardById: (id) => lentById.get(id),
        pending,
        taughtBy,
        ...(pending ? { following: followingOf(module.id) } : null),
        /* Only for the open module. */
        own: pending ? others() : undefined,
      });
    },
    [cards, lendable, langOfModule, sentenceParts, lentById, readingOfModule],
  );
  const qualities: Map<string, Quality> = useMemo(
    () => (tab === "decks" ? new Map(modules.filter((d) => !(langOfModule(d) || ({} as Lang)).basicOnly).map((d) => [d.id, qualityOf(d)])) : new Map()),
    [tab, modules, qualityOf, langOfModule],
  );
  /* The score each tile shows, and the list can be ordered by (0.874). */
  const scores: Map<string, number | null> = useMemo(
    () => new Map([...qualities].map(([id, q]) => [id, qualityShown(q) ? q.score : null])),
    [qualities],
  );
  /* The Modules tab's order, in the line under its bar as on Cards
     (0.731). A module carries no date it was made, but the server sends
     them in the order they were made, so that order is "Added"; until
     somebody picks another it is oldest first, the order the tab has
     always had. */
  const [moduleSortKey, setModuleSortKey] = useState("added");
  const [moduleSortDown, setModuleSortDown] = useState(true);
  const onModules = useMemo(() => {
    const kept = off.length ? modules.filter((d) => inPlayWith(off, (langOfModule(d) || ({} as Lang)).id)) : modules;
    const made = new Map(modules.map((d, i) => [d.id, i]));
    const by = MODULE_SORTS[moduleSortKey] || MODULE_SORTS.added;
    const dir = moduleSortDown ? -1 : 1;
    const last = (d: Module) => (by.last && by.last(d, scores) ? 1 : 0);
    return [...kept].sort((a, b) => (last(a) - last(b)) || (by.cmp(a, b, made, scores) * dir) || ((made.get(a.id) || 0) - (made.get(b.id) || 0)));
  }, [modules, off, langOfModule, moduleSortKey, moduleSortDown, scores]);
  const moduleSort: ListSort = {
    value: moduleSortKey,
    down: moduleSortDown,
    options: Object.entries(MODULE_SORTS).map(([k, v]) => ({
      value: k, label: v.label, down: v.down, up: v.up, saysDown: v.saysDown, saysUp: v.saysUp,
    })),
    onApply: (value, down) => {
      setModuleSortKey(value);
      setModuleSortDown(down);
    },
  };
  /* And the open deck's, with the links nobody has confirmed, which is
     slower and wanted on that page alone. */
  /* Moved on whenever a word is begun from the untaught suggestion, or
     one is let go, so the open module is scored again (0.828). */
  const [followTick, setFollowTick] = useState(0);
  const openQuality: Quality | null = useMemo(() => {
    const d = openModule ? modules.find((x) => x.id === openModule) : null;
    return d ? qualityOf(d, true) : null;
  }, [openModule, modules, qualityOf, followTick]); // eslint-disable-line react-hooks/exhaustive-deps
  /* A word begun is let go once it is neither untaught nor short of its
     new sentences: done, or reworded away. */
  useEffect(() => {
    if (!openModule || !openQuality) return;
    const untaught = new Set(openQuality.untaught.flatMap((u) => u.words));
    const going = new Set((openQuality.following || []).map((f) => f.word));
    if (keepFollowing(openModule, (w) => untaught.has(w) || going.has(w))) setFollowTick((t) => t + 1);
  }, [openModule, openQuality]);
  /* Narrowed then ordered. ItemList's own search runs after this, over what
     is left, so a search inside a filter behaves the way it reads. */
  const shownCards = useMemo(
    () => sortCards(filterCards(onCards, cardFilter, waitingIds), sortKey, newestFirst),
    [onCards, cardFilter, sortKey, newestFirst, waitingIds]
  );
  /* And as the list draws them: each language's pronouns folded into one
     entry that opens the Pronouns screen — see groupPronouns. */
  const listedCards = useMemo(() => groupPronouns(shownCards), [shownCards]);
  /* How many entries the Cards tab lists before the filter, in the same
     units — the pronouns folded — for the "5 of 12" over the list. */
  const onListed = useMemo(() => groupPronouns(onCards).length, [onCards]);
  /* The open deck's cards, the same way: through the Cards tab's sort and
     filter, then with the pronouns folded. Worked out up here rather than
     where the deck is drawn, so a selection made in it can be opened out
     by the same hand as one made on the Cards tab. */
  const moduleView = useMemo(() => {
    if (!openModule) return null;
    const held = cards.filter((c) => (c.decks || []).includes(openModule));
    /* "In no deck" is never true of a deck's own cards, so inside one it
       is set aside rather than emptying the list. */
    const inside = cardFilter.deckMode === "none" ? { ...cardFilter, deckMode: "any" } : cardFilter;
    let mine = sortCards(filterCards(held, inside, waitingIds), sortKey, newestFirst);
    let whole = held;
    /*
     * A song is one row (0.850, the owner's 23a): its lines' cards and the
     * module's words sung in it are inside it, and a tap on it lists them,
     * the song first. Folded only while nothing narrows the list, so a
     * filter never hides a card it should show.
     */
    const songs = songGroups(held, langOfCard);
    const opened = songOpen && songs.has(songOpen) ? songOpen : null;
    if (opened) {
      const own = [opened].concat(songs.get(opened) || []);
      const at = (c: Card) => own.indexOf(c.id);
      mine = mine.filter((c) => at(c) >= 0).sort((a, b) => at(a) - at(b));
      whole = held.filter((c) => at(c) >= 0);
    } else if (JSON.stringify(cardFilter) === JSON.stringify(NO_CARD_FILTER)) {
      const inSong = new Set<string>([...songs.values()].flat());
      mine = mine.filter((c) => !inSong.has(c.id));
      whole = held.filter((c) => !inSong.has(c.id));
    }
    /* And how many entries the deck lists before the filter, in the same
       units as `listed` — the pronouns folded into one — for "5 of 12". */
    return { held, mine, songs, opened, listed: groupPronouns(mine, openModule), whole: groupPronouns(whole, openModule).length };
  }, [openModule, cards, cardFilter, waitingIds, sortKey, newestFirst, songOpen, langOfCard]);
  /* The cards a selection stands for. Everything that acts on one goes
     through this, because a pronoun entry is eight cards and no action
     knows what an entry is. */
  const pickedIds = (ids: Iterable<string>) =>
    pickedCardIds(ids, moduleView ? moduleView.listed : listedCards);
  /* The ways into the Export screen: a card, the cards ticked, a deck,
     the decks ticked. */
  const exportCards = (ids: string[]) => {
    const one = ids.length === 1 ? cards.find((c) => c.id === ids[0]) : null;
    const name = one ? asMeaning(leadOf(one).en) || leadOf(one).ar || "card" : `${ids.length}-cards`;
    setExportAsk({ cardIds: ids, deckIds: [], name, what: one ? "This card" : `These ${plural(ids.length, "card")}` });
  };
  const exportModules = (ids: string[]) => {
    const picked = modules.filter((d) => ids.includes(d.id));
    const name = picked.length === 1 ? picked[0].title : `${picked.length}-decks`;
    setExportAsk({
      cardIds: [],
      deckIds: picked.map((d) => d.id),
      name,
      what: picked.length === 1 ? `${picked[0].title} and its cards` : `These ${plural(picked.length, "module")} and their cards`,
    });
  };
  /*
   * Writes what the Import screen settled, in the order that lets every
   * card land where it should: the decks first, so a card can be saved
   * into them; the recordings and pictures, so a card never points at one
   * the server has not got; the cards; and last, the cards that name
   * another card of the file, once that card's new id is known.
   */
  async function importFrom({ file, cards: matches, decks: moduleMatches, ticked }: ImportPlan) {
    const moduleTo = new Map<string, string>();
    let madeModules = 0;
    for (const m of moduleMatches) {
      if (m.existing) {
        moduleTo.set(m.deck.id, m.existing.id);
        continue;
      }
      const r = await API.createModule(m.deck.title || "Imported deck", "", m.deck.lang);
      moduleTo.set(m.deck.id, r.deck.id);
      madeModules += 1;
    }
    const going = matches.filter((m) => ticked.has(m.card.id));
    const media = mediaOf(going.map((m) => m.card), file);
    /* A text's song goes up as a song (0.843), past a recording's size and
       with a song's longer deadline; the rest as they always have. */
    const songs = new Set(going.map((m) => songOf(m.card)).filter(Boolean).map((x) => (x as { clip: string }).clip));
    for (const h of media.clips) {
      if (songs.has(h)) await API.putSong(h, file.clips[h]);
      else await API.putClip(h, file.clips[h]);
    }
    for (const h of media.images) await API.putImage(h, file.images[h]);

    /* Where each card of the file now is. A card left out because you
       have its word stands in for it, so a phrase that links to it links
       to yours. */
    const moved = new Map<string, string>();
    for (const m of matches) {
      if (m.kind === "sameWord" && m.existing && !ticked.has(m.card.id)) moved.set(m.card.id, m.existing.id);
    }
    const into = (m: CardMatch) => m.inDecks.map((d) => moduleTo.get(d)).filter((d): d is string => !!d);
    const saved: { match: CardMatch; card: Card }[] = [];
    let unnamed = 0;
    for (const m of going) {
      const replacing = m.kind === "same";
      const modulesFor = [...new Set([...(replacing && m.existing ? m.existing.decks || [] : []), ...into(m)])];
      const body = remapIds(toSave(m.card, replacing ? m.card.id : ""), moved);
      let r;
      try {
        r = await API.saveCard(body, modulesFor, { status: IMPORTED_STATUS });
      } catch (e) {
        /* Its ID is one a card of yours already answers to. Brought in
           without it rather than not at all; the count says how many. */
        if (!(e instanceof Error) || e.message !== "ref-taken") throw e;
        r = await API.saveCard({ ...body, ref: "" }, modulesFor, { status: IMPORTED_STATUS });
        unnamed += 1;
      }
      absorbSaved(r);
      moved.set(m.card.id, r.card.id);
      saved.push({ match: m, card: r.card });
    }
    const renamed = new Set([...moved].filter(([from, to]) => from !== to).map(([from]) => from));
    for (const { match, card } of saved) {
      if (!mentions(match.card, renamed)) continue;
      absorbSaved(await API.saveCard(remapIds(toSave(card, card.id), moved), card.decks || [], { status: IMPORTED_STATUS }));
    }
    /* A card you already have, left as it is, still belongs in the deck
       the file puts it in. */
    for (const m of matches) {
      if (m.kind !== "same" || ticked.has(m.card.id) || !m.existing) continue;
      const had = m.existing.decks || [];
      const want = [...new Set([...had, ...into(m)])];
      /* Its decks alone: a teacher's copy of a published card with changes
         waiting is the changes, and sent whole it would publish them. */
      if (want.length !== had.length) absorbSaved(await API.saveCard(m.existing, want, { touched: ["decks"], decksWere: had }));
    }
    setImporting(false);
    await refresh();
    setImportedIds(saved.map((x) => x.card.id));
    const replaced = going.filter((m) => m.kind === "same").length;
    const said = [
      going.length - replaced ? `imported ${plural(going.length - replaced, "card")}` : "",
      replaced ? `replaced ${plural(replaced, "card")}` : "",
      madeModules ? `made ${plural(madeModules, "deck")}` : "",
      unnamed ? `${unnamed} came in without its ID, which a card of yours already has` : "",
    ].filter(Boolean).join(", ") || "added your cards to the deck";
    /* And that students don't have them yet, where any were saved: the
       band at the top says it again, and stays. */
    const waiting = saved.length ? " Students won't see them until you publish them." : "";
    return `${said.charAt(0).toUpperCase()}${said.slice(1)}.${waiting}`;
  }
  const importScreen = importing && (
    <ImportScreen
      cards={cards}
      modules={modules}
      langName={(id) => (languages[id as LangId] || { name: id }).name}
      busy={busy}
      failed={error}
      onClose={() => setImporting(false)}
      onImport={(plan) => run(() => importFrom(plan), (note: string) => note)}
    />
  );
  const exportScreen = exportAsk && (
    <ExportScreen
      ask={exportAsk}
      onClose={() => setExportAsk(null)}
      onDone={(note, tone) => {
        setExportAsk(null);
        snack(note, tone);
      }}
    />
  );
  /* The entry itself: named Pronouns, the words on its face in the order
     the verb table lists them, and a tap opens the screen they are written
     on — the one place they are edited. No Delete on it: eight cards gone
     from one bin on a tile would be the easiest mistake on the screen, and
     Select still reaches them for a teacher who means it. */
  /* How many of a language's pronouns are still to write, said on the
     set's own tile and row (0.758, the owner's 4a) rather than in a notice
     above the list. */
  const pronounsLeft = (group: PronounGroup) => {
    const lang = languages[group.lang as LangId];
    const total = isEndingGroup(group)
      ? (lang ? endingSlotsOf(attachedOf(lang)).length : 0)
      : lang && hasPronouns(lang) ? pronounPersonsOf(verbOf(lang)).length : 0;
    return Math.max(0, total - group.members.length);
  };
  /* Edit, and whatever a list adds, behind three dots as on any card
     (0.758, the owner's 6a) — where an outlined pencil and a wide minus
     bar were. `corner` stands in for the dots while a removal is under
     way. "Word set" is a quiet line at the foot, no longer a gold label. */
  /* The endings (0.851) are listed as the pronouns are, and open their
     own screen. */
  const openSet = (group: PronounGroup) => {
    setPeopleStep(group.step || 0);
    if (isEndingGroup(group)) setEnding(group.lang as LangId);
    else setPronouning(group.lang as LangId);
  };
  const pronounMenu = (group: PronounGroup, also: MoreItem[] = []) => (
    <MoreMenu
      label={isEndingGroup(group) ? "More for these attached pronouns" : group.step ? "More for people" : "More for these pronouns"}
      title={group.name}
      items={[{ label: isEndingGroup(group) ? "Edit attached pronouns" : group.step ? "Edit people" : "Edit pronouns", icon: "edit", onClick: () => openSet(group) }, ...also]}
    />
  );
  const pronounTile = (group: PronounGroup, also: MoreItem[] = [], corner?: Node) => {
    const left = pronounsLeft(group);
    return (
      <CardTile
        card={group}
        /* The teacher's grids (0.733): two a row on a phone, one line each. */
        className="teach"
        lang={languages[group.lang as LangId]}
        meta={left
          ? <span className="at-statusbadge quiet">{`${plural(left, isEndingGroup(group) ? "ending" : "pronoun")} still to write`}</span>
          : group.step ? group.name : `Word set · ${plural(group.members.length, isEndingGroup(group) ? "ending" : "pronoun")}`}
        onClick={() => openSet(group)}
        corner={corner || pronounMenu(group, also)}
      />
    );
  };
  /* A copy of a card, opened as a new one in the same modules and saved
     only when the teacher saves it (0.930). Not in My space, where nothing
     new is made (0.712) and Copy to the space is offered instead, and not a
     card a word set writes: a set has one card for each of its words. */
  const canDuplicate = (c: Card) => !c.personal && !isSetCard(c);
  const duplicate = (c: Card) => {
    setEditing({ card: duplicateOf(c), decks: c.decks || [], lang: c.lang, opened: Date.now(), copyOf: c.id });
    snack(holdsRecordings(c) ? "This is a copy, not saved yet. The recordings were left out." : "This is a copy, not saved yet.");
  };
  /* Edit and the rest, on a card's tile and at the end of its row: behind
     three dots, as on a module's tile (0.714, the owner's 3a), so the tile
     is the card rather than two buttons. `also` is what a list adds — a
     module's Remove — and `del` whether Delete is offered. */
  const cardMenu = (c: Card, also: MoreItem[] = [], del = true) => (
    <MoreMenu
      label="More for this card"
      title={leadOf(c).ar || "This card"}
      items={[
        { label: "Edit", icon: "edit", onClick: () => setEditing({ card: c, decks: c.decks || [] }) },
        canDuplicate(c) && { label: "Duplicate", icon: "copy", onClick: () => duplicate(c) },
        ...also,
        del && { label: "Delete", icon: "delete", danger: true, onClick: () => setConfirm({ kind: "cards", ids: [c.id], action: () => {} }) },
      ]}
    />
  );
  const cardActions = (c: Card) => cardMenu(c);
  /* One card of the Cards tab or of a deck, as a tile. */
  const cardTile = (c: Card | PronounGroup) => isPronounGroup(c) ? pronounTile(c) : (
    <CardTile
      card={c}
      lang={langOfCard(c)}
      /* The teacher's grids (0.733, the owner's 5a): two a row on a phone,
         one line each, and in a card with no meaning, what stands for it. */
      className="teach"
      standIn={standIn(c)}
      /* No date on the tile (0.714, the owner's 4a): Sort still orders
         by it. What is left is only what needs looking at. */
      meta={
        <>
          {cardLostRecordings(c) ? <span className="at-statusbadge quiet lost">Recording missing</span> : null}
          {recordedNote(c)}
          {statusNote(c)}
        </>
      }
      onClick={() => openCard(c)}
      corner={cardActions(c)}
    />
  );
  /*
   * And as a row of the table: what each says, what kind it is, where it
   * is, and whether it reaches students.
   *
   * The pronouns are one entry here as on the tiles, opening the screen
   * they are written on; what is about one card — its decks, its dates —
   * is left empty for them rather than said eight times over.
   */
  const cardViews = (key: string, act: (c: Card) => Node = cardActions, actGroup?: (g: any) => Node,
    songRow?: (c: Card) => { says: string; open: () => void } | null): CardViews<any> => ({
    key,
    columns: TEACHER_COLUMNS,
    row: (c): CardRow => {
      if (isNumberPart(c)) {
        /* A row like any card's (0.758, the owner's 2a): its name where a
           card's meaning is, "Word set" under it, its first words on the
           right, and its three dots. */
        return {
          cells: {
            word: c.words ? clipped(c.words) : <span className="at-standin">No words yet</span>,
            meaning: c.name || c.label,
            kind: "Word set",
            status: c.waiting ? <span className="at-statuspill">Needs its words</span> : null,
          },
          open: c.open,
          actions: actGroup ? actGroup(c) : undefined,
        };
      }
      if (isPronounGroup(c)) {
        const said = cardWords(c, languages[c.lang as LangId]);
        const left = pronounsLeft(c);
        return {
          cells: {
            word: said.short,
            meaning: c.name,
            kind: "Word set",
            status: left ? <span className="at-statuspill">{`${plural(left, isEndingGroup(c) ? "ending" : "pronoun")} still to write`}</span> : null,
          },
          open: () => openSet(c),
          actions: actGroup ? actGroup(c) : undefined,
        };
      }
      const said = cardWords(c, langOfCard(c));
      /* A song folded with its lines and words (0.850): a tap lists them. */
      const sung = songRow ? songRow(c) : null;
      const titles = (c.decks || [])
        .map((id: string) => (modules.find((d) => d.id === id) || { title: "" }).title)
        .filter(Boolean);
      /* No meaning written: what stands for it, as on the tile (0.733). */
      const stand = said.en ? null : standIn(c);
      return {
        noDecks: "In no module",
        cells: {
          word: said.short,
          meaning: said.en || (stand
            ? stand.kind === "lat"
              ? <i className="at-standin">{stand.text}</i>
              : <span className="at-standin"><Icon name={stand.kind === "picture" ? "image" : "play"} size={14} /> {stand.text}</span>
            : null),
          kind: sung ? `Song · ${sung.says}` : cardKindLabel(c),
          decks: titles.join(", "),
          status: (
            <>
              {lostPill(c)}
              {recordedNote(c)}
              {statusPill(c)}
            </>
          ),
        },
        open: sung ? sung.open : () => openCard(c),
        actions: act(c),
      };
    },
  });
  /* The ones waiting that the switch leaves on screen, which is what the
     banner over the list can promise to show. */
  const waitingOn = useMemo(
    () => onCards.filter((c) => waitingIds.has(c.id)).length,
    [onCards, waitingIds]
  );

  /*
   * What is waiting on the teacher, for To do at the top of Home (0.693).
   *
   * Each of these used to be said where it was found — two bands across
   * the top of every tab, two above the Cards list, one inside each
   * course — and is now said once, here, each with the way to it. They
   * are about what students get, so they are read off the space's side:
   * worked out while that side is on screen, and the count kept for the
   * badge on Home while the teacher is in My space, whose cards students
   * never see.
   */
  /*
   * First steps (0.789), about the first course on Home. Whether its cards
   * reach students is the trial's rule (trialCards), so "Add your first
   * cards" is ticked by exactly what "Try it as a student" can ask.
   */
  const stepCourse = !mineSide && !personalOnly && firstSteps ? onCourses[0] : undefined;
  const stepModules = stepCourse
    ? allModules.filter((d) => !d.personal && ((d.courses || []).some((l) => l.courseId === stepCourse.id) || (stepCourse.path || []).includes(d.id)))
    : [];
  const stepReaching = !!stepCourse && trialCards(stepModules, allCards, [stepCourse]).length > 0;
  const steps = firstSteps ? stepsFor({ kept: firstSteps, hasReachingCards: stepReaching }) : null;
  const stepsToday = dayOf(new Date());
  /* Not shown for the first time off what was kept from an earlier visit:
     the courses then may not yet show the students they have now. */
  const stepsMode = firstSteps && steps && (pulled || firstSteps.seen || firstStepsForced)
    ? firstStepsShow({
      kept: firstSteps,
      hasCourse: !!stepCourse,
      /* A class of three or more, its teachers not counted (0.790). */
      anyCourseHasStudents: courses.some((c) => hasClass(c.students, [...(c.teachers || []), account.handle])),
      forced: firstStepsForced,
      today: stepsToday,
      allDone: steps.count === 4,
    })
    : "none";
  const stepsListed = stepsMode === "list" ? (stepCourse as Course).id : "";
  const stepsDone = !!steps && steps.count === 4;
  /* Remembered as they happen: that the list was seen here (and whether a
     colleague had filled the course by then), and the day it was finished. */
  useEffect(() => {
    if (!onFirstSteps || !firstSteps || !stepCourse) return;
    if (stepsMode === "list" && !firstSteps.seen) onFirstSteps({ seen: true, ...(stepReaching ? { filledAtFirst: true } : {}) });
    if (stepsDone && !firstSteps.finishedOn && (stepsMode !== "none" || firstSteps.seen)) onFirstSteps({ finishedOn: stepsToday });
  }, [onFirstSteps, firstSteps, stepCourse, stepsMode, stepReaching, stepsDone, stepsToday]);
  useEffect(() => {
    if (onFirstStepsShown) onFirstStepsShown({ hasCourse: !!(firstSteps && !mineSide && !personalOnly && onCourses.length), showing: stepsMode === "list" });
  }, [onFirstStepsShown, firstSteps, mineSide, personalOnly, onCourses.length, stepsMode]);
  /* "Show first steps" from the You menu: Home, where they are. */
  useEffect(() => {
    if (firstStepsForced) {
      setSide("space");
      setTab("courses");
      setCourseView(null);
      setOpenModule(null);
    }
  }, [firstStepsForced]);

  const todo: { key: string; icon: string; text: string; course?: string; module?: string }[] | null = useMemo(() => {
    if (mineSide || personalOnly) return null;
    const out: { key: string; icon: string; text: string; course?: string; module?: string }[] = [];
    /* First, a course with nothing in it yet (0.695): no module, or
       modules with no card. Getting a course started comes before
       anything else on the list. */
    for (const c of onCourses) {
      /* Said by First steps while they show, not twice (0.789). */
      if (c.id === stepsListed) continue;
      const held = allModules.filter((d) => !d.personal && (d.courses || []).some((l) => l.courseId === c.id));
      if (!held.length)
        out.push({ key: `start:${c.id}`, icon: "folder", course: c.id,
          text: `${c.title} has no modules yet.` });
      else if (!held.some((d) => (d.cardIds || []).length + (d.parts || []).length > 0))
        out.push({ key: `fill:${c.id}`, icon: "cards", course: c.id, module: held[0].id,
          text: held.length === 1
            ? `${held[0].title} has no cards yet.`
            : `The modules in ${c.title} have no cards yet.` });
    }
    if (lostCards > 0)
      out.push({ key: "lost", icon: "mic", text: lostCards === 1
        ? "A recording is missing on 1 card."
        : `Recordings are missing on ${lostCards} cards.` });
    if (waitingOn > 0)
      out.push({ key: "sentences", icon: "verify", text: waitingOn === 1
        ? "1 sentence card is waiting for review."
        : `${waitingOn} sentence cards are waiting for review.` });
    if (importedWaiting > 0)
      out.push({ key: "imported", icon: "upload", text: importedWaiting === 1
        ? "1 imported card is waiting for review."
        : `${importedWaiting} imported cards are waiting for review.` });
    /* A course's cards that don't reach students yet are not listed here
       (0.721, the owner's 1c): drafts, cards waiting for review and number
       words to write are three jobs with three remedies, and a draft kept
       on purpose held To do open for good. The course's own screen, and
       each module's, still say it. */
    if (twoMeanings.length > 0)
      out.push({ key: "meanings", icon: "cards", text: `${plural(twoMeanings.length, "card")} ${twoMeanings.length === 1 ? "has" : "have"} more than one meaning.` });
    return out;
  }, [mineSide, personalOnly, lostCards, waitingOn, importedWaiting, allModules, onCourses, twoMeanings, stepsListed]);
  const [todoKept, setTodoKept] = useState(0);
  useEffect(() => {
    if (todo) setTodoKept(todo.length);
  }, [todo]);
  /* While First steps show, To do is not shown, nor counted (0.792). */
  const todoCount = stepsMode === "list" ? 0 : todo ? todo.length : todoKept;

  /* Every blank the teacher's cards have written, for the filter to offer.
     Read off the cards, so a blank appears in the list the moment a card
     leaves one or says it fills one, and goes when the last of them
     stops. */
  const blanksHere = useMemo(() => blanksInUse(cards), [cards]);

  /* How many cards of each kind, and of each kind of scene, for the
     filter to say beside each choice. Over the cards in the languages
     switched on, which are the ones the filter is narrowing. */
  const kindCounts = useMemo(() => {
    const n: Map<string, number> = new Map();
    const add = (k: string) => n.set(k, (n.get(k) || 0) + 1);
    for (const c of onCards) {
      const kind = cardKindOf(c);
      add(kind);
      if (kind === "scene") add(`scene:${sceneKindOf(c as any)}`);
    }
    return n;
  }, [onCards]);
  /* And the subtypes a word can be, for the same filter: every part of
     speech the languages switched on declare, in the order they ask them,
     each once — Noun in Arabic and Noun in Hebrew are one choice — and
     then the words nobody has said one for. A kind a language no longer
     offers is listed only while some card is still of it. */
  const subtypesHere = useMemo(() => {
    const words = onCards.filter((c) => cardKindOf(c) === "word");
    const used: Map<string, number> = new Map();
    for (const c of words) {
      const id = String(c.category || "") || "none";
      used.set(id, (used.get(id) || 0) + 1);
    }
    const out: { id: string; label: string; n: number }[] = [];
    const langs = new Set(onCards.map((c) => langOfCard(c)).filter(Boolean) as Lang[]);
    for (const L of langs) {
      for (const k of categoriesOf(L)) {
        if (out.some((o) => o.id === k.id)) continue;
        if (k.retired && !used.get(k.id)) continue;
        out.push({ id: k.id, label: k.label, n: used.get(k.id) || 0 });
      }
    }
    out.push({ id: "none", label: "Kind not set", n: used.get("none") || 0 });
    return out;
  }, [onCards, langOfCard]);

  /*
   * How a list of cards is ordered and what it leaves out.
   *
   * Built once here and handed to every screen that shows cards — the Cards
   * tab, an open deck and the cards to add to it —
   * because a teacher moving between them is looking at the same material
   * through the same controls, and two copies of this would be two card
   * lists that sort and narrow differently.
   *
   * It is one setting for all of them, too: a deck opened while the list is
   * showing only cards with recordings opens showing the same, which is
   * what a filter above a list means everywhere else.
   *
   * ItemList draws both (0.728): the order as a line of small text over the
   * list, opening the Sort panel, where a new order waits for Apply; the
   * filters behind the Filter button, taking hold as they are ticked, with
   * each one in force a chip that takes it off — which is what `chip` and
   * `onReset` on every group below are for.
   */
  const cardSort: ListSort = {
    value: sortKey,
    down: newestFirst,
    options: Object.entries(CARD_SORTS).map(([k, v]) => ({
      value: k, label: v.label, down: v.down, up: v.up, saysDown: v.saysDown, saysUp: v.saysUp,
    })),
    onApply: (value, down) => {
      setSortKey(value);
      setNewestFirst(down);
    },
  };
  /* Each group's chip reads what it is narrowing to, and its cross puts
     that group alone back to NO_CARD_FILTER. */
  const pickedLabel = (options: { value: string; label?: Node }[], v: string) => {
    const o = options.find((x) => x.value === v);
    return o && typeof o.label === "string" ? o.label : "";
  };
  const BLANK_SIDES = [
    { value: "any", label: "Any card" },
    { value: "leaves", label: "Leaves one" },
    { value: "fills", label: "Fills one" },
    { value: "none", label: "Fills none" },
  ];
  const STATUS_OPTIONS = [
    { value: "any", label: "Any" },
    { value: "waiting", label: "Waiting to publish" },
    { value: "draft", label: "Draft" },
    { value: "review", label: "Ready for review" },
    { value: "published", label: "Published" },
  ];
  const filterGroups: FilterGroup[] = [
    {
      key: "kinds",
      label: "Kind",
      value: cardFilter.kinds.length ? "some" : "any",
      quiet: "any",
      chip: CARD_KINDS.filter((k) => cardFilter.kinds.includes(k.id)).map((k) => k.label).join(", "),
      onReset: () =>
        setCardFilter((f) => ({
          ...f,
          kinds: NO_CARD_FILTER.kinds,
          subtypes: NO_CARD_FILTER.subtypes,
          sceneKinds: NO_CARD_FILTER.sceneKinds,
        })),
      /* Chips, several at once (0.735, the owner's 3a): words and
         sentences, without the scenes. A kind's subtypes are offered under
         it once it is lit, and only then — "verbs" says nothing about a
         sentence. Nothing lit narrows nothing, so no line says so. */
      custom: (
        <div className="at-kindfilter">
          <ChipPick
            label="Kind"
            options={CARD_KINDS.map((k) => ({ value: k.id, label: k.label, note: kindCounts.get(k.id) || 0 }))}
            chosen={cardFilter.kinds}
            onToggle={(id, on) =>
              setCardFilter((f) => ({
                ...f,
                kinds: on ? f.kinds.filter((x) => x !== id) : f.kinds.concat([id]),
                /* A kind let go of takes its subtypes with it, so nothing
                   out of sight is left narrowing the next time it is lit. */
                subtypes: on && id === "word" ? [] : f.subtypes,
                sceneKinds: on && id === "scene" ? [] : f.sceneKinds,
              }))
            }
          />
          {cardFilter.kinds.includes("word") && (
            <>
              <p className="at-hint">Which words or phrases</p>
              <ChipPick
                label="Which words or phrases"
                options={subtypesHere.map((t) => ({ value: t.id, label: t.label, note: t.n }))}
                chosen={cardFilter.subtypes}
                onToggle={(id, on) =>
                  setCardFilter((f) => ({
                    ...f,
                    subtypes: on ? f.subtypes.filter((x) => x !== id) : f.subtypes.concat([id]),
                  }))
                }
              />
            </>
          )}
          {cardFilter.kinds.includes("scene") && (
            <>
              <p className="at-hint">Which scenes</p>
              <ChipPick
                label="Which scenes"
                options={[
                  { value: "text", label: "Text", note: kindCounts.get("scene:text") || 0 },
                  { value: "conversation", label: "Conversation", note: kindCounts.get("scene:conversation") || 0 },
                ]}
                chosen={cardFilter.sceneKinds}
                onToggle={(id, on) =>
                  setCardFilter((f) => ({
                    ...f,
                    sceneKinds: on ? f.sceneKinds.filter((x) => x !== id) : f.sceneKinds.concat([id]),
                  }))
                }
              />
            </>
          )}
        </div>
      ),
    },
    {
      key: "status",
      label: "Status",
      value: cardFilter.status,
      onChange: (v) => setCardFilter((f) => ({ ...f, status: v })),
      quiet: "any",
      chip: pickedLabel(STATUS_OPTIONS, cardFilter.status),
      onReset: () => setCardFilter((f) => ({ ...f, status: NO_CARD_FILTER.status })),
      options: STATUS_OPTIONS,
    },
    {
      key: "audio",
      label: "Recordings",
      value: cardFilter.audio,
      onChange: (v) => setCardFilter((f) => ({ ...f, audio: v })),
      quiet: "any",
      chip: ({ with: "All recorded", some: "Partly recorded", without: "Without recordings", lost: "Lost recordings" } as Record<string, string>)[cardFilter.audio],
      onReset: () => setCardFilter((f) => ({ ...f, audio: NO_CARD_FILTER.audio })),
      options: [
        { value: "any", label: "Any" },
        { value: "with", label: "All of it" },
        { value: "some", label: "Part of it" },
        { value: "without", label: "None" },
        { value: "lost", label: "Lost" },
      ],
    },
    {
      key: "images",
      label: "Images",
      value: cardFilter.images,
      onChange: (v) => setCardFilter((f) => ({ ...f, images: v })),
      quiet: "any",
      chip: ({ with: "With images", without: "Without images" } as Record<string, string>)[cardFilter.images],
      onReset: () => setCardFilter((f) => ({ ...f, images: NO_CARD_FILTER.images })),
      options: [
        { value: "any", label: "Any" },
        { value: "with", label: "With" },
        { value: "without", label: "Without" },
      ],
    },
    {
      key: "forms",
      label: "Forms",
      value: cardFilter.forms,
      onChange: (v) => setCardFilter((f) => ({ ...f, forms: v })),
      quiet: "any",
      chip: ({ one: "One form", several: "Several forms" } as Record<string, string>)[cardFilter.forms],
      onReset: () => setCardFilter((f) => ({ ...f, forms: NO_CARD_FILTER.forms })),
      options: [
        { value: "any", label: "Any" },
        { value: "one", label: "One" },
        { value: "several", label: "Several" },
      ],
    },
    {
      key: "decks",
      label: "Modules",
      /* What the count on the Filter button reads: a mode with no deck
         ticked narrows nothing, so it is not counted as narrowing. */
      value: cardFilter.deckMode === "none" || (cardFilter.deckMode !== "any" && cardFilter.deckIds.length)
        ? cardFilter.deckMode
        : "any",
      quiet: "any",
      chip: cardFilter.deckMode === "none"
        ? "In no module"
        : `${cardFilter.deckMode === "out" ? "Not in" : "In"} ${plural(cardFilter.deckIds.length, "module")}`,
      onReset: () => setCardFilter((f) => ({ ...f, deckMode: NO_CARD_FILTER.deckMode, deckIds: NO_CARD_FILTER.deckIds })),
      /* Not a row of buttons: which decks is a list as long as the decks a
         teacher has made, and several of them at once. */
      custom: (
        <div className="at-deckfilter">
          <ChipPick
            label="In or out of the chosen modules"
            quiet="any"
            options={[
              { value: "any", label: "Any module" },
              { value: "in", label: "In these" },
              { value: "out", label: "Not in these" },
              { value: "none", label: "In no module" },
            ]}
            value={cardFilter.deckMode}
            onChange={(v) => setCardFilter((f) => ({ ...f, deckMode: v as typeof f.deckMode }))}
          />
          {cardFilter.deckMode === "none" && (
            <p className="at-hint">Cards that are in no module at all, so no student sees them.</p>
          )}
          {(cardFilter.deckMode === "in" || cardFilter.deckMode === "out") && (
            <>
              <CheckList
                options={modules.map((d) => ({
                  id: d.id,
                  title: d.title,
                  note: moduleSize(d),
                }))}
                chosen={cardFilter.deckIds}
                onToggle={(id, on) =>
                  setCardFilter((f) => ({
                    ...f,
                    deckIds: on ? f.deckIds.filter((x) => x !== id) : f.deckIds.concat([id]),
                  }))
                }
                empty="You have no modules yet."
              />
              <p className="at-hint">
                {!cardFilter.deckIds.length
                  ? "Tick a module. Until you do, this narrows nothing."
                  : cardFilter.deckMode === "in"
                  ? `Cards in ${cardFilter.deckIds.length === 1 ? "that module" : "any of those modules"}.`
                  : `Cards in none of ${cardFilter.deckIds.length === 1 ? "that module" : "those modules"}.`}
              </p>
            </>
          )}
        </div>
      ),
    },
    {
      key: "blanks",
      label: "Blanks",
      /* Narrowing from the moment a side is picked, whether or not a blank
         is named: "every sentence with a hole in it" is already a narrower
         list than every card. */
      value: cardFilter.blankMode,
      quiet: "any",
      chip: pickedLabel(BLANK_SIDES, cardFilter.blankMode),
      onReset: () => setCardFilter((f) => ({ ...f, blankMode: NO_CARD_FILTER.blankMode, blankNames: NO_CARD_FILTER.blankNames })),
      /* Which blank is a list as long as the blanks a teacher has written,
         so it is ticked rather than pressed — the same shape as the decks
         above it, learned once. */
      custom: (
        <div className="at-deckfilter">
          <ChipPick
            label="Which side of a blank a card is on"
            quiet="any"
            options={BLANK_SIDES}
            value={cardFilter.blankMode}
            onChange={(v: string) => setCardFilter((f) => ({ ...f, blankMode: v }))}
          />
          {(cardFilter.blankMode === "leaves" || cardFilter.blankMode === "fills") && (
            <>
              {/* One list for both sides, because a blank is one name
                  whichever side of it a card is on — and each row says what
                  the name is worth on both, which is where "this blank has
                  four sentences and nothing to put in them" is visible. */}
              <CheckList
                options={blanksHere.map((b) => ({
                  id: b.name,
                  title: b.name,
                  note: `left by ${plural(b.leaves, "card")} · filled by ${plural(b.fills, "card")}`,
                }))}
                chosen={cardFilter.blankNames}
                onToggle={(name, on) =>
                  setCardFilter((f) => ({
                    ...f,
                    blankNames: on
                      ? f.blankNames.filter((x) => x !== name)
                      : f.blankNames.concat([name]),
                  }))
                }
                empty="No blank has been written yet — neither a card with a hole in it nor a card that says it fills one."
              />
              <p className="at-hint">
                {!cardFilter.blankNames.length
                  ? cardFilter.blankMode === "leaves"
                    ? "Every card with a hole in it, whichever blank. Tick one to narrow it."
                    : "Every word other cards borrow, whichever blank it fills. Tick one to narrow it."
                  : `${
                      cardFilter.blankMode === "leaves" ? "Cards that leave" : "Cards that fill"
                    } ${cardFilter.blankNames.join(" or ")}.`}
              </p>
            </>
          )}
          {cardFilter.blankMode === "none" && (
            <p className="at-hint">
              Everything that fills no blank — the cards a student is actually
              asked about.
            </p>
          )}
        </div>
      ),
    },
    /* And where a card stands with review — the sentence cards a teacher
       has still to read. Last, because it is the newest question here and
       the others are where a teacher's hand already goes. */
    {
      key: "review",
      label: "Review",
      value: cardFilter.review,
      onChange: (v) => setCardFilter((f) => ({ ...f, review: v })),
      quiet: "any",
      chip: ({ waiting: "Waiting for review", sentences: "All sentences" } as Record<string, string>)[cardFilter.review],
      onReset: () => setCardFilter((f) => ({ ...f, review: NO_CARD_FILTER.review })),
      options: [
        { value: "any", label: "Any" },
        { value: "waiting", label: "Waiting" },
        { value: "sentences", label: "All sentences" },
      ],
    },
  ];
  const cardFilterProp: ListFilter = { groups: filterGroups, onClear: () => setCardFilter(NO_CARD_FILTER) };

  /**
   * A language's numbers and its clock, fetched when they are wanted.
   *
   * One request for everything this teacher has written, because the
   * answer is small and the alternative is a request per language on a
   * screen that already knows which language it is about.
   */
  const loadSystems = useCallback(async () => {
    const r = await API.mySystems();
    const numbers: NumberSystem[] = [];
    const times: TimeSystem[] = [];
    for (const one of r.systems || []) {
      /* Told apart by what they hold: a clock names the numbers it reads
         its hours from, and nothing else does. */
      if (one && typeof one === "object" && "minuteExprs" in one) {
        const read = readTimeSystem(one);
        if (read) times.push(read);
        continue;
      }
      const read = readNumberSystem(one);
      if (read) numbers.push(read);
    }
    setSystems({ numbers, times, signed: r.signed || {} });
  }, []);
  /* Fetched once on the way in as well: the numbers each part lends to
     sentences are behind blanks on the card screens, which have to know
     them before anybody opens the number screen. One small request. */
  useEffect(() => {
    void loadSystems().catch(() => {});
  }, [loadSystems]);

  /**
   * One system, saved whole.
   *
   * Whole-document last-write-wins, which is decided rather than
   * inherited: a lexicon is one thing a person edits in one sitting, and
   * merging two of them field by field would make a lexicon neither
   * teacher wrote. A save built on a copy somebody else has moved past is
   * refused and answered with what is there, which the message below
   * says in words — the cost of the decision, paid where it happens
   * rather than hidden.
   */
  function saveSystem(kind: "numbers" | "times", system: NumberSystem | TimeSystem, owner?: string) {
    return run(async () => {
      const r = await API.saveSystem(kind, system, owner);
      const saved = kind === "times" ? readTimeSystem(r.system) : readNumberSystem(r.system);
      /* Another teacher's shared set (0.696): theirs, so it is the space's
         list that is read again, not this teacher's own systems. */
      if (owner) {
        await loadSpaceSets();
        void refresh(true);
        return saved;
      }
      setSystems((held) => {
        const was = held || { numbers: [], times: [] };
        /* A first save since sign-off existed starts the system's sign-off,
           and the answer says where it stands. */
        const now = saved && "signed" in r
          ? { ...was, signed: { ...(was.signed || {}), [saved.id]: (r as any).signed ?? null } }
          : was;
        if (kind === "times") {
          const one = saved as TimeSystem | null;
          if (!one) return now;
          return { ...now, times: now.times.filter((t) => t.id !== one.id).concat([one]) };
        }
        const one = saved as NumberSystem | null;
        if (!one) return now;
        return { ...now, numbers: now.numbers.filter((n) => n.id !== one.id).concat([one]) };
      });
      /* Words written or taken out change which of a deck's parts reach
         anybody, and the decks say so — see deckSize. Fetched quietly, as
         the poll would. */
      void refresh(true);
      return saved;
    }, "Saved");
  }


  /*
   * A card that could not be sent is kept rather than lost.
   *
   * Everything a teacher does here was a bare request that threw: a card
   * written on a train, or a recording made in a bad moment, went with the
   * connection that failed to carry it, and the only warning came after
   * the typing rather than before it.
   *
   * Only a request that never reached the server is kept. That is the
   * whole of the rule, and it is what makes replaying one safe: the
   * server cannot have half-done something it never heard about, so the
   * card is either already there under its own id — an edit — or not there
   * at all. A request the server *answered*, even to refuse, has been
   * decided, and sending it again would either change nothing or write it
   * twice.
   */
  /* Decks a save asked to change and the server kept as they were,
     because they are locked. Collected by absorbSaved, said once. */
  const lockedHits = useRef<Set<string>>(new Set());

  /* The locked decks holding any of these cards. Deleting a card takes it
     out of every deck, locked or not, so the confirmation says which
     locked decks will lose it. */
  const lockedWarning = (ids: string[]) => {
    const held = modules
      .filter((d) => d.locked && MODULE_LOCKS && (d.cardIds || []).some((x) => ids.includes(x)))
      .map((d) => `"${d.title}"`);
    if (!held.length) return null;
    return (
      <p>
        <b>
          {held.length === 1 ? `The module ${held[0]} is locked` : `The modules ${held.join(", ")} are locked`}, but
          deleting still takes {ids.length === 1 ? "this card" : "these cards"} out of{" "}
          {held.length === 1 ? "it" : "them"}.
        </b>
      </p>
    );
  };

  /*
   * A save names what it changed, so the server writes only that and
   * leaves the rest of the card as it stands — see `touched` in save-card.
   * Worked out here, against the card as this screen holds it, for every
   * save that does not say for itself (the card editor does, by sending
   * the whole card into its changes): tagging a selection, narrowing a
   * blank, the Pronouns screen. Without it a whole card goes up, and on a
   * published card with changes waiting, the whole card is the changes —
   * saving a tag would publish them.
   */
  const touchedBy = (card: Partial<Card>, modules: string[]): string[] | undefined => {
    const was = card.id ? cardsNow.current.find((c) => c.id === card.id) : null;
    if (!was) return undefined;
    const keys = new Set([...Object.keys(card), ...Object.keys(was)]);
    const out = [...keys].filter((k) => !SAVE_BOOKKEEPING.has(k) &&
      JSON.stringify((card as Record<string, unknown>)[k] ?? null) !== JSON.stringify((was as Record<string, unknown>)[k] ?? null));
    if ([...(was.decks || [])].sort().join() !== [...modules].sort().join()) out.push("decks");
    return out;
  };
  /* Its offline pictures and recordings first (0.659): send-waiting.ts. */
  const sendCardMedia = (card: Partial<Card>) => sendWaitingMedia(card, snack);
  /* A save straight to the server, naming what it changed — for the
     screens that do not keep a save for later. */
  /* With the decks this screen believed the card was in, so the server
     applies only what was added or taken away (0.580). */
  const saveNamed = async (named: Partial<Card>, modules: string[]) => {
    const { card, waiting } = await sendCardMedia(named);
    /* Its media could not go, so neither can it: said as the connection. */
    if (waiting) throw new Error("offline");
    return API.saveCard(card, modules, card.id
      ? { touched: touchedBy(card, modules), decksWere: card.decks || [] }
      : { personal: mineSide });
  };
  /* Confirm that a sentence practises a word (0.814: one function for the
     In context tab and the Quality tab's Yes). */
  /* A link belongs where the words are. On a phrase card that is the
     card; on a conversation it is the turn that says them, because a
     scene has no text of its own and the session builder reads a line's
     own `uses` to know what it teaches. */
  const withUse = (card: Card, wordId: string, line: number | null | undefined): Card => {
    const add = (had: string[] | undefined) => [...new Set((had || []).concat([wordId]))];
    return line === null || line === undefined
      ? { ...card, uses: add(card.uses) }
      : { ...card, lines: linesOf(card).map((l: any, at: number) => (at === line ? { ...l, uses: add(l.uses) } : l)) } as Card;
  };
  /* Link a word to a sentence, or to lines of a scene, wherever the link
     lives (0.861). A line picked from a sentence card takes its words and
     its links from that sentence every time the scene is saved, so a link
     put on the line alone was undone by the same save that wrote it. It is
     put on the sentence first, and the scene is saved after, which brings
     its line up to date. Every "this sentence practises that word" goes
     through here. */
  const saveLinks = async (card: Card, wordId: string, at: (number | null | undefined)[]) => {
    const picked = at.filter((n): n is number => typeof n === "number" && !!pickedFrom(linesOf(card)[n]));
    for (const from of new Set(picked.map((n) => pickedFrom(linesOf(card)[n])))) {
      const source = cardsNow.current.find((c) => String(c.id) === from);
      if (!source || (source.uses || []).includes(wordId)) continue;
      absorbSaved(await saveNamed(withUse(source, wordId, null), source.decks || []));
    }
    const r = await saveNamed(at.reduce((c: Card, n) => withUse(c, wordId, n), card), card.decks || []);
    absorbSaved(r);
    /* A sentence of somebody else's, which this screen does not hold: the
       link did not stay, and saying it did would be worse than saying why. */
    if (r && r.card && picked.some((n) => !((linesOf(r.card)[n] || {}).uses || []).includes(wordId))) throw new Error("not-yours");
  };
  const linkWord = (card: Card, word: { id: string, ar: string, en: string }, line: number | null) =>
    run(
      async () => {
        await saveLinks(card, word.id, [line]);
        return { word, line };
      },
      (r: any) =>
        `"${r.word.en || r.word.ar}" is now taught inside that ${r.line === null ? "phrase" : "turn"}`
    );
  /* What Improve reads (0.857): the module as its score reads it. */
  const improveFor = (d: Module): { ctx: ImproveContext; earlier: Card[] } => {
    const { held, known, earlier, taughtBy, others, elsewhere } = readingOfModule(d);
    const titles = new Map(modules.map((m) => [m.id, m.title]));
    return {
      ctx: {
        lang: langOfModule(d) as Lang, module: { id: d.id, title: d.title }, held, own: others(), known, pool: lendable, taughtBy, elsewhere,
        modulesOf: (c) => (c.decks || []).map((id: string) => titles.get(id) || "").filter(Boolean),
      },
      earlier,
    };
  };
  /*
   * Saves what the check screen settled, in the order that lets every card
   * name only cards already there: new words, sentences, then scenes, and
   * the teacher's own cards after them. What went through is remembered in
   * `done`, so pressing again after a lost connection carries on rather
   * than making a second of each. New cards, and changes to a card's words,
   * wait for review as an import's do (IMPORTED_STATUS), or are published
   * where the teacher pressed that (13a); a card the
   * teacher already had is only linked, grouped, or put in or taken out of the module, and
   * keeps its status.
   */
  const improveSave = (d: Module) => async (
    result: ImproveResult, was: Map<string, Card>, done: Map<string, string>, publish: boolean, progress: (n: number, of: number) => void,
  ): Promise<string> => {
    const of = result.made.length + result.touched.length + result.changed.length;
    let n = 0;
    const step = () => { n += 1; progress(n, of); };
    progress(0, of);
    try {
      for (const card of result.made as Card[]) {
        const said = result.reviews[card.id];
        if (!done.has(card.id)) {
          const { review: _review, decks: _decks, ...body } = settled(card, done) as Card & { review?: unknown };
          /* One with a blank waits for its struck sentences to be recorded
             first, so no student is ever given one. */
          const out = publish && !said;
          const r: any = await API.saveCard({ ...body, id: "" }, [d.id], { status: IMPORTED_STATUS, personal: mineSide, ...(out ? { publish: true } : {}) });
          absorbSaved(r);
          done.set(card.id, String(r.card.id));
          if (out) done.set(`out|${card.id}`, "");
        }
        const id = done.get(card.id) as string;
        if (said && !done.has(`review|${card.id}`)) {
          absorbSaved(await API.reviewCard(id, said));
          done.set(`review|${card.id}`, "");
        }
        if (publish && !done.has(`out|${card.id}`)) {
          absorbSaved(await API.cardStatus(id, "published"));
          done.set(`out|${card.id}`, "");
        }
        step();
      }
      /* Only the fields this changed are sent, so what somebody else did
         to the card meanwhile stands. What was sent is remembered as it
         was sent: a check carried on later may have more for the card. */
      const differs = (card: Card, base: Card | undefined, fields: string[]) =>
        fields.filter((k) => JSON.stringify((card as any)[k] ?? null) !== JSON.stringify((base as any)?.[k] ?? null));
      const sent = (card: Card, touched: string[]) => JSON.stringify(touched.map((k) => (card as any)[k]));
      const now = new Map(was);
      for (const card of result.touched as Card[]) {
        const base = was.get(card.id);
        const touched = differs(card, base, ["uses", "fills", "lines", "decks"]);
        now.set(card.id, card);
        if (touched.length && done.get(`touch|${card.id}`) !== sent(card, touched)) {
          absorbSaved(await API.saveCard(settled(card, done), card.decks || [], { touched, decksWere: (base && base.decks) || [] }));
          done.set(`touch|${card.id}`, sent(card, touched));
        }
        step();
      }
      /* A card of theirs that was a draft, or waiting for review, goes out
         with the rest: they accepted it and pressed publish (0.863). */
      for (const id of publish ? result.added : []) {
        const status = was.get(id)?.status;
        if (!status || status === "published" || done.has(`out|${id}`)) continue;
        absorbSaved(await API.cardStatus(id, "published"));
        done.set(`out|${id}`, "");
      }
      for (const card of result.changed as Card[]) {
        const touched = differs(card, now.get(card.id), ["forms", "lines", "uses"]);
        if (done.get(`change|${card.id}`) !== sent(card, touched)) {
          absorbSaved(await API.saveCard(settled(card, done), card.decks || [],
            { touched, decksWere: card.decks || [], status: IMPORTED_STATUS, ...(publish ? { publish: true } : {}) }));
          done.set(`change|${card.id}`, sent(card, touched));
        }
        step();
      }
      return "";
    } catch (e) {
      return noConnection(e)
        ? "The connection dropped before everything was saved. Press the button again to carry on where it stopped."
        : API.explain(e);
    }
  };
  /* What an Add on the Quality tab changes (0.816): the card, into the
     module; under a word, a sentence linked to that word; under a
     sentence that uses a word the course doesn't teach, the sentence
     linked to the card, since the teacher has just said that is the word
     in it. Unlinked, the card was a word of the module no sentence
     practised yet, and the score fell. */
  const addPlan = (d: Module, id: string, forWord?: string, into?: { id: string; line?: number }) => {
    const card = cards.find((c) => String(c.id) === id);
    if (!card) return null;
    const sentence = into ? cards.find((c) => String(c.id) === into.id) : undefined;
    return {
      card: forWord ? { ...card, uses: [...new Set((card.uses || []).concat([forWord]))] } : card,
      decks: [...new Set((card.decks || []).concat([d.id]))],
      sentence: sentence ? withUse(sentence, String(card.id), into && into.line) : null,
      /* The sentence as it stands, for saveLinks to link. */
      linkTo: sentence || null,
    };
  };
  const sendOrKeep = useCallback(async (given0: Partial<Card>, modules: string[], given: API.SaveExtra = {}) => {
    /* Its offline pictures and recordings first; if they cannot go, the
       card is kept with them (0.659). */
    const media = await sendCardMedia(given0);
    const card = media.card;
    /* A new card made on the My space side is personal, for good (0.545). */
    const withSide = !card.id && mineSide ? { ...given, personal: true } : given;
    const extra: API.SaveExtra = withSide.touched || withSide.walk || withSide.into || !card.id
      ? withSide
      : { ...withSide, touched: touchedBy(card, modules) };
    try {
      if (media.waiting) throw new Error("offline");
      return await API.saveCard(card, modules, extra);
    } catch (e) {
      /* No connection, by the app's one rule — a deploy restarting the
         server included — keeps the card, as offline does (0.669). */
      if (!noConnection(e)) throw e;
      /* A space only being tried is never written to, later or now
         (README, "Trying a space"). */
      if (API.tryingSpace()) throw new Error("trying-space-save");
      /* With the space it was made in, so it is sent there whatever space
         the app is in when the connection comes back (0.580). */
      const kept = keepPending(CARD_OUTBOX, { card, decks: modules, extra, org: API.currentOrg() });
      /* Nowhere to keep it: said, and the editor stays open with what was
         typed (0.580, audit finding 6). */
      if (!kept) throw new Error("device-full");
      return { kept: true };
    }
  /* touchedBy reads the cards through a ref, so this is made once; and
     sendCardMedia only forwards to the snackbar, which is memoised. */
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mineSide]);

  /* And send them when there is something to send them down: the shared
     sender in send-waiting.ts, which the rest of the app uses too (0.669).
     A locked deck is said by it, so it is not said again here. */
  const sendKeptCards = useCallback(async () => {
    await sendWaitingCards({ say: snack, onSaved: absorbSaved });
    lockedHits.current.clear();
  /* absorbSaved and snack are stable for this purpose: the first writes
     through a state setter, the second forwards to a memoised snackbar. */
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    void sendKeptCards();
    return watchNet((off) => {
      if (!off) void sendKeptCards();
    });
  }, [sendKeptCards]);

  /* What the server answers to a save or a delete is enough to bring the
     lists up to date here, so nothing needs fetching again. A save used to
     be followed by three more requests, each reading every deck and course
     on the site; the background check still runs, so the lists cannot drift
     for long even if something here is missed. */
  function absorbSaved(r: any) {
    const card = r && r.card;
    if (!card) return;
    if (Array.isArray(r.locked)) for (const d of r.locked) lockedHits.current.add(d.title || "a module");
    setCards((prev) => {
      const i = prev.findIndex((c) => c.id === card.id);
      const next = { ...card, decks: card.decks || [] };
      if (i < 0) return prev.concat([next]);
      const out = prev.slice();
      out[i] = next;
      return out;
    });
    absorbModules(r.decks);
  }

  /* A card's status, from the menu beside Edit — see StatusMenu. The card
     on screen is the copy the server answers with. */
  const setStatus = (card: Card, to: StatusTo) =>
    run(
      async () => {
        /* Off a published card, Draft and Ready for review are taken back
           from students first, then given the status asked for: two calls
           in order, as the Select panel's Change status makes them. */
        let r = await API.cardStatus(card.id, to === "unpublish:review" ? "unpublish" : to);
        const want = to === "unpublish:review" ? "review" : to === "unpublish" ? "draft" : null;
        if (want && r.card.status !== want) r = await API.cardStatus(card.id, want);
        absorbSaved(r);
        /* The card on screen is the card as the server answered, drawn
           afresh — discarding changes or unpublishing changes its words. */
        setEditing((e) => (e && e.card && e.card.id === r.card.id
          ? { ...e, card: { ...r.card, decks: r.card.decks || e.card.decks || [] }, decks: r.card.decks || e.decks, opened: Date.now() }
          : e));
      },
      to === "published"
        ? card.status && card.status !== "published"
          ? "Published — students get it now"
          : "Changes published — students get them now"
        : to === "discard"
          ? "Changes discarded"
          : to === "unpublish"
            ? "Taken back from students — it is a draft"
            : to === "unpublish:review"
              ? "Taken back from students — ready for review"
            : to === "review"
              ? "Marked ready for review"
              : "Marked as a draft",
    );

  function absorbModules(records: Module[]) {
    if (!Array.isArray(records) || !records.length) return;
    setModules((prev) =>
      prev.map((d) => {
        const fresh = records.find((x) => x.id === d.id);
        return fresh ? { ...d, ...fresh, cardCount: (fresh.cardIds || []).length } : d;
      })
    );
  }

  function absorbDeleted(ids: string[]) {
    const gone = new Set(ids);
    if (!gone.size) return;
    setCards((prev) => prev.filter((c) => !gone.has(c.id)));
    setModules((prev) =>
      prev.map((d) => {
        const ids2 = (d.cardIds || []).filter((x) => !gone.has(x));
        return ids2.length === (d.cardIds || []).length
          ? d
          : { ...d, cardIds: ids2, cardCount: ids2.length };
      })
    );
  }

  /* How many of a deck's cards are waiting for review, said on the deck —
     a teacher looks after a deck, and what in it is not yet reaching
     students is the thing worth seeing without opening it. */
  const cardById = useMemo(() => new Map(cards.map((c) => [c.id, c])), [cards]);
  const moduleWaiting = (module: Module): string => {
    const n = (module.cardIds || []).filter((id) => waitingIds.has(id)).length;
    return n ? ` · ${n} to review` : "";
  };

  /* The languages of the ticked cards: the decks they can be added to. */
  const pickedLangs = useMemo(
    () =>
      new Set(
        pickedIds(selCards)
          .map((id) => cards.find((c) => c.id === id))
          .map((c) => c && langOfCard(c as Card))
          .filter(Boolean)
          .map((l) => (l as Lang).id)
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [selCards, cards, modules, languages, listedCards, moduleView]
  );
  /*
   * The language a deck made from the add-to-a-deck screen takes.
   *
   * Read off the cards going into it rather than asked for: they already
   * have one, and a teacher who teaches two languages should not have to
   * answer a question the selection has already answered. Where the
   * selection spans two, there is no right answer to read off it, so it
   * falls back to the one this teacher mostly teaches and says on screen
   * which it chose.
   */
  const newModuleLang = useMemo(
    () => (pickedLangs.size === 1 ? [...pickedLangs][0] : soleLangOn),
    [pickedLangs, soleLangOn]
  );

  /* Made, then ticked: the deck a teacher just named is the one they were
     about to choose, so choosing it again by hand is a step that says
     nothing. */
  const createModuleHere = (title: string) =>
    run(
      async () => {
        const r = await API.createModule(title, "", newModuleLang, mineSide);
        const made = r && r.deck;
        if (made) {
          setModules((prev) => prev.concat([made]));
          setPickedModules((prev) => prev.concat([made.id]));
        }
        return made;
      },
      (made) => `${(made && made.title) || title} created`
    );

  /* ---- a new deck takes over the screen, like a new card ----
     Saved, it opens as the deck itself: that is where its courses, its
     lock and its cards are. */
  if (naming) {
    return (
      <NewModule
        kind={newKind}
        courses={courses.map((c) => ({ id: c.id, title: c.title }))}
        initialCourse={namingFor ? namingFor.id : ""}
        choices={choicesOn}
        mustAsk={mustAskOn && !namingFor}
        initialLang={namingFor ? (namingFor.language as LangId) : knownOn.length === 1 ? soleLangOn : ""}
        busy={busy}
        onClose={() => { setNaming(null); setNamingFor(null); }}
        onSave={(title, lang, courseId) =>
          run(
            async () => {
              /* A unit is made on its course's path; a personal set is a
                 deck made, then marked as a set (0.633). */
              const r: any = newKind === "unit"
                ? await API.createUnit(courseId, title)
                : await API.createModule(title, "", namingFor ? (namingFor.language as LangId) : lang || soleLangOn, mineSide);
              if (newKind === "set" && r && r.deck && r.deck.id) await API.saveSet(r.deck.id, emptySet());
              /* Made from To do for a course: put in that course. A unit
                 is already on its course's path. */
              if (namingFor && newKind !== "unit" && r && r.deck && r.deck.id) await API.attachModule(r.deck.id, namingFor.id);
              setNaming(null);
              setNamingFor(null);
              await refresh();
              if (newKind === "unit") setUnitCourse(courseId);
              if (r && r.deck && r.deck.id) setOpenModule(r.deck.id);
            },
            `${title} created`
          )
        }
      />
    );
  }

  /* ---- a card: read, edited or made ----
     The editor, drawn over whichever list it was opened from rather than
     in place of it, the way a card read used to be: Back lands on the list
     where it was left, scrolled where it was scrolled. The screen is
     portalled to the app's root, so where in the tree it sits decides
     nothing else. */
  /* ---- reviewing a card's sentences takes over the screen ----
     Its sentences are worked out against every card this teacher holds,
     since what fills a blank is the whole collection. */
  const reviewScreen = reviewing ? (() => {
    const fresh = cards.find((c) => c.id === reviewing.id) || reviewing;
    const pool = lendable.some((c) => c.id === fresh.id) ? lendable : lendable.concat([fresh]);
    const lang = langOfCard(fresh) || languages[soleLang];
    /*
     * The editor's card, as the review left it.
     *
     * A review changes nothing the editor holds — the server keeps the
     * review beside the card's words — so the editor stays as it is, with
     * whatever the teacher had typed (0.580, audit finding 9). Narrowing a
     * blank does change the card's words, and an editor left holding the
     * old ones would quietly put them back on Save; that one, and only
     * that one, draws the editor afresh.
     */
    const took = (card: Card, redraw = false) => {
      setEditing((e) => (e && e.card && e.card.id === card.id
        ? { ...e, card: { ...e.card, ...card }, ...(redraw ? { opened: Date.now() } : null) }
        : e));
    };
    return (
      <ReviewScreen
        key={`${fresh.id}:${fresh.rev || 0}`}
        card={fresh}
        cards={pool}
        lang={lang}
        busy={busy}
        onClose={() => setReviewing(null)}
        onReview={async (change) => {
          setBusy(true);
          try {
            const r = await API.reviewCard(fresh.id, change);
            absorbSaved(r);
            took(r.card);
            setReviewing(null);
            snack("Review saved", "good");
          } finally {
            setBusy(false);
          }
        }}
        onNarrow={async (changed) => {
          setBusy(true);
          try {
            let frame: Card | null = null;
            for (const one of changed) {
              const r: any = await sendOrKeep({ ...one, id: one.id, lang: one.lang || "" }, one.decks || []);
              absorbSaved(r);
              if (r && r.card && r.card.id === fresh.id) frame = r.card;
            }
            if (frame) {
              took(frame, true);
              setReviewing(frame);
            }
            snack(`Narrowed — ${plural(Math.max(0, changed.length - 1), "word")} put in the group`, "good");
          } finally {
            setBusy(false);
          }
        }}
      />
    );
  })() : null;
  const editorScreen = editing ? (() => {
    const forModule = editing.decks[0]
      ? modules.find((d) => d.id === editing.decks[0])
      : modules[0] || { courses: [] };
    /* An explicit choice wins, then the card's own language, then the deck it
       is going into. With one language taught there is never a choice. */
    const editLang =
      (editing.lang && languages[editing.lang]) ||
      (editing.card ? langOfCard(editing.card) : langOfModule(forModule || ({ courses: [] } as any)));
    return (
      <CardEditor
        key={`${editing.opened || ""}`}
        card={editing.card}
        /* Who made it and who last changed it (0.711); saved cards only. */
        made={editing.card && editing.card.id ? madeLine(editing.card, account.handle, shortDate) : ""}
        lang={editLang || LANGUAGES[DEFAULT_LANGUAGE]}
        modules={modulesIn(new Set([(editLang || LANGUAGES[DEFAULT_LANGUAGE]).id]), editing.decks)}
        inModules={editing.decks}
        /* A deck made from the card's decks screen, in the card's language;
           the editor ticks it (0.594). */
        onCreateModule={(title) => {
          const langId = (editLang || LANGUAGES[DEFAULT_LANGUAGE]).id;
          return run(
            async () => {
              const r = await API.createModule(title, "", langId, mineSide);
              const made = r && r.deck;
              if (made) setModules((prev) => prev.concat([made]));
              return made;
            },
            (made) => `${(made && made.title) || title} created`
          );
        }}
        busy={busy}
        error={error}
        onClose={() => setEditing(null)}
        allCards={lendable}
        making={editing.making}
        draft={editing.draft || null}
        /* Read, until Edit: the same screen, locked. Cancel draws it afresh
           from the card, locked again, so nothing typed is left behind. */
        locked={!!editing.locked && !!editing.card && !!editing.card.id}
        onUnlock={() => setEditing((e) => (e ? { ...e, locked: false } : e))}
        onRelock={() => setEditing((e) => (e ? { ...e, locked: true, opened: Date.now() } : e))}
        /* "Not needed" on a card being read (0.776): that one field, saved
           on its own, so nothing else about the card can stop it. Kept to
           send later where there is no connection, as any save is. */
        onMarksNotNeeded={editing.card && editing.card.id ? async () => {
          const c = editing.card!;
          try {
            const r: any = await sendOrKeep({ id: c.id, lang: c.lang || "", marksNotNeeded: true }, c.decks || editing.decks || [], { touched: ["marksNotNeeded"] });
            absorbSaved(r);
            const saved: Card = (r && r.card) || { ...c, marksNotNeeded: true };
            setEditing((e) => (e && e.card && e.card.id === c.id ? { ...e, card: saved, decks: saved.decks || e.decks } : e));
            return true;
          } catch {
            return false;
          }
        } : undefined}
        status={(off) => {
          const c = editing.card;
          return c && c.id ? <StatusMenu card={c} disabled={busy || off} onStatus={(to) => setStatus(c, to)} /> : null;
        }}
        onExport={editing.card && editing.card.id ? () => exportCards([editing.card!.id]) : undefined}
        onDuplicate={editing.card && editing.card.id && canDuplicate(editing.card) ? () => duplicate(editing.card as Card) : undefined}
        copyOf={editing.copyOf}
        /* A My space card into the space (0.549, 3a): teachers and admins. */
        onToSpace={editing.card && editing.card.id && editing.card.personal && !personalOnly
          ? (move: boolean) => {
              setCardModule("");
              setCardToSpace({ card: editing.card as Card, move });
            }
          : undefined}
        about={
          editing.card && editing.card.id ? (
            <ReviewLine slim={!!editing.locked} state={reviewMap.get(editing.card.id)} onOpen={() => setReviewing(editing.card)} />
          ) : null
        }
        below={
          editing.card && editing.card.id ? (
            <TryExercises
              /* The card, and the screen it was opened from — a deck's card
                 list, say, so answering comes back to the card inside the
                 deck rather than to the space's front door. */
              back={{ cardId: editing.card.id, tab, deckId: openModule }}
              card={editing.card}
              cards={lendable}
              lang={editLang || undefined}
              /* With the personal sets and their lists, each with its
                 cards, so a set's picture is tried as a student meets it
                 — with a stand-in answer, a teacher having none (0.632). */
              /* `modules`, the name the trial reads: until 0.787 they went
                 as `decks` and arrived as nothing. */
              onTry={onTry ? (plan) => onTry({ ...plan, modules: setModulesForTrial() }) : undefined}
            />
          ) : null
        }
        onOpenCard={(other) =>
          /* Another card the Meanings block names: opened to read, as a
             card opened from a list is, or to edit where this one was. */
          setEditing({ card: other, decks: other.decks || [], lang: other.lang || (editLang || {}).id || "", opened: Date.now(), locked: !!editing.locked })
        }
        onSave={({ forms, note, name, examples, tenseExamples, category, sentence, decks: inModules, uses, fills, ref, spread, stripped, drill, scene: written, clue, capitals, carry, next, exit, publish, ...rest }) =>
          run(
            async () => {
              const [main, ...subs] = forms;
              /*
               * One card, one save.
               *
               * A conversation is a kind of card, so it goes up the way
               * every card does — the same request, the same decks, the
               * same revision — and this used to be two objects built in
               * two branches, which is what a separate sort of thing looks
               * like in code. What differs is only what a scene has
               * instead of a word: its name is the card's English, it has
               * no note, and the turns travel in `lines`.
               *
               * Which is why a scene reaches a student through the same
               * material payload as everything else.
               */
              const r = await sendOrKeep(
                {
                  id: editing.card ? editing.card.id : "",
                  lang: (editLang || {}).id || "",
                  ...(written
                    ? {
                        /* A scene's name is the card's own word: a
                           conversation has nothing else to put there, and
                           its turns are the lesson. It has no note — the
                           setting it once took is gone, and saying nothing
                           here clears one an older scene still holds. */
                        forms: [{ ar: "", en: written.title, lat: "" }],
                        note: "",
                        uses: [],
                        speakers: written.speakers,
                        you: written.you,
                        lines: written.lines,
                        /* A text or a conversation, said either way: the
                           server reads saying nothing as "unchanged", which
                           is what a build from before texts means by it. */
                        sceneKind: written.sceneKind,
                        /* A text's song (0.843): saying nothing takes it
                           off, which is what Remove means. */
                        song: written.song || undefined,
                      }
                    : {
                        /* The card's own word first, then every other form
                           of it — one list, which is how a card is stored
                           and how the editor has always held it. A form
                           with nothing written in it is not a form. */
                        forms: [
                          {
                            ...main,
                            ar: main.ar.trim(),
                            en: main.en.trim(),
                            lat: main.lat.trim(),
                            ...dimValues(main),
                            /* And whether the card's own word is asked
                               about, as against the forms under it: a verb
                               whose table is the lesson and whose
                               dictionary form is there to be read. */
                            ask: main.ask !== false,
                          },
                          ...subs.filter((f: any) => f.ar.trim() || f.en.trim()),
                        ],
                        note: note.trim(),
                        /* What to call it in a list, where its own words do
                           not name it — a verb saved as the form a
                           dictionary lists. Empty on every other card. */
                        name,
                        /* And the examples a verb's subjunctive is
                           practised in. Said every time, so a verb whose
                           examples were all taken off loses them. */
                        examples,
                        tenseExamples,
                        /* And what the teacher says the word is — a noun, a
                           verb, a name. Which table the editor offers
                           follows from it; nothing about how the card is
                           drilled reads it. */
                        category,
                        /* And whether it is a sentence — a frame other
                           cards are dropped into — which is the teacher's
                           answer and not something to be worked out from
                           the braces afterwards. A conversation is asked
                           nothing here: its turns are the cards. */
                        sentence,
                        uses,
                        /* Which blanks it fills — one name or several —
                           and whether it is a question of its own. A
                           conversation is neither: its turns are the cards,
                           and the editor does not offer either field on
                           one. */
                        fills,
                        /* The ID the teacher gave it, which another
                           card's blank may ask for by name. */
                        ref,
                        drill,
                        /* And that its word needs no vowel marks, where the
                           teacher said so (0.770): yes or no, so a no clears it. */
                        marksNotNeeded: !!(rest as { marksNotNeeded?: boolean }).marksNotNeeded,
                        /* Which verb column it is, where it is a pronoun the
                           Pronouns screen wrote: kept through an edit here,
                           since this screen does not ask it and a save
                           without it would take it away. */
                        ...(editing.card && editing.card.person ? { person: editing.card.person } : {}),
                        /* And what it reads as with "to be", for the same
                           reason: written on the Pronouns screen only. */
                        ...(editing.card && editing.card.enIs ? { enIs: editing.card.enIs } : {}),
                        ...(editing.card && editing.card.enAsk ? { enAsk: editing.card.enAsk } : {}),
                        /* Which meaning this card is, for a question
                           another card shares its prompt with. Said every
                           time, so a clue taken off comes off. */
                        clue,
                        /* And who a sentence is said to: "" takes it off. */
                        saidTo: String((rest as { saidTo?: string }).saidTo || ""),
                        /* And whether its English keeps its capitals,
                           where the editor asked: yes or no, so a no
                           stays a no — see capitals.ts. */
                        ...(typeof capitals === "boolean" ? { capitals } : {}),
                      }),
                },
                inModules,
                /* A new card starts as a draft, and a change to a published
                   card waits for publishing — see "A card's status" in
                   save-card. Its decks, ID and tags apply at once. */
                {
                  /* With the decks the editor opened with, so only what the
                     teacher added or took away is applied (0.580). */
                  ...(editing.card && editing.card.id ? { into: "changes" as const, decksWere: editing.decks } : { status: "draft" as const }),
                  /* Save and publish: the same save, out to students in
                     the same request — kept on the device with it, too. */
                  ...(publish ? { publish: true } : {}),
                },
              );
              absorbSaved(r);
              /*
               * And the renames the teacher said should follow the name,
               * and the tags they took off the collection.
               *
               * The editor holds one card, so it carries the answer out
               * rather than reaching for the rest: these are the names that
               * moved, and every other card that writes one is told. The
               * server rewrites both of that card's versions — what students
               * have and any changes waiting — since a blank has to find the
               * name in both. Through `sendOrKeep` like any card, so a
               * rename made on a train is kept and sent like anything else.
               *
               * The tags come off after the renames, so a tag renamed and
               * then taken off in one sitting comes off where it landed.
               * Only the tags come off: a sentence that asks for the name
               * goes on asking for it, which is the honest half of what the
               * teacher was told before they pressed.
               */
              const saved0 = r && r.card;
              const renames = (spread || []).filter((x) => x.from !== x.to);
              const drops = stripped || [];
              /* Worked out over a pool rather than the list in hand, so a
                 card the word below is also carried onto gets it on top of
                 the new name rather than instead of it. */
              const pool = new Map(cards.map((c) => [c.id, c] as [string, Card]));
              const moved = new Set<string>();
              for (const [id, other] of pool) {
                if (saved0 && id === saved0.id) continue;
                let next1: Card | null = other;
                for (const { from, to } of renames) next1 = renamedIn(next1, from, to) || next1;
                for (const name of drops) next1 = droppedIn(next1, name) || next1;
                if (next1 === other) continue;
                pool.set(id, next1);
                moved.add(id);
              }
              for (const id of moved) {
                const one = pool.get(id);
                if (!one) continue;
                absorbSaved(await sendOrKeep({ id, lang: one.lang || "" }, one.decks || [], { walk: { renames, drops } }));
              }
              /*
               * And the word itself, onto the other cards that share it,
               * where the teacher said so — see CarryAsk. A change to those
               * cards' words like any other, so on a published one it waits
               * with its changes, as this card's does.
               */
              for (const id of (carry && carry.ids) || []) {
                const other = pool.get(id);
                if (!other) continue;
                const next1 = carryWordChanges(other, carry!.changes);
                if (!next1) continue;
                const keys = Object.keys(next1).filter((k) => JSON.stringify((next1 as any)[k]) !== JSON.stringify((other as any)[k]));
                absorbSaved(await sendOrKeep({ ...next1, id, lang: next1.lang || "" }, next1.decks || [], { touched: keys, into: "changes" }));
                moved.add(id);
              }
              /* And the sentences a word made from the untaught
                 suggestion was found in, linked to it (0.828). */
              if (saved0 && saved0.id && !(editing.card && editing.card.id)) {
                const into = editing.linkInto || [];
                for (const sid of new Set(into.map((x) => x.id))) {
                  const one = pool.get(sid);
                  if (!one) continue;
                  await saveLinks(one, String(saved0.id), into.filter((x) => x.id === sid).map((x) => x.line));
                }
              }
              /*
               * And straight on to the next card, where the teacher asked
               * for another meaning of this word or another word for this
               * meaning: a copy of what was just saved, with what it means
               * emptied, or a new card with only the meaning in it. In no
               * deck either way — see MeaningsBlock.
               */
              const savedNow = r && r.card;
              if (next === "meaning" && savedNow) {
                setEditing({ card: anotherMeaningOf(savedNow), decks: [], lang: savedNow.lang || (editLang || {}).id || "", opened: Date.now() });
              } else if (next === "word" && savedNow) {
                setEditing({
                  card: null,
                  decks: [],
                  lang: savedNow.lang || (editLang || {}).id || "",
                  making: "word",
                  draft: anotherWordDraft(savedNow, (savedNow.forms || [])[0] || null),
                  opened: Date.now(),
                });
              } else if (exit || !savedNow) {
                setEditing(null);
              } else {
                /* Save: back to reading the card as saved — a new one
                   included, which has an id from here on. Drawn afresh, so
                   the screen is the card and nothing left over from the
                   writing of it. */
                setEditing((e) => (e ? { ...e, card: savedNow, decks: savedNow.decks || [], draft: undefined, making: undefined, copyOf: undefined, locked: true, opened: Date.now() } : e));
              }
              /* Whether the card just saved turns up in phrases already
                 written. Counted against the list with the new card in
                 it — it is the thing being looked for, and the list in
                 hand was taken before it existed. */
              const saved = r && r.card;
              const waiting =
                written || !saved
                  ? 0
                  : pairsIn(
                      cards.filter((c) => c.id !== saved.id).concat([saved]),
                      editLang || LANGUAGES[DEFAULT_LANGUAGE]
                    ).filter((pair) => !pair.confirmed && pair.word.id === saved.id).length;
              return {
                name: (written ? written.title : main.en.trim() || main.ar.trim()) || "Card",
                /* Kept for later rather than saved, which is a different
                   promise and has to read as one. */
                kept: !!(r && r.kept),
                published: !!publish,
                waiting,
                /* And how many other cards a rename followed the name
                   into, which is the one thing about this save that
                   happened somewhere the teacher was not looking. */
                moved: moved.size,
                /* And whatever the server had to cut to store it — a
                   thirteenth turn, a fifth speaker. Every one of those
                   caps used to apply in silence, so the only way to find
                   out was to notice what was gone. */
                trimmed: (r && r.trimmed) || [],
                /* And where it stands with students, which a save no
                   longer settles: a draft, or a published card whose
                   changes wait. */
                waits: !saved
                  ? ""
                  : saved.status && saved.status !== "published"
                    ? "draft"
                    : saved.changes
                      ? "changes"
                      : "",
              };
            },
            /* Named, because the editor closes on save: without the word
               back there is nothing left on screen to confirm which card
               it was. English first — it is the one field a teacher can
               always read at a glance.
               And where the card that was just saved turns up in phrases
               already written, say so — that is the moment the link is
               worth making, and the alternative is a deck whose coverage
               quietly falls as it grows. */
            (done: { name: string, kept: boolean, published: boolean, waiting: number, trimmed: string[], moved: number, waits: string }) =>
              done.kept
                ? done.published
                  ? `${done.name} saved on this device. It will be sent and published when you're back online.`
                  : `${done.name} ${SAVED_FOR_LATER.charAt(0).toLowerCase()}${SAVED_FOR_LATER.slice(1)}`
                : done.published && !done.moved && !done.trimmed.length && !done.waiting
                ? `${done.name} saved and published — students get it now`
                : done.moved
                ? `${done.name} saved · the new name went into ${plural(done.moved, "other card")}`
                : done.trimmed.length
                ? `${done.name} saved — but ${done.trimmed.join(" and ")} did not fit and ${done.trimmed.length === 1 ? "was" : "were"} left out`
                : done.waiting
                ? `${done.name} saved · it turns up in ${plural(done.waiting, "phrase")} you have written — confirm them under In context`
                : done.waits === "draft"
                ? `${done.name} saved as a draft — students get it once it's published`
                : done.waits === "changes"
                ? `${done.name} saved — students get the changes once they're published`
                : `${done.name} saved`
          )
        }
        onDelete={
          editing.card
            ? (() => {
                const doomed = editing.card;
                return () => setConfirm({ kind: "card", card: doomed, action: () => {} });
              })()
            : undefined
        }
        confirming={cardToSpace ? (
          <ConfirmModal
            title={`${cardToSpace.move ? "Move" : "Copy"} this card to ${spaceName}?`}
            confirmLabel={cardToSpace.move ? "Move it" : "Copy it"}
            danger={false}
            busy={busy || !cardModule}
            body={
              <>
                <p>
                  {cardToSpace.move
                    ? "The card becomes the space's, in the module you choose. Nothing stays in My space."
                    : "A copy goes into the module you choose. The copy and this card won't stay in sync."}
                </p>
                <RadioGroup
                  name="card-to-space"
                  label="Into which module"
                  value={cardModule}
                  onChange={setCardModule}
                  options={allModules.filter((x) => !x.personal).map((x) => ({ value: x.id, label: x.title }))}
                />
              </>
            }
            onCancel={() => setCardToSpace(null)}
            onConfirm={() =>
              run(async () => {
                await API.cardToSpace(cardToSpace.card.id, cardModule, cardToSpace.move);
                setCardToSpace(null);
                setEditing(null);
                await refresh();
              })
            }
          />
        ) : 
          exportScreen ? exportScreen : confirm && confirm.kind === "card" && confirm.card ? (
            <ConfirmModal
              title={`Delete "${leadOf(confirm.card).en || leadOf(confirm.card).ar}"?`}
              confirmLabel="Delete the card"
              confirmWord={leadOf(confirm.card).en || leadOf(confirm.card).ar}
              busy={busy}
              body={
                <>
                  {confirm.card.owner && confirm.card.owner !== account.handle ? <OthersWork what="card" /> : null}
                  <p>
                    Gone from every module, and from your students' apps. Recordings go too. This
                    can't be undone.
                  </p>
                  {lockedWarning([confirm.card.id])}
                </>
              }
              onCancel={() => setConfirm(null)}
              onConfirm={() =>
                run(async () => {
                  const gone = confirm.card;
                  if (!gone) return;
                  await API.deleteCard(gone.id);
                  absorbDeleted([gone.id]);
                  setConfirm(null);
                  setEditing(null);
                })
              }
            />
          ) : null
        }
      />
    );
  })() : null;
  /* The review is drawn over the card's editor where one is open, in the
     same place in the tree, never instead of it: taking the editor down
     took everything typed into it (0.580, audit finding 9). */
  const cardScreen = editorScreen ? <>{editorScreen}{reviewScreen}</> : null;
  if (reviewScreen && !editorScreen) return reviewScreen;




  /* ---- what a deck can hold besides cards: parts of the numbers, and
         pronouns ----
     Numbers are one document per language and pronouns one screen, so
     neither is a card a teacher would find in a list to add. This is the
     one place a deck takes them: the parts of the numbers by name — 0 to
     9, 20 to 99, telling the hour — each bringing the
     words it is built of, and the pronouns one person at a time. Nothing
     of either reaches a student except through a deck. */
  const numberPartsOf = (langId: LangId | undefined) => [
    ...((composerFor(langId) || { ranges: () => [] }).ranges()),
    ...((timeComposerFor(langId) || { ranges: () => [] }).ranges()),
  ];
  /* One teacher's pronouns (0.696): the named teacher's, or else the
     viewer's own where they have any here, or else the earliest written —
     the set a course uses until someone chooses. Material can hold several
     teachers' sets, and "the pronouns" a deck takes is one of them. */
  const pronounCardsOf = (langId: LangId | undefined, owner?: string | null): Card[] => {
    const all = cards.filter((c) => isPronounCard(c) && c.lang === langId && !isTwinPronoun(c));
    /* A card with no owner yet is one this teacher just made, kept on this
       device until it can be sent. */
    const ownerOf = (c: Card) => String(c.owner || account.handle);
    const owners = [...new Set(all.map(ownerOf))];
    const earliest = [...all].sort((a, b) => (Number(a.created) || 0) - (Number(b.created) || 0))[0];
    const whose = owner || (owners.includes(account.handle) ? account.handle : earliest ? ownerOf(earliest) : "");
    const own = owner || owners.length > 1 ? all.filter((c) => ownerOf(c) === whose) : all;
    /* The people are an entry for each group, in order (0.928). */
    const order = groupPronouns(own).filter(isPronounGroup).flatMap((g) => g.members);
    return order.map((id) => own.find((c) => c.id === id)).filter(Boolean) as Card[];
  };
  const stepIn = (langId: LangId, c: Card) => peopleStepOf(c, (languages[langId] || {}).people);
  /* One teacher's endings (0.851), chosen the way the pronouns are. */
  const endingCardsOf = (langId: LangId | undefined, owner?: string | null): Card[] => {
    const all = cards.filter((c) => isEndingCard(c) && c.lang === langId);
    const ownerOf = (c: Card) => String(c.owner || account.handle);
    const owners = [...new Set(all.map(ownerOf))];
    const earliest = [...all].sort((a, b) => (Number(a.created) || 0) - (Number(b.created) || 0))[0];
    const whose = owner || (owners.includes(account.handle) ? account.handle : earliest ? ownerOf(earliest) : "");
    const own = owner || owners.length > 1 ? all.filter((c) => ownerOf(c) === whose) : all;
    const group = groupPronouns(own).find(isEndingGroup) as PronounGroup | undefined;
    const order = group ? group.members : [];
    return order.map((id) => own.find((c) => c.id === id)).filter(Boolean) as Card[];
  };
  /* The words the endings are practised on (0.851): the cards in the
     language ticked for it, whichever teacher of the space wrote them —
     the set is the school's, as the pronouns are. */
  const endingWordsOf = (langId: LangId | undefined): Card[] =>
    cards.filter((c) => practisesEndings(c) && c.lang === langId && !isSetCard(c));
  /* Which ranges of a language's numbers this teacher's words can build —
     the test a student's device applies (see rangeChecks), so "written"
     here means what it means to them. */
  const openRanges = (langId: LangId): Set<string> => {
    const sys = systems ? systems.numbers.find((n) => n.languageId === langId) || null : null;
    const clock = sys && systems
      ? systems.times.find((t) => t.languageId === langId && t.numberSystemId === sys.id) || null
      : null;
    return new Set(
      rangeChecks(composerFor(langId), sys, timeComposerFor(langId), clock).filter((c) => c.open).map((c) => c.range.id),
    );
  };
  /* A language's word sets, each with how much is written and how many
     of the language's decks hold it — see WordSet. */
  const wordSetsOf = (langId: LangId, owner?: string): WordSet[] => {
    const lang = languages[langId];
    const inLang = modules.filter((d) => ((langOfModule(d) || {}).id || d.lang) === langId);
    const out: WordSet[] = [];
    const parts = composerFor(langId) ? numberPartsOf(langId) : [];
    if (parts.length) {
      const ready = openRanges(langId);
      const ids = new Set(parts.map((r) => r.id));
      out.push({
        kind: "numbers",
        lang: langId,
        name: "Numbers",
        written: parts.filter((r) => ready.has(r.id)).length,
        total: parts.length,
        unit: "part",
        decks: inLang.filter((d) => partsNow(d.parts || []).some((p) => ids.has(p))).length,
        open: () => {
          setSetOwner(null);
          setNumbering(langId);
        },
      });
    }
    if (lang && (hasPronouns(lang) || hasPeople(lang))) {
      const own = pronounCardsOf(langId, owner);
      const people = hasPeople(lang);
      const holding = new Set(own.flatMap((c) => c.decks || []));
      out.push({
        kind: "pronouns",
        lang: langId,
        name: people ? "People" : "Pronouns",
        ...(people ? { said: peopleSaid(own.length) } : {}),
        written: own.length,
        total: people ? own.length : pronounPersonsOf(verbOf(lang)).length,
        unit: "pronoun",
        decks: inLang.filter((d) => holding.has(d.id)).length,
        open: () => {
          setSetOwner(owner || null);
          setPeopleStep(0);
          setPronouning(langId);
        },
      });
    }
    /* The endings (0.851), Arabic's: a column of the attached table each. */
    if (lang && hasEndingsSet(lang)) {
      const own = endingCardsOf(langId, owner);
      const holding = new Set(own.flatMap((c) => c.decks || []));
      out.push({
        kind: "endings",
        lang: langId,
        name: "Attached pronouns",
        written: own.length,
        total: endingSlotsOf(attachedOf(lang)).length,
        unit: "attached pronoun",
        decks: inLang.filter((d) => holding.has(d.id)).length,
        open: () => {
          setSetOwner(owner || null);
          setEnding(langId);
        },
      });
    }
    return out;
  };
  /* The endings into a deck or out of it (0.851), as the pronouns go. */
  const endingsInModule = (langId: LangId, moduleId: string, on: boolean, set?: Card[]) =>
    run(async () => {
      const chosen = set || endingCardsOf(langId);
      const ids = new Set(chosen.map((c) => c.id));
      const others = cards.filter((c) => isEndingCard(c) && c.lang === langId && !ids.has(c.id));
      for (const card of chosen.concat(others)) {
        const inNow = card.decks || [];
        const want = on && ids.has(card.id);
        if (want === inNow.includes(moduleId)) continue;
        absorbSaved(await saveNamed(card, want ? inNow.concat([moduleId]) : inNow.filter((x) => x !== moduleId)));
      }
    }, on ? "Added to the module" : "Taken out of the module");
  /* The pronouns into a deck or out of it, from their own screen (0.569):
     every pronoun card of the language, as Add existing cards does it. */
  /* A module holds one teacher's pronouns (0.696): putting a set in takes
     any other teacher's out, and taking them out takes out every one. */
  /* And of the people one group (0.928), given its step: the module keeps
     the other groups it has of the same teacher's. */
  const pronounsInModule = (langId: LangId, moduleId: string, on: boolean, set?: Card[], step = 0) =>
    run(async () => {
      const chosen = (set || pronounCardsOf(langId)).filter((c) => !step || stepIn(langId, c) === step);
      const ids = new Set(chosen.map((c) => c.id));
      const ownerOf = (c: Card) => String(c.owner || account.handle);
      const whose = chosen.length ? ownerOf(chosen[0]) : "";
      const others = cards.filter((c) => isPronounCard(c) && c.lang === langId && !ids.has(c.id) &&
        (!step || stepIn(langId, c) === step || (on && ownerOf(c) !== whose)));
      for (const card of chosen.concat(others)) {
        const inNow = card.decks || [];
        const want = on && ids.has(card.id);
        if (want === inNow.includes(moduleId)) continue;
        absorbSaved(await saveNamed(card, want ? inNow.concat([moduleId]) : inNow.filter((x) => x !== moduleId)));
      }
    }, on ? "Added to the module" : "Taken out of the module");

  /* ---- the Word sets tab (0.569; a tab since 0.689; by teacher since 0.696) ----
     My space: the teacher's own sets, each with the way to share it with
     the space. Material: the teacher's own sets, then every set another
     teacher has shared with the space, under that teacher's name, any of
     which a teacher here may open and edit. Each language's under its name
     where more than one is switched on. A set opens over the tab, and
     closing it comes back here. */
  const wordSetsTab = () => {
    const several = wordSetLangsOn.length > 1;
    const langName = (id: LangId) => (languages[id] || { name: id }).name;
    /* My space: as the sets always were, and Share under each. */
    const ownTiles = (langId: LangId) => (
      <div className="at-decklist2">
        {wordSetsOf(langId).map((s) => (
          <div key={s.kind}>
            <OpenRow
              title={s.name}
              meta={wordSetLine(s)}
              onOpen={s.open}
              label={several ? `${s.name}, ${langName(langId)}` : undefined}
            />
            {personalOnly ? null : (
              <div className="at-mt2 at-mb3">
                <Button
                  size="sm"
                  icon="upload"
                  /* Something to share: a pronoun written, or numbers begun. */
                  disabled={busy || (s.kind === "numbers"
                    ? !(systems && systems.numbers.some((n) => n.languageId === langId))
                    : !s.written)}
                  onClick={() => setSharing(s)}
                >
                  {`Share with ${spaceName}`}
                </Button>
              </div>
            )}
          </div>
        ))}
      </div>
    );
    /* Material (0.713): one tile per kind and language, the school's set —
       the first written in the space, whoever wrote it, which any teacher
       here can correct — or the teacher's own where the space has none. */
    const sharedTiles = (langId: LangId) => {
      if (!spaceSets) return null;
      const lang = languages[langId];
      const rows: { key: string; title: string; meta: string; by: string; open: () => void }[] = [];
      for (const own of wordSetsOf(langId, account.handle)) {
        const owner = (spaceSets.school[own.kind] || {})[langId] || "";
        if (!owner || owner === account.handle) {
          rows.push({ key: own.kind, title: own.name, meta: wordSetLine(own), by: "", open: own.open });
          continue;
        }
        if (own.kind === "numbers") {
          const n = spaceSets.numbers.find((x) => x.lang === langId && x.owner === owner);
          if (!n || !composerFor(langId)) continue;
          const sys = readNumberSystem(n.numbers);
          const clock = n.times ? readTimeSystem(n.times) : null;
          /* Counted as the teacher's own are, over every part the language
             has — its numbers and its clock — so two tiles never disagree. */
          const parts = numberPartsOf(langId);
          const open = new Set(
            rangeChecks(composerFor(langId), sys, timeComposerFor(langId), clock && sys && clock.numberSystemId === sys.id ? clock : null)
              .filter((c) => c.open).map((c) => c.range.id),
          );
          const written = parts.filter((r) => open.has(r.id)).length;
          rows.push({
            key: "numbers",
            title: "Numbers",
            meta: written === parts.length ? `All ${plural(parts.length, "part")} written` : written === 0 ? "Not started" : `${written} of ${plural(parts.length, "part")} written`,
            by: n.name,
            open: () => {
              setSetOwner(owner);
              setNumbering(langId);
            },
          });
        } else if (own.kind === "endings") {
          /* The endings (0.851), as the pronouns below. */
          const p = spaceSets.endings.find((x) => x.lang === langId && x.owner === owner);
          if (!p || !lang) continue;
          const total = endingSlotsOf(attachedOf(lang)).length;
          const decks = new Set(p.cards.flatMap((c) => c.decks || [])).size;
          rows.push({
            key: "endings",
            title: "Attached pronouns",
            meta: `${p.cards.length >= total ? `All ${plural(total, "attached pronoun")} written` : `${p.cards.length} of ${plural(total, "attached pronoun")} written`} · ${decks ? `in ${plural(decks, "module")}` : "in no module yet"}`,
            by: p.name,
            open: () => {
              setSetOwner(owner);
              setEnding(langId);
            },
          });
        } else if (lang && (hasPronouns(lang) || hasPeople(lang))) {
          const p = spaceSets.pronouns.find((x) => x.lang === langId && x.owner === owner);
          if (!p) continue;
          const total = pronounPersonsOf(verbOf(lang)).length;
          const decks = new Set(p.cards.flatMap((c) => c.decks || [])).size;
          rows.push({
            key: "pronouns",
            title: own.name,
            meta: hasPeople(lang)
              ? `${peopleSaid(p.cards.filter((c) => !isPersonOff(c)).length)} · ${decks ? `in ${plural(decks, "module")}` : "in no module yet"}`
              : `${p.cards.length >= total ? `All ${plural(total, "pronoun")} written` : `${p.cards.length} of ${plural(total, "pronoun")} written`} · ${decks ? `in ${plural(decks, "module")}` : "in no module yet"}`,
            by: p.name,
            open: () => {
              setSetOwner(owner);
              setPeopleStep(0);
              setPronouning(langId);
            },
          });
        }
      }
      return (
        <div className="at-decklist2">
          {rows.map((t) => (
            <div key={t.key}>
              <OpenRow title={t.title} meta={t.meta} onOpen={t.open} label={several ? `${t.title}, ${langName(langId)}` : undefined} />
              {t.by ? <Help>{`Started by ${t.by}.`}</Help> : null}
            </div>
          ))}
        </div>
      );
    };
    const tiles = mineSide ? ownTiles : sharedTiles;
    return (
      <>
        {/* One line per tab, matching Modules and Cards (0.725). That any
            teacher here can edit a set is said inside the set instead. */}
        {/* Only while the list is short (0.740, the owner's choice): once
            there are five, the teacher knows what a word set is. */}
        {wordSetLangsOn.reduce((n, id) => n + wordSetsOf(id, account.handle).length, 0) < EXPLAIN_UNDER ? (
          <Help className="at-mb3">
            A word set is a ready-made group of cards taught together, like numbers. Fill it in once per language, then add it to a module.
          </Help>
        ) : null}
        {!mineSide && !spaceSets ? <Help>Fetching the shared word sets…</Help> : null}
        {several
          ? wordSetLangsOn.map((id) => (
            <Section key={id} title={langName(id)}>
              {tiles(id)}
            </Section>
          ))
          : wordSetLangsOn.length ? tiles(wordSetLangsOn[0]) : null}
        {sharing ? (
          <ConfirmModal
            title={`Share your ${sharing.name.toLowerCase()} with ${spaceName}?`}
            confirmLabel="Share"
            danger={false}
            busy={busy}
            body={
              <p>
                {sharing.kind === "endings"
                  ? `A copy goes into ${spaceName}'s Material under your name, with the words you practise them on. Its teachers can use it in their modules, edit it, and choose it for a course. Sharing again later brings that copy up to date with yours.`
                  : sharing.kind === "pronouns"
                  ? `A copy goes into ${spaceName}'s Material under your name. Its teachers can use it in their modules, edit it, and choose it for a course. Sharing again later brings that copy up to date with yours.`
                  : `Your numbers are listed in ${spaceName}'s Material under your name. Its teachers can use them, edit them, and choose them for a course. They stay one set: an edit made there changes your numbers too.`}
              </p>
            }
            onCancel={() => setSharing(null)}
            onConfirm={() =>
              run(async () => {
                await API.shareWordSet(sharing.kind, sharing.lang);
                setSharing(null);
                await refresh(true);
              }, `Shared with ${spaceName}`)
            }
          />
        ) : null}
      </>
    );
  };
  /* Where nothing below draws a list to sit over, it is the screen. */
  if (cardScreen && (pronouning || ending || numbering || (!openModule && courseView))) return cardScreen;

  /* ---- filling in the numbers a deck builds from ----
         Sits before the deck screen so that closing it lands back on the
         deck, the way the deck picker sits before the course. ---- */
  /* ---- a language's pronouns ---- */
  /* A feminine column, switched for the whole space: the tick on Pronouns
     and on Attached pronouns (0.856). None on a teacher's own space. */
  const switchColumn = (langId: string) => (personalOnly ? undefined : (id: string, on: boolean) =>
    run(async () => {
      const was = columns[langId] || [];
      const want = on ? [...new Set(was.concat([id]))] : was.filter((x) => x !== id);
      const r = await API.setSpaceColumns(langId, want);
      setColumns((c) => ({ ...c, [langId]: r.columns }));
      /* And on the account this device holds, so Teaching opened
         again before the next sign-in check shows it as it is. */
      const held = API.loadAccount() as any;
      if (held && held.org && typeof held.org === "object") {
        const withCols = (o: any) => ({ ...o, columns: { ...(o.columns || {}), [langId]: r.columns } });
        const here = String(held.org.id || "");
        API.saveAccount({
          ...held,
          org: withCols(held.org),
          ...(Array.isArray(held.orgs) ? { orgs: held.orgs.map((o: any) => (o && o.id === here ? withCols(o) : o)) } : {}),
        });
      }
    }, on ? "Switched on for the whole space" : "Switched off; nothing written is lost"));
  if (pronouning) {
    const pLang = languages[pronouning];
    if (!pLang || !(hasPronouns(pLang) || hasPeople(pLang))) {
      setPronouning(null);
      return null;
    }
    /* Whose set (0.696): one opened from Material's Word sets is that
       teacher's, as the server last listed it with anything saved here
       since laid over it; otherwise the one set this side shows. */
    const shared = setOwner && !mineSide && spaceSets
      ? spaceSets.pronouns.find((p) => p.owner === setOwner && p.lang === pronouning) || null
      : null;
    const setCards = shared
      ? shared.cards.map((c) => cards.find((x) => x.id === c.id) || c)
        .concat(cards.filter((x) => isPronounCard(x) && x.lang === pronouning && x.owner === setOwner && !shared.cards.some((c) => c.id === x.id)))
      : pronounCardsOf(pronouning, setOwner);
    /* With any "I (f)" card of the same teacher's (0.851), which the
       lists leave out and the screen folds into "I". */
    const setWhose = String((setCards[0] && setCards[0].owner) || setOwner || account.handle);
    const editorCards = setCards.concat(
      cards.filter((x) => isTwinPronoun(x) && x.lang === pronouning && String(x.owner || account.handle) === setWhose && !setCards.includes(x)),
    );
    const forOwner = setOwner && setOwner !== account.handle ? setOwner : "";
    const setInModules = modules
      .filter((d) => ((langOfModule(d) || {}).id || d.lang) === pronouning)
      .map((d) => ({ id: d.id, title: String(d.title || ""), locked: !!d.locked, cardCount: d.cardCount || 0 }));
    const saveOne = async (card: Partial<Card>, inModules: string[]) => {
      const r = await sendOrKeep(card, inModules, !card.id && forOwner ? { forOwner } : {});
      absorbSaved(r);
      if (shared) void loadSpaceSets().catch(() => {});
      return r;
    };
    const closeSet = () => {
      setPronouning(null);
      setSetOwner(null);
    };
    /* The same set, for a language whose *I* and *you* are chosen for the
       two of them (0.925): with the ones switched off, which no list has. */
    if (hasPeople(pLang)) {
      const off = cards.filter((x) => isPersonOff(x) && x.lang === pronouning && String(x.owner || account.handle) === setWhose && !setCards.includes(x));
      return (
        <PeopleEditor
          lang={pLang}
          sharedNote={mineSide ? undefined : SHARED_SET}
          cards={setCards.concat(off)}
          busy={busy}
          onClose={closeSet}
          modules={setInModules}
          startAt={peopleStep}
          onModule={(moduleId, on, step) => pronounsInModule(pronouning, moduleId, on, setCards.filter((c) => !isPersonOff(c)), step)}
          onSave={saveOne}
        />
      );
    }
    return (
      <PronounsEditor
        lang={pLang}
        sharedNote={mineSide ? undefined : SHARED_SET}
        cards={editorCards}
        busy={busy}
        onClose={closeSet}
        modules={setInModules}
        onModule={(moduleId, on) => void pronounsInModule(pronouning, moduleId, on, setCards)}
        switches={columns[pronouning] || []}
        onSwitch={switchColumn(pronouning)}
        onRemove={async (gone) => {
          /* The "I (f)" card, once its recordings are on "I" (0.851). One
             that cannot go now — someone else's, or no connection — stays,
             and the next save tries again; students never get it anyway. */
          try {
            await API.deleteCard(gone.id);
            absorbDeleted([gone.id]);
          } catch {
            /* kept for next time */
          }
        }}
        onSave={saveOne}
      />
    );
  }

  /* ---- a language's endings (0.851) ---- */
  if (ending) {
    const eLang = languages[ending];
    if (!eLang || !hasEndingsSet(eLang)) {
      setEnding(null);
      return null;
    }
    const shared = setOwner && !mineSide && spaceSets
      ? spaceSets.endings.find((p) => p.owner === setOwner && p.lang === ending) || null
      : null;
    const setCards = shared
      ? shared.cards.map((c) => cards.find((x) => x.id === c.id) || c)
        .concat(cards.filter((x) => isEndingCard(x) && x.lang === ending && x.owner === setOwner && !shared.cards.some((c) => c.id === x.id)))
      : endingCardsOf(ending, setOwner);
    const words = endingWordsOf(ending);
    const forOwner = setOwner && setOwner !== account.handle ? setOwner : "";
    /* The words that can carry endings: a word, not a verb, and not one
       of a word set's own cards — on My space, the teacher's own. */
    const candidates = cards.filter((c) =>
      c.lang === ending && !isSetCard(c) && (!mineSide || !!c.personal) &&
      wordKindOf(c, eLang) === "word" && String(c.category || "") !== "verb");
    const tick = (card: Card, on: boolean) =>
      run(async () => {
        absorbSaved(await saveNamed({ ...card, withEndings: on ? true : undefined }, card.decks || []));
      }, on ? "Added to the words" : "Taken off the words");
    return (
      <EndingsEditor
        lang={eLang}
        sharedNote={mineSide ? undefined : SHARED_SET}
        cards={setCards}
        words={words}
        busy={busy}
        onClose={() => {
          setEnding(null);
          setEndingPick(false);
          setSetOwner(null);
        }}
        modules={modules
          .filter((d) => ((langOfModule(d) || {}).id || d.lang) === ending)
          .map((d) => ({ id: d.id, title: String(d.title || ""), locked: !!d.locked, cardCount: d.cardCount || 0 }))}
        onModule={(moduleId, on) => void endingsInModule(ending, moduleId, on, setCards)}
        switches={columns[ending] || []}
        onSwitch={switchColumn(ending)}
        onAddWord={() => setEndingPick(true)}
        onRemoveWord={(card) => void tick(card, false)}
        onOpenWord={(card) => setEditing({ card, decks: card.decks || [], opened: Date.now() })}
        picker={endingPick ? (
          <AddSheet
            title="Add a word"
            lede="A noun or a preposition. Its attached pronouns are practised once they are written."
            find="Find a word"
            none="You have no words in this language yet."
            rows={candidates.map((c) => ({
              id: c.id,
              title: `${String(leadOf(c).ar || "")} · ${String(leadOf(c).en || "")}`,
              meta: endingsWritten(c, attachedOf(eLang)) ? undefined : "No attached pronouns written yet",
              on: practisesEndings(c),
            }))}
            onToggle={(id, on) => {
              const card = cards.find((c) => c.id === id);
              if (card) void tick(card, !on);
            }}
            onClose={() => setEndingPick(false)}
          />
        ) : undefined}
        onSave={async (card, inModules) => {
          const r = await sendOrKeep(card, inModules, !card.id && forOwner ? { forOwner } : {});
          absorbSaved(r);
          if (shared) void loadSpaceSets().catch(() => {});
          return r;
        }}
      />
    );
  }

  if (numbering) {
    const numLang = languages[numbering];
    if (!numLang || !composerFor(numbering)) {
      setNumbering(null);
      return null;
    }
    /* Fetched on the way in. Until it lands there is nothing to edit, and
       showing empty boxes that are about to be filled in would invite
       somebody to type over their own work. */
    if (!systems) {
      return <FetchingSystems name={numLang.name} load={loadSystems} onBack={() => setNumbering(null)} />;
    }
    /* Another teacher's numbers, opened from Material's Word sets (0.696):
       as the server last listed them, saved back as theirs. */
    const theirs = setOwner && setOwner !== account.handle && !mineSide && spaceSets
      ? spaceSets.numbers.find((n) => n.owner === setOwner && n.lang === numbering) || null
      : null;
    const whose = theirs ? theirs.owner : account.handle;
    const held = theirs
      ? readNumberSystem(theirs.numbers)
      : systems.numbers.find((n) => n.languageId === numbering) || null;
    const numbers =
      held || emptyNumberSystem("", whose, numbering, Date.now(), (composerFor(numbering) || { version: 1 }).version);
    const clock =
      (theirs ? (theirs.times ? readTimeSystem(theirs.times) : null) : systems.times.find((t) => t.languageId === numbering)) ||
      (timeComposerFor(numbering)
        ? emptyTimeSystem(
            "",
            whose,
            numbering,
            numbers.id,
            Date.now(),
            (timeComposerFor(numbering) || { version: 1 }).version,
          )
        : null);
    return (
      <NumberSystemEditor
        lang={numLang}
        sharedNote={mineSide ? undefined : SHARED_SET}
        numbers={numbers}
        times={clock}
        busy={busy}
        onClose={() => {
          setNumbering(null);
          setSetOwner(null);
        }}
        onSave={theirs ? (kind, system) => saveSystem(kind, system, theirs.owner) : saveSystem}
        error={error}
        cards={cards as unknown as Record<string, unknown>[]}
        /* The decks in this language and the parts each holds — the same
           setting a deck's Numbers and pronouns screen writes, reached from
           the part's end. */
        modules={modules
          .filter((d) => (langOfModule(d) || { id: "" }).id === numbering)
          .map((d) => ({ id: d.id, title: String(d.title || ""), parts: partsNow(d.parts || []), locked: !!d.locked, cardCount: d.cardCount || 0 }))}
        onModulePart={(moduleId, rangeId, on) =>
          run(async () => {
            const d = modules.find((x) => x.id === moduleId);
            if (!d) return;
            const had = partsNow(d.parts || []);
            const parts = on ? had.concat(had.includes(rangeId) ? [] : [rangeId]) : had.filter((x) => x !== rangeId);
            const r: any = await API.setModuleParts(moduleId, parts);
            setModules((prev) =>
              prev.map((x) =>
                x.id === moduleId
                  ? { ...x, parts: r.parts || parts, ...(r.partsWaiting ? { partsWaiting: r.partsWaiting } : null) }
                  : x
              )
            );
          }, on ? "Added to the module" : "Taken out of the module")
        }
      />
    );
  }

  /* ---- adding the selected cards to decks, or taking them out ----
     One screen for both places cards are selected: the Cards tab, and
     inside a deck — where the deck already open is left off the list,
     there being nothing to add a card to that it is already in. ---- */
  const cardActionScreen = (inModule?: string) => {
    const close = () => {
      setCardAction(null);
      setPickedModules([]);
    };
    return (
      <ModulePickScreen
        title={
          cardAction === "add"
            ? "Add the selected cards to…"
            : "Take the selected cards out of…"
        }
        modules={(cardAction === "add" ? modulesIn(new Set([...pickedLangs, newModuleLang])) : modules).filter((d) => d.id !== inModule)}
        chosen={pickedModules}
        onToggle={(id, on) =>
          setPickedModules((x) => (on ? x.filter((y) => y !== id) : x.concat([id])))
        }
        /* Only when adding: there is nothing to take a card out of that
           was made a moment ago. */
        onCreate={cardAction === "add" ? createModuleHere : undefined}
        /* The cards decide, so say which language it will be — silently
           making a deck in the wrong one is a thing nothing here shows
           until a student opens it. */
        newHint={newModuleLang ? `It will be a ${languageName(languages, newModuleLang)} deck.` : ""}
        busy={busy}
        confirm={cardAction === "add" ? "Add" : "Remove"}
        confirmOff={!pickedModules.length}
        onCancel={close}
        onConfirm={() =>
          run(
            async () => {
              /* Counted rather than assumed: a card already in
                 the deck is skipped, so the number selected is
                 not the number changed. */
              let changed = 0;
              for (const id of pickedIds(selCards)) {
                const card = cards.find((c) => c.id === id);
                if (!card) continue;
                const inNow = card.decks || [];
                const next =
                  cardAction === "add"
                    ? [...new Set(inNow.concat(pickedModules))]
                    : inNow.filter((x) => !pickedModules.includes(x));
                if (next.length === inNow.length) continue;
                absorbSaved(await saveNamed(card, next));
                changed += 1;
              }
              close();
              setSelCards(new Set());
              return changed;
            },
            (changed) =>
              changed
                ? `${plural(changed, "card")} ${cardAction === "add" ? "added" : "removed"}`
                : "Nothing to change — they were already like that"
          )
        }
      />
    );
  };

  /* ---- putting a group tag on the selected cards, or taking one off ----
     What the tag sheet in the editor does to one card, done to every card
     selected, from both places cards are selected. The tags offered are
     the ones already written in the selected cards' languages — a tag is a
     name cards agree on, so a new one made here is held to the same rules
     as one made in the editor: never a card's ID, nor a kind of word.
     Each card goes through taggedIn or droppedIn, so a sentence takes no
     tag and no card goes past its limit, as on the card's own screen. ---- */
  const tagActionScreen = () => {
    const adding = tagAction === "add";
    const picked = pickedIds(selCards)
      .map((id) => cards.find((c) => c.id === id))
      .filter(Boolean) as Card[];
    const inLangs = (c: Card) => {
      const l = langOfCard(c);
      return !!l && pickedLangs.has(l.id);
    };
    const pool = cards.filter(inLangs);
    const kinds = [...pickedLangs].flatMap((id) =>
      languages[id] ? categoriesOf(languages[id]).map((k) => String(k.id).toLowerCase()) : [],
    );
    const tally = (list: Card[]) => {
      const out = new Map<string, number>();
      for (const c of list) for (const name of fillNames(c)) out.set(name, (out.get(name) || 0) + 1);
      return out;
    };
    const onPicked = tally(picked);
    const inAll = tally(pool.filter((c) => !isSentence(c)));
    /* Adding: every tag there is, and any made here a moment ago. Taking
       off: only the ones some selected card carries. */
    const names = adding
      ? [...new Set([...inAll.keys(), ...pickedTags])]
      : [...onPicked.keys()];
    names.sort((a, b) => a.localeCompare(b));
    const typed = slotName(newTagName);
    const held = typed ? refClash(typed, pool as unknown as Record<string, unknown>[], "", kinds) : null;
    const typedTrouble = !held
      ? ""
      : held.kind === "card"
        ? "A card's name is that already, so it cannot be a group as well."
        : held.kind === "category"
          ? "That name is spoken for by a kind of word, which every card of that kind fills already."
          : "";
    const makeTag = () => {
      if (!typed || typedTrouble) return;
      setPickedTags((x) => (x.includes(typed) ? x : x.concat([typed])));
      setNewTagName("");
    };
    const close = () => {
      setTagAction(null);
      setPickedTags([]);
      setNewTagName("");
    };
    return (
      <Screen
        title={adding ? "Add the selected cards to groups" : "Remove the selected cards from groups"}
        onBack={close}
      >
        <Help>
          {adding
            ? "Tick the groups every selected card should be in. Wherever a sentence has a blank for one of these groups, these cards can fill it."
            : "Tick the groups to take the selected cards out of. Sentences that have a blank for a group keep the blank."}
        </Help>
        {adding && (
          <div className="at-formblock at-mb3">
            <Field label="New group" hint={typedTrouble}>
              <div className="at-blanknew">
                <input
                  className="at-input"
                  placeholder="Name a new group"
                  aria-label="Name a new group"
                  value={newTagName}
                  onChange={(e) => setNewTagName(e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, "").slice(0, 24))}
                  onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); makeTag(); } }}
                />
                <Button variant="ghost" size="sm" icon="add" disabled={!typed || !!typedTrouble} onClick={makeTag}>
                  Create
                </Button>
              </div>
            </Field>
          </div>
        )}
        <CheckList
          options={names.map((name) => ({
            id: name,
            title: name,
            note: [
              `on ${onPicked.get(name) || 0} of the ${plural(picked.length, "selected card")}`,
              adding ? (inAll.get(name) ? `${plural(inAll.get(name) || 0, "card")} in all` : "new") : "",
            ]
              .filter(Boolean)
              .join(" · "),
          }))}
          chosen={pickedTags}
          onToggle={(id, on) => setPickedTags((x) => (on ? x.filter((y) => y !== id) : x.concat([id])))}
          empty={adding ? "No groups yet. Make one above." : "None of the selected cards is in a group."}
        />
        <div className="at-row at-mt5">
          <Button variant="ghost" onClick={close} icon="close">
            Cancel
          </Button>
          <Button variant="primary"
            disabled={!pickedTags.length || busy}
            onClick={() =>
              run(
                async () => {
                  /* Counted rather than assumed, as decks are: a card that
                     already had the tag is not a card changed, and the
                     ones that could not take it are said, not dropped. */
                  let changed = 0;
                  let sentences = 0;
                  let full = 0;
                  for (const card of picked) {
                    let next: Card = card;
                    for (const name of pickedTags) {
                      next = (adding ? taggedIn(next, name) : droppedIn(next, name)) || next;
                    }
                    if (adding) {
                      if (isSentence(card)) sentences += 1;
                      else if (pickedTags.some((name) => !fillNames(next).includes(name))) full += 1;
                    }
                    if (next === card) continue;
                    absorbSaved(await saveNamed(next, card.decks || []));
                    changed += 1;
                  }
                  close();
                  setSelCards(new Set());
                  return { changed, sentences, full };
                },
                ({ changed, sentences, full }) =>
                  [
                    changed
                      ? `${plural(changed, "card")} ${adding ? "added to" : "taken out of"} ${pickedTags.length === 1 ? "a group" : "groups"}`
                      : "Nothing to change — they were already like that",
                    sentences ? `${plural(sentences, "sentence")} left out: a sentence is in no group` : "",
                    full ? `${plural(full, "card")} already in ${MAX_FILLS} groups, the most a card may be in` : "",
                  ]
                    .filter(Boolean)
                    .join(". "),
              )
            }
            icon="check"
          >
            {adding ? "Add" : "Take off"}
          </Button>
        </div>
      </Screen>
    );
  };

  /* The status of every selected card at once — the card screen's status
     menu, for many. Publish sends out drafts and cards waiting for review,
     and the changes on published cards that have any. Draft and Ready for
     review take published cards away from students, so they ask first and
     say how many (the owner's call, 0.592): the card is unpublished, which
     brings its unpublished changes with it, then given the status asked
     for. One request per card, as tagging is; a card that is someone
     else's is counted and left, not the end of the batch. */
  const statusActionScreen = () => {
    if (!statusAction) return null;
    const picked = pickedIds(selCards)
      .map((id) => cards.find((c) => c.id === id))
      .filter(Boolean) as Card[];
    const live = (c: Card) => !c.status || c.status === "published";
    const published = picked.filter(live);
    const drafts = picked.filter((c) => !live(c));
    const wouldChange = (to: "draft" | "review" | "published") =>
      to === "published"
        ? drafts.length + published.filter((c) => c.changes).length
        : drafts.filter((c) => c.status !== to).length + published.length;
    const to = statusAction.to;
    const close = () => setStatusAction(null);
    const go = () => {
      if (!to) return;
      run(
        async () => {
          let changed = 0;
          let refused = 0;
          for (const card of picked) {
            try {
              if (to === "published") {
                if (live(card) && !card.changes) continue;
                absorbSaved(await API.cardStatus(card.id, "published"));
              } else if (live(card)) {
                const r = await API.cardStatus(card.id, "unpublish");
                absorbSaved(r.card.status === to ? r : await API.cardStatus(card.id, to));
              } else {
                if (card.status === to) continue;
                absorbSaved(await API.cardStatus(card.id, to));
              }
              changed += 1;
            } catch (e) {
              if ((e as Error).message === "not-yours") refused += 1;
              else throw e;
            }
          }
          close();
          setSelCards(new Set());
          return { changed, refused };
        },
        ({ changed, refused }: { changed: number; refused: number }) =>
          [
            changed
              ? to === "published"
                ? `${plural(changed, "card")} published — students get them now`
                : `${plural(changed, "card")} marked ${to === "review" ? "ready for review" : "as drafts"}`
              : "Nothing to change — they were already like that",
            refused ? `${plural(refused, "card")} belong to someone else and stayed` : "",
          ]
            .filter(Boolean)
            .join(". "),
      );
    };
    const choices: { id: "draft" | "review" | "published"; title: string }[] = [
      { id: "draft", title: "Draft" },
      { id: "review", title: "Ready for review" },
      { id: "published", title: "Publish" },
    ];
    return (
      <Screen title="Change the status of the selected cards" onBack={close}>
        <Help>
          Publish sends drafts and cards waiting for review out to students, and publishes any changes on cards
          they already have. Draft and Ready for review take published cards away from students until they are
          published again.
        </Help>
        <CheckList
          options={choices.map((c) => ({
            id: c.id,
            title: c.title,
            note: `changes ${wouldChange(c.id)} of the ${plural(picked.length, "selected card")}`,
          }))}
          chosen={to ? [to] : []}
          onToggle={(id, on) => setStatusAction({ to: on ? null : (id as "draft" | "review" | "published") })}
        />
        <div className="at-row at-mt5">
          <Button variant="ghost" onClick={close} icon="close">
            Cancel
          </Button>
          <Button
            variant="primary"
            icon="check"
            disabled={!to || busy}
            onClick={() => (to !== "published" && published.length ? setStatusAction({ to, asking: true }) : go())}
          >
            Change status
          </Button>
        </div>
        {statusAction.asking && (
          <ConfirmModal
            title={`Unpublish ${plural(published.length, "card")}?`}
            confirmLabel="Unpublish them"
            busy={busy}
            body={
              <p>
                {published.length === 1 ? "One of the selected cards is" : `${published.length} of the selected cards are`}{" "}
                published. Students will stop seeing {published.length === 1 ? "it" : "them"} until{" "}
                {published.length === 1 ? "it is" : "they are"} published again. Any changes waiting on{" "}
                {published.length === 1 ? "it" : "them"} stay, and become the card.
              </p>
            }
            onCancel={() => setStatusAction({ to })}
            onConfirm={go}
          />
        )}
      </Screen>
    );
  };

  /* What a saved deck holds of the things the screen can change, in the
     shape a draft of it takes — so starting to edit is copying this, and
     whether anything has changed is comparing against it. */
  const draftOf = (d: Module): ModuleDraft => {
    const langId = (langOfModule(d) || {}).id || d.lang;
    return {
      title: d.title,
      locked: !!d.locked,
      courses: (d.courses || []).map((l: any) => l.courseId),
      parts: partsNow(d.parts || []),
      pronouns: pronounCardsOf(langId).filter((c) => (c.decks || []).includes(d.id)).map((c) => c.id),
    };
  };

  /* Everything an edit holds, written in one go when it is saved — the
     lock last when it is going on and first when it is coming off, so
     cards going in or out of the deck in the same save are not refused
     by it. */
  const saveModule = (d: Module, now: ModuleDraft) => {
    const was = draftOf(d);
    const langId = (langOfModule(d) || {}).id || d.lang;
    const title = now.title.trim();
    return run(
      async () => {
        if (title !== d.title) await API.renameModule(d.id, title);
        if (!now.locked && was.locked) await API.lockModule(d.id, false);
        for (const id of now.courses) if (!was.courses.includes(id)) await API.attachModule(d.id, id);
        for (const id of was.courses) if (!now.courses.includes(id)) await API.detachModule(d.id, id);
        if (!sameSet(now.parts, was.parts)) await API.setModuleParts(d.id, now.parts);
        for (const card of pronounCardsOf(langId)) {
          const inNow = card.decks || [];
          const want = now.pronouns.includes(card.id);
          if (want === inNow.includes(d.id)) continue;
          absorbSaved(await saveNamed(card, want ? inNow.concat([d.id]) : inNow.filter((x) => x !== d.id)));
        }
        if (now.locked && !was.locked) await API.lockModule(d.id, true);
        setModuleDraft(null);
        await refresh();
      },
      `${title} saved`
    );
  };

  /* A deck put in or taken out of a course from its own screen, saved as
     it is tapped, as the course's screen does (0.725, the owner's 1a). A
     deck being edited has its draft brought along, so Save does not put
     back what was just changed. */
  const saveModuleCourse = (d: Module, courseId: string, on: boolean) => {
    if (moduleSaving[courseId]) return;
    const course = courses.find((c) => c.id === courseId);
    const where = course ? course.title : "the course";
    setModuleSaving((now) => ({ ...now, [courseId]: on ? "drop" : "add" }));
    run(
      async () => {
        const r: any = on ? await API.detachModule(d.id, courseId) : await API.attachModule(d.id, courseId);
        const saved = r && r.deck;
        if (saved && Array.isArray(saved.courses))
          setModules((prev) => prev.map((x) => (x.id === d.id ? { ...x, courses: saved.courses } : x)));
        else await refresh(true);
        /* A unit's place in the course's path comes back too, which its
           page's Courses rows read (0.740). */
        if (r && r.course && Array.isArray(r.course.decks))
          setCourses((prev) => prev.map((x) => (x.id === courseId
            ? { ...x, decks: r.course.decks, path: r.course.path, pathLive: r.course.pathLive, opened: r.course.opened }
            : x)));
        setModuleDraft((dd) => (dd ? {
          ...dd,
          courses: on ? dd.courses.filter((x) => x !== courseId) : dd.courses.concat([courseId]),
        } : dd));
      },
      on ? `${d.title} taken out of ${where}` : `${d.title} added to ${where}`,
    ).finally(() =>
      setModuleSaving((now) => {
        const next = { ...now };
        delete next[courseId];
        return next;
      }),
    );
  };

  /* A deck's word sets — its number ranges and the language's pronouns —
     written straight away from the deck's screen. A deck
     being edited has its draft brought along, so saving the edit does not
     put back what was just changed. */
  const saveBuiltins = async (d: Module, parts: string[], pronounsOn: boolean) => {
    const langId = (langOfModule(d) || {}).id || d.lang;
    if (!sameSet(parts, draftOf(d).parts)) {
      /* Put on screen from the answer, as the Numbers screen does, so
         nothing has to fetch every deck again to show it. */
      const r: any = await API.setModuleParts(d.id, parts);
      setModules((prev) =>
        prev.map((x) =>
          x.id === d.id
            ? { ...x, parts: (r && r.parts) || parts, ...(r && r.partsWaiting ? { partsWaiting: r.partsWaiting } : null) }
            : x
        )
      );
    }
    /* The people go in and out a group at a time, by pronounsInModule. */
    const people = hasPeople(languages[langId as LangId]);
    const pron = people ? [] : pronounCardsOf(langId);
    for (const card of pron) {
      const inNow = card.decks || [];
      if (pronounsOn === inNow.includes(d.id)) continue;
      absorbSaved(await saveNamed(card, pronounsOn ? inNow.concat([d.id]) : inNow.filter((x) => x !== d.id)));
    }
    setModuleDraft((dd) => (dd ? { ...dd, parts, ...(people ? {} : { pronouns: pronounsOn ? pron.map((c) => c.id) : [] }) } : dd));
  };
  /* Add existing cards: the teacher's cards in the deck's language, ticked
     where they are in it already. Nothing changes until Done. The word
     sets were listed above them until 0.808; they have a panel of their
     own now (wordSetsSheet), so the cards start at the top. */
  const addingScreen = (d: Module) => {
    const langId = (langOfModule(d) || {}).id || d.lang;
    const picked = adding || { ids: [] };
    const everyOwn = cards.filter((c) => c.lang === langId && !isSetCard(c));
    const own = sortCards(
      filterCards(everyOwn, cardFilter, waitingIds),
      sortKey,
      newestFirst,
    );
    const flip = (ids: string[], id: string) => (ids.includes(id) ? ids.filter((x) => x !== id) : ids.concat([id]));
    /* Saved a card at a time, so the button counts them off: with a dozen
       picked it is a wait, and a count is what says it is still moving.
       What each save answers is put on screen as it comes (absorbSaved),
       so nothing is fetched again at the end. */
    const apply = () => {
      if (applying) return;
      const changing = cards.filter(
        (c) => c.lang === langId && !isSetCard(c) && picked.ids.includes(c.id) !== (c.decks || []).includes(d.id)
      );
      setApplying({ done: 0, total: changing.length });
      run(async () => {
        let done = 0;
        for (const c of changing) {
          const inNow = c.decks || [];
          const want = picked.ids.includes(c.id);
          absorbSaved(await saveNamed(c, want ? inNow.concat([d.id]) : inNow.filter((x) => x !== d.id)));
          done += 1;
          setApplying({ done, total: changing.length });
        }
        setAdding(null);
      }, `${d.title} saved`).finally(() => setApplying(null));
    };
    return (
      <Screen title="Add existing cards" onBack={() => setAdding(null)} backIcon="close" backLabel="Cancel"
        className="cardform"
        action={
          applying ? (
            <Button variant="primary" size="sm" disabled aria-busy="true">
              <span className="at-spin" aria-hidden="true" />
              <span role="status">
                {applying.total > 1 && applying.done < applying.total
                  ? `Saving ${applying.done + 1} of ${applying.total}…`
                  : "Saving…"}
              </span>
            </Button>
          ) : (
            <Button variant="primary" size="sm" className="iconly" aria-label="Done" title="Done" onClick={apply}>
              <Icon name="check" />
            </Button>
          )
        }
      >
        <Notice kind="error">{error}</Notice>
        <Section title="Your cards">
          <ItemList
            noun="card"
            items={own}
            total={everyOwn.length}
            sort={cardSort}
            filter={cardFilterProp}
            size="small"
            match={cardMatches}
            empty={cards.some((c) => c.lang === langId && !isSetCard(c)) ? "No cards match the filter." : "You have no cards in this language yet."}
            renderItem={(c: Card) => {
              const on = picked.ids.includes(c.id);
              const said = cardWords(c, langOfCard(c));
              return (
                <button
                  className={`at-ck${on ? " on" : ""}`}
                  role="checkbox"
                  aria-checked={on}
                  onClick={() => setAdding({ ...picked, ids: flip(picked.ids, c.id) })}
                >
                  <span className="at-ckbox">{on ? "✓" : ""}</span>
                  <span className="at-cktext">
                    <b>{said.word}</b>
                    {said.meaning ? <i> {said.meaning}</i> : null}
                  </span>
                </button>
              );
            }}
          />
        </Section>
      </Screen>
    );
  };
  const openAdding = (d: Module) => {
    setAdding({ ids: cards.filter((c) => (c.decks || []).includes(d.id) && !isSetCard(c)).map((c) => c.id) });
  };

  /* Whether the module's language has word sets at all: where it has none,
     nothing offers to add them. */
  const hasWordSets = (d: Module) => {
    const langId = (langOfModule(d) || {}).id || d.lang;
    return numberPartsOf(langId).length > 0 || wordSetsOf(langId).some((s) => s.kind === "pronouns" || s.kind === "endings");
  };
  /* Add word sets: every set of the module's language as a row saying Add
     or Added, saved as it is tapped — as a module's courses are, and as the
     Numbers and Pronouns screens already put a set in a module from their
     side. Each row says how much of the set is written. */
  const wordSetsSheet = (d: Module) => {
    const langId = (langOfModule(d) || {}).id || d.lang;
    const was = draftOf(d);
    const parts = numberPartsOf(langId);
    const pron = pronounCardsOf(langId);
    const ready = parts.length ? openRanges(langId) : new Set<string>();
    const pronSet = wordSetsOf(langId).find((s) => s.kind === "pronouns");
    const pronOn = was.pronouns.length > 0;
    const PRON = "builtin:pronouns";
    /* The people, a row for each group (0.928), as the numbers have one
       for each range. */
    const PEOPLE = "builtin:people:";
    const groups = hasPeople(languages[langId]) ? PEOPLE_GROUPS.map((_, n) => {
      const own = pron.filter((c) => stepIn(langId, c) === n + 1);
      return {
        id: `${PEOPLE}${n + 1}`,
        title: peopleGroupName(n + 1),
        disabled: !own.length,
        meta: own.length ? undefined : "None written yet",
        on: own.some((c) => (c.decks || []).includes(d.id)),
        saving: setSaving[`${PEOPLE}${n + 1}`],
      };
    }) : [];
    const ends = endingCardsOf(langId);
    const endSet = wordSetsOf(langId).find((s) => s.kind === "endings");
    const endOn = ends.some((c) => (c.decks || []).includes(d.id));
    const END = "builtin:endings";
    const rows = parts.map((r): { id: string; title: string; meta?: string; on: boolean; saving?: "add" | "drop"; disabled?: boolean } =>
      ({ id: r.id, title: partName(r), meta: ready.has(r.id) ? undefined : "Words still to write", on: was.parts.includes(r.id), saving: setSaving[r.id] }))
      .concat(groups)
      .concat(pronSet && !groups.length ? [{
        id: PRON,
        title: pronSet.name,
        /* Nothing to put in a module until one is written: a module holds
           the pronouns as their cards. */
        disabled: !pron.length,
        meta: !pron.length
          ? "None written yet"
          : pronSet.written < pronSet.total
            ? `${pronSet.written} of ${plural(pronSet.total, "pronoun")} written`
            : undefined,
        on: pronOn,
        saving: setSaving[PRON],
      }] : [])
      /* The endings (0.851): their cards, and the words they are
         practised on come with them to students. */
      .concat(endSet ? [{
        id: END,
        title: "Attached pronouns",
        disabled: !ends.length,
        meta: !ends.length
          ? "None written yet"
          : endSet.written < endSet.total
            ? `${endSet.written} of ${plural(endSet.total, "attached pronoun")} written`
            : undefined,
        on: endOn,
        saving: setSaving[END],
      }] : []);
    const toggle = (id: string, on: boolean) => {
      /* One at a time: each save sends the whole of what the module holds. */
      if (Object.keys(setSaving).length) return;
      const row = rows.find((r) => r.id === id);
      const name = row ? row.title : "Word set";
      setSetSaving({ [id]: on ? "drop" : "add" });
      if (id.startsWith(PEOPLE)) {
        void pronounsInModule(langId, d.id, !on, undefined, Number(id.slice(PEOPLE.length))).finally(() => setSetSaving({}));
        return;
      }
      if (id === END) {
        void endingsInModule(langId, d.id, !on).finally(() => setSetSaving({}));
        return;
      }
      run(
        () => saveBuiltins(
          d,
          id === PRON ? was.parts : on ? was.parts.filter((x) => x !== id) : was.parts.concat([id]),
          id === PRON ? !on : pronOn,
        ),
        on ? `${name} taken out of ${d.title}` : `${name} added to ${d.title}`,
      ).finally(() => setSetSaving({}));
    };
    return (
      <AddSheet
        title="Word sets"
        lede="Lists every language has, written once for the language. A set still being written can go in: students get what is written so far."
        rows={rows}
        onToggle={toggle}
        onClose={() => setAddingSets(false)}
      />
    );
  };

  /* Out of this deck, at once, with Undo: a card, the pronouns, or a range
     of the numbers. Nothing is deleted. */
  const removeFromModule = (d: Module, items: any[]) => {
    const was = draftOf(d);
    /* The endings' entry (0.851) goes as its cards: the set is nothing
       but them, and the words come with it only while it is in. A group
       of the people (0.928) the same, leaving the other groups. */
    const endingsOut = items.filter((x) => isEndingGroup(x) || (isPronounGroup(x) && x.step)).flatMap((g: PronounGroup) =>
      g.members.map((id) => cards.find((c) => c.id === id)).filter(Boolean) as Card[]);
    const cardsOut = (items.filter((x) => !isNumberPart(x) && !isPronounGroup(x)) as Card[]).concat(endingsOut);
    const partsOut = items.filter(isNumberPart).map((x: any) => x.part);
    const pronOut = items.some((x) => isPronounGroup(x) && !isEndingGroup(x) && !x.step);
    const builtins = partsOut.length > 0 || pronOut;
    const pronOn = was.pronouns.length > 0;
    const said = items.length === 1
      ? `${isNumberPart(items[0]) ? items[0].label : isPronounGroup(items[0]) ? items[0].name : "Card"} removed from ${d.title}`
      : `${plural(items.length, "card")} removed from ${d.title}`;
    /* Each save's answer is put on screen as it comes, so nothing is
       fetched again afterwards — that fetch was most of the wait. */
    const ids = items.map((it) => it.id);
    if (ids.some((id) => leaving.has(id))) return;
    const mark = (on: boolean) =>
      setLeaving((now) => {
        const next = new Set(now);
        for (const id of ids) on ? next.add(id) : next.delete(id);
        return next;
      });
    mark(true);
    run(async () => {
      for (const c of cardsOut) absorbSaved(await saveNamed(c, (c.decks || []).filter((x) => x !== d.id)));
      if (builtins) await saveBuiltins(d, was.parts.filter((x) => !partsOut.includes(x)), pronOn && !pronOut);
      setSelCards(new Set());
      return true;
    }).finally(() => mark(false)).then((ok) => ok &&
      snack(said, "good", () =>
        run(async () => {
          for (const c of cardsOut) absorbSaved(await saveNamed(c, c.decks || []));
          if (builtins) await saveBuiltins(d, was.parts, pronOn);
        }, "Put back")
      )
    );
  };

  /* ---- Add cards (0.786): several new cards on one screen, then into
         a deck — made for them, for a course that needs one, or one that
         exists. Over everything, whichever screen opened it. ---- */
  if (addingCards) {
    const target = addingCards;
    const deck = target.deckId ? allModules.find((d) => d.id === target.deckId) : undefined;
    const course = target.courseId ? courses.find((c) => c.id === target.courseId) : undefined;
    const lang = (deck && langOfModule(deck)) || (course && course.language && LANGUAGES[course.language as LangId]) || undefined;
    if ((target.deckId && !deck) || (!target.deckId && !course) || !lang) {
      setAddingCards(null);
      return null;
    }
    const newDeck = deck ? undefined : { title: nextDeckTitle(allModules.filter((d) => !d.personal).map((d) => d.title)) };
    /* Every course the cards reach is set to No translation (0.848). */
    const reaching = course ? [course] : courses.filter((c) => deck && (c.decks || []).includes(deck.id));
    const noEnglish = reaching.length > 0 && reaching.every((c) => {
      const p = readPractice(c.practice);
      return !!p && p.mode === "none";
    });
    const keyFor = keptKey(API.currentOrg(), deck ? `deck:${deck.id}` : `course:${(course as Course).id}`, API.trialSuffix(API.tryingSpace()));
    /*
     * The module the cards go into: the one Add cards was opened from, or
     * for a course, one made now — so a list left unsent leaves no empty
     * module behind — and made once, however many tries the saving takes.
     * Shared by a list and a text (0.840).
     */
    const deckFor = async (title: string): Promise<Module> => {
      let into = deck;
      {
        if (!into && course) {
          const was = addedDeck.current && addedDeck.current.courseId === course.id
            ? allModules.find((d) => d.id === (addedDeck.current as { deckId: string }).deckId)
            : undefined;
          if (was) into = was;
          else {
            const r = await API.createModule(title || nextDeckTitle([]), "", course.language as LangId);
            if (!(r && r.deck && r.deck.id)) throw new Error("The deck could not be made.");
            const a: any = await API.attachModule(r.deck.id, course.id);
            const made = (a && a.deck) || r.deck;
            setModules((prev) => (prev.some((d) => d.id === made.id)
              ? prev.map((d) => (d.id === made.id ? { ...d, ...made, courses: made.courses || d.courses } : d))
              : prev.concat([{ ...made, cardCount: (made.cardIds || []).length }])));
            if (a && a.course && a.course.id === course.id) {
              setCourses((prev) => prev.map((x) => (x.id === course.id
                ? { ...x, decks: a.course.decks || x.decks || [], path: a.course.path, pathLive: a.course.pathLive, opened: a.course.opened }
                : x)));
            }
            addedDeck.current = { courseId: course.id, deckId: made.id };
            into = { ...made, courses: made.courses || [{ courseId: course.id }] } as Module;
          }
        }
        if (!into) throw new Error("There is no deck to put them in.");
        return into;
      }
    };
    /* Where a module is open to students, which the closing note says. */
    const reachOf = (inDeck: Module) => {
      const where = course || courses.find((c) => (inDeck.courses || []).some((l) => l.courseId === c.id));
      return { where, waitsForUnit: !!where && isPathUnit(inDeck) && !isLiveIn(where, inDeck.id) };
    };
    const finished = (inDeck: Module, said: string) => {
      const { where } = reachOf(inDeck);
      addedDeck.current = null;
      setAddingCards(null);
      if (isPathUnit(inDeck) && where) setUnitCourse(where.id);
      setOpenModule(inDeck.id);
      snack(said, "good");
    };
    const saveAll = async (rows: Row[], plan: SavePlan): Promise<AddCardsResult> => {
      const saved: string[] = [];
      try {
        const inDeck: Module = await deckFor(plan.title);
        const deckId = inDeck.id;
        let live = 0;
        let drafts = 0;
        let later = 0;
        for (let i = 0; i < rows.length; i++) {
          plan.progress(i, rows.length);
          const row = rows[i];
          const out = !plan.drafts && rowReady(row, lang);
          /* Always with a status: a new card sent with none is stored as
             published, ready or not. */
          const r: any = await sendOrKeep(rowToCard(row, lang) as Partial<Card>, [deckId], out ? { status: "draft", publish: true } : { status: "draft" });
          absorbSaved(r);
          saved.push(row.id);
          if (r && r.kept) later += 1;
          else if (out) live += 1;
          else drafts += 1;
          if (r && Array.isArray(r.locked) && r.locked.some((d: any) => d && (d.id === deckId || d.title === inDeck.title))) {
            return { saved, error: lockedNote(new Set([inDeck.title])) };
          }
        }
        plan.progress(rows.length, rows.length);
        /* Done: the deck, and what reached students. */
        const { where, waitsForUnit } = reachOf(inDeck);
        const said = plan.drafts
          ? `${plural(drafts + later, "card")} saved as drafts.`
          : live
            ? `${plural(live, "card")} ${waitsForUnit
              ? `published. Students get them once ${inDeck.title} is open.`
              : `${live === 1 ? "is" : "are"} live in ${where ? where.title : inDeck.title}.`}${drafts ? ` ${plural(drafts, "draft")}.` : ""}`
            : `${plural(drafts, "card")} saved as drafts.`;
        finished(inDeck, later ? `${said} ${later === 1 ? "1 card goes" : `${later} cards go`} when you're back online.` : said);
        return { saved };
      } catch (e) {
        const offline = String((e as Error)?.message) === "offline" || noConnection(e);
        return { saved, error: offline ? "offline" : API.explain(e) };
      }
    };
    /*
     * A text, saved (0.840): part by part, its new words, then its lines'
     * sentence cards, then the text, whose lines are picked from those
     * cards. Each id is written into the draft as it comes back, so a retry
     * saves nothing twice. A card only queued for later has no id yet, and
     * a text cannot pick a line from a card that does not exist, so the
     * first one queued stops it: the rest goes when Publish is pressed
     * again online.
     */
    const saveText = async (start: TextDraft, plan: SavePlan): Promise<TextSaveResult> => {
      const draft: TextDraft = {
        ...start,
        lines: start.lines.map((l) => ({ ...l })),
        words: start.words.map((w) => ({ ...w })),
        texts: (start.texts || []).slice(),
      };
      const texts = draft.texts as string[];
      const parts = partsOf(draft.lines);
      const total = draft.words.filter((w) => !w.off).length + draft.lines.length + parts.length;
      /* What an earlier try saved counts as done. */
      let done = draft.words.filter((w) => !w.off && w.saved).length + draft.lines.filter((l) => l.saved).length +
        parts.filter((_, k) => !!texts[k]).length;
      /* In a course without translation a card is published without a
         meaning (0.848, the owner's 20a); anywhere else it waits as a draft. */
      const said = (s: string) => noEnglish || !!String(s || "").trim();
      const extra = (out: boolean) => (!plan.drafts && out ? { status: "draft" as const, publish: true } : { status: "draft" as const });
      try {
        const inDeck: Module = await deckFor(plan.title || draft.name);
        const deckId = inDeck.id;
        /* Sends one card; answers its id, or why it stopped. */
        const send = async (card: Record<string, any>, out: boolean): Promise<{ id?: string; stop?: string }> => {
          plan.progress(done, total);
          const r: any = await sendOrKeep(card as Partial<Card>, [deckId], extra(out));
          absorbSaved(r);
          done += 1;
          if (r && Array.isArray(r.locked) && r.locked.some((d: any) => d && (d.id === deckId || d.title === inDeck.title))) {
            return { stop: lockedNote(new Set([inDeck.title])) };
          }
          if (!r || r.kept || !r.card || !r.card.id) return { stop: "offline" };
          return { id: String(r.card.id) };
        };
        const firstIn = new Map<string, number>();
        parts.forEach((part, k) => {
          for (const l of part) for (const w of draft.words) {
            if (!firstIn.has(w.id) && l.ar.includes(w.seen)) firstIn.set(w.id, k);
          }
        });
        for (let k = 0; k < parts.length; k++) {
          const ids = new Set(parts[k].map((l) => l.id));
          for (const w of draft.words) {
            if (w.off || w.saved || (firstIn.has(w.id) ? firstIn.get(w.id) !== k : k !== 0)) continue;
            const r = await send(wordCard(w, lang), said(w.en));
            if (r.stop) return { draft, error: r.stop };
            w.saved = r.id;
          }
          for (const l of draft.lines) {
            if (!ids.has(l.id) || l.saved) continue;
            const r = await send(lineCard(l, lang), said(l.en));
            if (r.stop) return { draft, error: r.stop };
            l.saved = r.id;
          }
          if (!texts[k]) {
            const partLines = draft.lines.filter((l) => ids.has(l.id));
            const card = textCard(partTitle(draft.name, k + 1, parts.length), partLines, partLines.map((l) => l.saved), lang, draft.song);
            const r = await send(card, partLines.every((l) => said(l.en)));
            if (r.stop) return { draft, error: r.stop };
            texts[k] = r.id as string;
          }
        }
        plan.progress(total, total);
        const words = draft.words.filter((w) => !w.off).length;
        const what = `${parts.length === 1 ? "1 text" : `${parts.length} texts`}, ${plural(draft.lines.length, "line")}, ${plural(words, "word")}`;
        const { waitsForUnit } = reachOf(inDeck);
        finished(inDeck, plan.drafts
          ? `${draft.name} is saved as drafts: ${what}.`
          : `${draft.name} is published: ${what}.${waitsForUnit ? ` Students get it once ${inDeck.title} is open.` : ""}`);
        return { draft };
      } catch (e) {
        const offline = String((e as Error)?.message) === "offline" || noConnection(e);
        return { draft, error: offline ? "offline" : API.explain(e) };
      }
    };
    return (
      <AddCardsScreen
        key={keyFor}
        lang={lang}
        handle={account.handle}
        keyFor={keyFor}
        newDeck={newDeck}
        cards={lendable}
        modules={modulesIn(new Set([lang.id]), [])}
        onBack={() => setAddingCards(null)}
        onSave={saveAll}
        /* A text is an advanced card, which a language with basic cards
           only has none of (0.937). */
        onSaveText={lang.basicOnly ? undefined : saveText}
        meaningsOptional={noEnglish}
      />
    );
  }

  /* ---- an open deck takes over the screen, showing its cards the same
         way the Cards tab does ---- */
  if (openModule) {
    const d = modules.find((x) => x.id === openModule);
    if (!d) {
      setOpenModule(null);
      setModuleDraft(null);
      return null;
    }
    /* Its own kind, on its own screen: "this unit", "Delete personal set". */
    const kindW = moduleKind(d);
    const KindW = moduleKindCap(d);
    if (adding) return addingScreen(d);
    /* The deck's cards, through the same sort and the same filter the Cards
       tab uses — this screen showed them in whatever order they arrived and
       offered no way to narrow them at all. See deckView. */
    const held = moduleView ? moduleView.held : [];
    const langId = (langOfModule(d) || {}).id || d.lang;
    /* The deck's number ranges, word sets, a range to an entry, ahead of its cards
       — the pronouns are already one entry among them. */
    /* Whose numbers this module's students get, which is whose words its
       number entries show and what a tap on one opens: in the space, the
       set its course uses where that is another teacher's (0.696);
       otherwise the teacher's own. */
    const whose = (() => {
      const owner = !d.personal && spaceSets ? spaceSets.school.numbers[langId] || "" : "";
      if (spaceSets && owner && owner !== account.handle) {
        const n = spaceSets.numbers.find((x) => x.lang === langId && x.owner === owner);
        const sys = n ? readNumberSystem(n.numbers) : null;
        const clock = n && n.times ? readTimeSystem(n.times) : null;
        return { owner, sys, clock: clock && sys && clock.numberSystemId === sys.id ? clock : null };
      }
      const sys = systems ? systems.numbers.find((n) => n.languageId === langId) || null : null;
      const clock = sys && systems ? systems.times.find((t) => t.languageId === langId && t.numberSystemId === sys.id) || null : null;
      return { owner: "", sys, clock };
    })();
    /* A part's first few words, where a card shows its word (0.758, the
       owner's 3a): "không, một, hai, ba…". None where any of them cannot
       be said yet — a tile showing half a set would read as written. */
    const firstWords = (r: { kind: string; from: number; to: number; marks?: number[]; style?: "colloquial" | "exact"; period?: boolean }): string | null => {
      try {
        const out: string[] = [];
        if (r.kind === "numbers") {
          const c = composerFor(langId);
          if (!c || !whose.sys) return null;
          for (let n = r.from; n <= Math.min(r.to, r.from + 3); n++) {
            const said = c.render(n, whose.sys);
            if (said.warnings.length || !said.text) return null;
            out.push(said.text);
          }
        } else {
          const tc = timeComposerFor(langId);
          if (!tc || !whose.clock) return null;
          const from = Math.max(1, r.from);
          for (let h = from; h <= Math.min(r.to, from + 2); h++) {
            const said = tc.renderTime(h, (r.marks || [0])[0] || 0, whose.clock, whose.sys, { style: r.style || "colloquial", period: r.period });
            if (said.warnings.length || !said.text) return null;
            out.push(said.text);
          }
        }
        return out.length ? `${out.join(", ")}…` : null;
      } catch {
        return null;
      }
    };
    /* What reaches no student yet, as the server reads it — see
       partsWaiting there — in the parts there are now. */
    const waitingNow = new Set(partsNow((d.partsWaiting || []).filter((p: string) => (d.parts || []).includes(p))));
    /* A tap opens the set's words (0.758, the owner's 5a): the course's
       set where it is another teacher's, which any teacher here can edit,
       or the teacher's own; and where there is neither yet, the space's
       word sets to choose one from, as the notice that stood above the
       list did. */
    const openNumbers = () => {
      if (whose.owner) {
        setSetOwner(whose.owner);
        setNumbering(langId as LangId);
      } else if (!d.personal && !whose.sys) {
        setOpenModule(null);
        setTab("wordsets");
      } else {
        setSetOwner(null);
        setNumbering(langId as LangId);
      }
    };
    const numberEntries: NumberPart[] = numberPartsOf(langId)
      .filter((r) => partsNow(d.parts || []).includes(r.id))
      .map((r) => ({
        id: `numbers:${r.id}`,
        part: r.id,
        label: partName(r),
        builtin: "numbers",
        name: shortPartName(r),
        words: firstWords(r),
        waiting: waitingNow.has(r.id),
        open: openNumbers,
      }));
    /* A deck's number parts are never drafts nor ready for review, so a
       list narrowed to those leaves them out (0.819). */
    const cardsOnly = cardFilter.status === "draft" || cardFilter.status === "review";
    const listed: any[] = (cardsOnly ? [] : (numberEntries as any[])).concat(moduleView ? moduleView.listed : []);
    const listedWhole = numberEntries.length + (moduleView ? moduleView.whole : 0);
    const moduleEmpty = !held.length && !numberEntries.length;
    /* A song folded with its own cards (0.850): what the row says, and
       that a tap lists them. Not once it is open: then it is a card. */
    const songRow = (c: Card): { says: string; open: () => void } | null => {
      if (!moduleView || moduleView.opened || !moduleView.songs.has(c.id)) return null;
      const own = moduleView.songs.get(c.id) || [];
      if (!own.length) return null;
      const lineIds = new Set(linesOf(c).map((l: any) => String(l.from || "")));
      const lines = own.filter((id) => lineIds.has(id)).length;
      const words = own.length - lines;
      return {
        says: [lines ? plural(lines, "line") : "", words ? plural(words, "word") : ""].filter(Boolean).join(" · "),
        open: () => setSongOpen(c.id),
      };
    };
    const songOwn = (it: any): Card[] => {
      const own = moduleView && !moduleView.opened ? moduleView.songs.get(it.id) || [] : [];
      return own.length ? held.filter((c) => own.includes(c.id)) : [];
    };
    const matchEntry = (it: any, q: string) =>
      isNumberPart(it)
        ? [it.label, it.name || "", it.words || ""].some((x) => x.toLowerCase().includes(q))
        : cardMatches(it, q) || songOwn(it).some((c) => cardMatches(c, q));
    /* The module's language as its cards are drawn in it, for the
       direction and the lettering of a set's words. */
    const entryLang: Lang | undefined = langOfModule(d) || languages[langId as LangId];
    /* A number part among the cards, drawn as a card is (0.758, the
       owner's 1a): its name, its first words, "Word set" quietly at the
       foot — or that its words are still to write — and three dots. */
    const numberTile = (n: NumberPart, corner: Node) => (
      <div
        className="at-minicard teach cornered"
        data-card={n.id}
        role="button"
        tabIndex={0}
        onClick={n.open}
        onKeyDown={(e: React.KeyboardEvent) => {
          if ((e.key !== "Enter" && e.key !== " ") || e.target !== e.currentTarget) return;
          e.preventDefault();
          if (n.open) n.open();
        }}
      >
        <div className="at-minien">{n.name || n.label}</div>
        {n.words ? (
          <div className="ar" lang={langId} dir={(entryLang && entryLang.direction) || "ltr"}
            style={{
              ...(entryLang && entryLang.fontStack ? { fontFamily: entryLang.fontStack } : null),
              ...(entryLang ? scriptVars(entryLang) : null),
              "--sdir": (entryLang && entryLang.direction) || "ltr",
            } as React.CSSProperties}>{n.words}</div>
        ) : (
          <div className="at-nowords">No words yet</div>
        )}
        <div className="at-minimeta">
          {n.waiting ? <span className="at-statusbadge quiet">Needs its words</span> : "Word set"}
        </div>
        <div className="at-minicorner">{corner}</div>
      </div>
    );
    const removeBtn = (it: any) => leaving.has(it.id) ? (
      <span className="at-spinslot" role="status" aria-label={`Removing from this ${kindW}…`}>
        <span className="at-spin" aria-hidden="true" />
      </span>
    ) : (
      <IconButton
        icon="remove"
        label={`Remove from this ${kindW}`}
        onClick={(e: React.MouseEvent) => {
          e.stopPropagation();
          removeFromModule(d, [it]);
        }}
      />
    );
    /* Remove, behind a card's three dots on the deck's screen, where the Cards
       tab has Delete (0.714). While it is under way the spinner stands in
       for the dots. */
    const removeItem = (it: any): MoreItem => ({
      label: `Remove from this ${kindW}`, icon: "remove", onClick: () => removeFromModule(d, [it]),
    });
    const manageMenu = (it: any) => leaving.has(it.id) ? removeBtn(it) : cardMenu(it, [removeItem(it)], false);
    /* A word set's three dots on the module's screen (0.758, the owner's
       6a): open its words, and Remove, where a wide minus bar was. */
    const setMenu = (it: any) => leaving.has(it.id)
      ? removeBtn(it)
      : isNumberPart(it)
      ? (
        <MoreMenu
          label="More for this word set"
          title={it.name || it.label}
          items={[it.open && { label: it.waiting ? "Write its words" : "Open its words", icon: "edit", onClick: it.open }, removeItem(it)]}
        />
      )
      : pronounMenu(it, [removeItem(it)]);
    /* A card in the deck, on the deck's screen, with Remove where the Cards
       tab has Delete. */
    const moduleTile = (it: any) =>
      isNumberPart(it)
        ? numberTile(it, setMenu(it))
        : isPronounGroup(it)
        ? pronounTile(it, [removeItem(it)], leaving.has(it.id) ? removeBtn(it) : undefined)
        : (
          (() => {
            const sung = songRow(it);
            /* A song folded with its cards says how many after its status (0.850). */
            const count = sung ? <span className="at-songcount" data-el="module-song-count">{sung.says}</span> : null;
            return (
              <CardTile
                card={it}
                lang={langOfCard(it)}
                className="teach"
                standIn={standIn(it)}
                meta={<>{recordedNote(it)}{statusNote(it)}{count}</>}
                onClick={sung ? sung.open : () => openCard(it)}
                corner={manageMenu(it)}
              />
            );
          })()
        );
    const filterNote = (
      <>
        No cards in this {kindW} match the filter.{" "}
        <Button variant="ghost" size="sm" icon="close" onClick={() => setCardFilter(NO_CARD_FILTER)}>
          Clear all filters
        </Button>
      </>
    );
    const cardsConfirm = confirm && confirm.kind === "cards" && (
      <ConfirmModal
        title={`Delete ${plural((confirm.ids || []).length, "card")}?`}
        confirmLabel="Delete them"
        busy={busy}
        body={
          <p>
            Removed from every module, and from the apps of everyone studying them. This can't
            be undone.
          </p>
        }
        onCancel={() => setConfirm(null)}
        onConfirm={() =>
          run(async () => {
            const r = await API.deleteCards(confirm.ids || []);
            absorbDeleted(r.deleted || confirm.ids);
            setConfirm(null);
            setSelCards(new Set());
            if (r.refused && r.refused.length) {
              setError(`${plural(r.refused.length, "card")} belong to someone else and stayed.`);
            }
          })
        }
      />
    );
    const realIds = (ids: Iterable<string>) => pickedIds(Array.from(ids).filter((x) => !x.startsWith("numbers:")));

    /* A new card made from the deck's screen goes straight into it. */
    const newCard = () => setMaking({ decks: [d.id], lang: (langOfModule(d) || {}).id });
    /* Add several cards (0.786): not in a personal set, nor My space, nor
       a deck whose cards are fixed. */
    const manyHere = !d.personal && !d.set && !(d.locked && MODULE_LOCKS);
    /* A path unit's page (0.740, the owner's choice): it says where the
       unit stands in each course whose path holds it, and each of those
       rows opens the course, where the unit is published, put in order
       and opened early. The checklist, and the per-course blocks that
       carried it, are gone (see DECISIONS.md, "The audit round"). */
    const unitCourses = isPathUnit(d) ? courses.filter((x) => (x.path || []).includes(d.id)) : [];
    const openCourse = (id: string) => {
      setOpenModule(null); setModuleDraft(null); setSelCards(new Set()); setCardAction(null); setTagAction(null); setAdding(null); setAddingHow(false); setAddingSets(false); setAddingCards(null);
      setCourseView(id);
    };
    /* Read and edited on one screen, as a card is: what is shown is the
       saved deck until Edit is pressed, and the draft after. */
    const editing = !!moduleDraft;
    const shown = moduleDraft || draftOf(d);
    const changed = !!moduleDraft && !sameDraft(moduleDraft, draftOf(d));
    const edit = (patch: Partial<ModuleDraft>) => moduleDraft && setModuleDraft({ ...moduleDraft, ...patch });
    const askDelete = () => {
      if (d.locked && MODULE_LOCKS) {
        snack(lockedDeleteNote([d.title]), "warn");
        return;
      }
      setConfirm({
        kind: "deck",
        title: `Delete ${d.title}?`,
        confirmLabel: `Delete the ${kindW}`,
        confirmWord: d.title,
        body: (
          <p>
            Its {plural(d.cardCount || held.length, "card")} go with it, out of every course and out of
            the apps of everyone studying it. There is no undoing this.
          </p>
        ),
        action: () => API.deleteModule(d.id),
      });
    };
    /* The screen's tabs (0.753): Courses only for a module that can be in
       one, Quality only once there is something to score. */
    /* And from its first word since 0.857 (the owner's 7a on Improve), so
       that Improve, behind a hold on this tab, is there when a module needs
       it most. The number itself still waits for a sentence or a recording. */
    /* Never where cards are basic only (0.937): most of what it suggests
       is written on an advanced card. */
    const hasQuality = !!openQuality && openQuality.score !== null && !(langOfModule(d) || ({} as Lang)).basicOnly;
    const noCourse = !d.personal && (isPathUnit(d) ? !unitCourses.length : !shown.courses.length);
    const moduleTabs: [string, string, string][] = [
      ["cards", "Cards", "cards"],
      ...(d.personal ? [] : [["courses", "Courses", "school"] as [string, string, string]]),
      ...(hasQuality ? [["quality", "Quality", "verify"] as [string, string, string]] : []),
    ];
    const recordable = held.map(countOf).reduce((a, b) => ({ done: a.done + b.done, of: a.of + b.of }), { done: 0, of: 0 });
    const tabNow = moduleTabs.some((t) => t[0] === moduleTab) ? moduleTab : "cards";
    return (
      <Screen
        /* Its name is the bar's title (0.756, the owner's 4c), on up to
           two lines and cut short past them; what it is, a deck or a unit,
           opens the line of facts under the bar. */
        title={d.title}
        scrollKey={d.id}
        /* Laid out like a card's screen — see .at-screen.cardform: one
           sheet ruled into sections, each headed at the editor's size with
           what it is for straight under the heading. `named`: the title is
           a name, and wraps — see .at-screen.named. */
        className="cardform named"
        /* Back asks first only while a rename is half typed (0.732). */
        onBack={() => {
          if (editing && changed) { setDiscardingModule(true); return; }
          setOpenModule(null); setModuleDraft(null); setSelCards(new Set()); setCardAction(null); setTagAction(null); setAdding(null); setAddingHow(false); setAddingSets(false); setAddingCards(null); setSharingModule(null); setRecordingModule(null);
        }}
        backIcon="back"
        backLabel="Back"
        /* No Edit and no Save (0.732, the owner's 1a): the name is renamed
           by its pencil, and Export and Delete wait behind three dots. */
        action={
          /* The dots alone, no outline (0.736, the owner's wish), as on
             a module's tile. */
          <MoreMenu
            bare
            label={`More for this ${kindW}`}
            title={d.title}
            items={[
              /* Rename first (0.756, the owner's 2a): the name is the bar's
                 title, with no pencil beside it. */
              { label: `Rename this ${kindW}`, icon: "edit", onClick: () => setModuleDraft(draftOf(d)) },
              /* Share with a student (0.848): a link that signs one student in and opens this module. */
              d.personal ? null : { label: "Share with a student", icon: "upload", onClick: () => setSharingModule(d.id) },
              /* What is recorded and what is missing, and recording it (0.913). */
              recordable.of ? { label: "Recordings", icon: "mic", note: `${recordable.done} of ${recordable.of} recorded`, onClick: () => setRecordingModule(d.id) } : null,
              /* The course picker, once the unit is in a course: the
                 page's Courses rows open courses rather than add them. */
              isPathUnit(d) && unitCourses.length ? { label: "Add to another course", icon: "school", onClick: () => setPickingCourse(true) } : null,
              { label: "Export", icon: "download", onClick: () => exportModules([d.id]) },
              /* While the module is empty, restoring from a backup file is
                 here (0.753): the empty Cards tab holds only its two ways
                 to fill it. */
              moduleEmpty ? { label: "Restore from a backup file", icon: "upload", onClick: () => setImporting(true) } : null,
              { label: `Delete this ${kindW}`, icon: "delete", danger: true, onClick: askDelete },
            ]}
          />
        }
      >
            <Notice kind="error">{error}</Notice>

            {/* Under the name in the bar: what it is and its language, and,
                only when some of it sends students nothing, why (0.563).
                Then who made it and who last changed it, quieter, on every
                tab (0.756, the owner's 1c, 3a, 5a, 7b). How many cards it
                holds is said once, over the list. */}
            <div className="at-formblock at-namedhead" data-el="module-head">
              {/* In one dotted panel with Practise at its right since 0.795
                  (the owner's 7a), as a course's screen has. */}
              {editing ? null : (
                <div className="at-facts" data-el="facts">
                  <div className="at-formrole">
                    <span className="at-formline at-factlead">{`${isPathUnit(d) ? "Unit" : KindW} · ${(langOfModule(d) || {}).name}`}</span>
                    {/* Each reason a card doesn't reach students, on its
                        own line and said of the cards (0.819, the owner's
                        ask): a tap shows the cards it counts — the drafts,
                        or the cards waiting for review, in the list below;
                        the number words, where they are written. */}
                    {(notReaching(d, held) || { lines: [] }).lines.map((l) => (
                      <button
                        type="button"
                        key={l.kind}
                        className="at-formline at-linkbtn at-notreach at-notreachbtn"
                        data-el={`notreach-${l.kind}`}
                        onClick={() => {
                          if (l.kind === "numbers") {
                            openNumbers();
                            return;
                          }
                          setCardFilter({ ...NO_CARD_FILTER, status: l.kind });
                          setModuleTab("cards");
                        }}
                      >
                        {l.text}
                      </button>
                    ))}
                    {madeLine(d, account.handle, shortDate) ? (
                      <span className="at-formline at-madeline">{madeLine(d, account.handle, shortDate)}</span>
                    ) : null}
                  </div>
                  {/* Try it as a student (0.787): a few questions over what
                      this module's students get, as they get it. */}
                  {onTryStudent && !d.personal && (() => {
                    const via = courses.filter((c) => (d.courses || []).some((l) => l.courseId === c.id) || (c.path || []).includes(d.id));
                    const n = studentCards([d], via).length;
                    const shownCourse = (unitCourse && via.find((c) => c.id === unitCourse)) || via[0];
                    return (
                      <div className="at-trystudent" data-el="try-student">
                        <Button size="sm" icon="play" className="at-trybtn" disabled={!n || !!busy}
                          onClick={() => tryStudent([d], via, { tab, deckId: d.id, unitCourse, courseId: courseView }, shownCourse)}>
                          Try as a student
                        </Button>
                        {!n && <Help>Publish a card first.</Help>}
                      </div>
                    );
                  })()}
                </div>
              )}
              {editing ? (
                <>
                  <Field label={`${KindW} name`}>
                    <input
                      className="at-input"
                      placeholder="e.g. Week 3 · Verbs"
                      value={shown.title}
                      autoFocus
                      onChange={(e) => edit({ title: e.target.value })}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && shown.title.trim() && changed && !busy && moduleDraft) {
                          e.preventDefault();
                          saveModule(d, moduleDraft);
                        } else if (e.key === "Escape") {
                          e.preventDefault();
                          setModuleDraft(null);
                        }
                      }}
                    />
                  </Field>
                  <div className="at-row at-mt3 at-mb3">
                    <Button variant="primary" size="sm" disabled={!shown.title.trim() || !changed || !!busy}
                      onClick={() => moduleDraft && saveModule(d, moduleDraft)}>Save</Button>
                    <Button size="sm" variant="ghost" onClick={() => setModuleDraft(null)}>Cancel</Button>
                  </div>
                </>
              ) : null}
            </div>

            {/* Cards, Courses and Quality (0.753, the owner's 14a–17a), in
                the course screen's tabs, under the name, which shows on
                every tab. A My space module is in no course, and a module
                with nothing to score has no Quality, so those tabs are left
                out, and with one tab there is no strip. */}
            {moduleTabs.length > 1 ? (
              <Tabs label="Cards, courses or quality" tabs={moduleTabs} value={tabNow} onChange={setModuleTab}
                dots={noCourse ? ["courses"] : []}
                {...(improveOn ? { holds: "quality", onHold: () => setImproving(d.id) } : {})} />
            ) : null}
            <TabPanels value={tabNow} render={(tabNow) => (<>
            {tabNow === "cards" && (
            <>
            {/* A personal set's wording, lists and ticks (0.632). Only on a
                deck made as one (0.633). */}
            {d.set && !d.personal && (
              <SetSection
                module={d}
                modules={modules}
                cards={allCards}
                busy={!!busy}
                onSave={(next) =>
                  run(async () => {
                    const r: any = await API.saveSet(d.id, next);
                    const set = r && r.deck ? r.deck.set : undefined;
                    setModules((prev) => prev.map((x) => {
                      if (x.id !== d.id) return x;
                      const { set: _was, ...rest } = x;
                      return set ? { ...rest, set } : rest;
                    }));
                  }, `${d.title} saved`)
                }
              />
            )}

            {/* The cards, word sets among them: read, added, selected and
                removed here, since Manage cards folded into this screen
                (0.732, the owner's 1a). No heading since 0.753: the tab
                says Cards. */}
            <div className="at-section" data-el="module-cards">
            {moduleView && moduleView.opened && (() => {
              const song = held.find((c) => c.id === moduleView.opened);
              return (
                /* A song opened in the list (0.850): its own cards, and the
                   way back to all of them. */
                <div className="at-songopen" data-el="module-song-open">
                  <span className="at-songopenname">{song ? <>{String(song.name || (song.forms && song.forms[0] && song.forms[0].en) || "").trim() || cardWords(song, langOfCard(song)).short}: its lines and words</> : "A song's lines and words"}</span>
                  <Button variant="ghost" size="sm" icon="close" onClick={() => setSongOpen(null)}>All cards</Button>
                </div>
              );
            })()}
            {/* No notices above the list since 0.758 (the owner's 4a): a
                number part still to write, and pronouns still to write,
                say so on their own tile and row, which a tap opens. */}
            {/* The one exception (0.851, decision 25): a module holding the
                endings with fewer than two words to practise them on. The
                set still goes to students, and "learnt" counts the words
                there are; the teacher is told, with the way to write more. */}
            {(() => {
              const endingsHere = cards.filter((c) => isEndingCard(c) && c.lang === langId && (c.decks || []).includes(d.id));
              const eLang = languages[langId as LangId];
              if (!endingsHere.length || !eLang) return null;
              const whose = String(endingsHere[0].owner || account.handle);
              const ready = endingWordsOf(langId as LangId).filter((c) => endingsWritten(c, attachedOf(eLang))).length;
              if (ready >= 2) return null;
              return (
                <p className="at-hint at-mb3" data-el="module-endings-warning">
                  {ready === 1 ? "Only 1 word has its attached pronouns written. " : "No word has its attached pronouns written yet. "}
                  <button type="button" className="at-linkbtn" onClick={() => { setSetOwner(whose === account.handle ? null : whose); setEnding(langId as LangId); }}>
                    Write more
                  </button>
                </p>
              );
            })()}
            {/* And a module holding the Pronouns set with no sentence that
                has a pronoun blank (0.855, the owner's 5a): a sentence with
                one is how pronouns are met in context, so the teacher is
                told, with the way to write one here. A sentence in another
                module the learner also has is not counted. */}
            {(() => {
              const here = held.filter((c) => c.lang === langId);
              const pronounsHere = here.some((c) => c.category === "pronoun" && !!(c as { person?: unknown }).person);
              if (!pronounsHere || here.some((c) => hasPronounBlank(c))) return null;
              return (
                <p className="at-hint at-mb3" data-el="module-pronouns-warning">
                  {hasPeople(languages[langId])
                    ? "No sentence in this module leaves \u201cI\u201d or \u201cyou\u201d open yet. "
                    : "No sentence in this module has a pronoun blank yet. "}
                  <button type="button" className="at-linkbtn" disabled={!!busy} onClick={newCard}>
                    Write one
                  </button>
                </p>
              );
            })()}
        <ItemList
          noun="card"
          items={listed}
          total={listedWhole}
          /* In the list's three dots once it holds cards; while it is empty,
             in the screen's own three dots at the top (0.753). The empty
             box holds the two ways to fill it and nothing else. */
          more={moduleEmpty ? undefined : [{ label: "Restore from a backup file", icon: "upload", onClick: () => setImporting(true) }]}
          sort={cardSort}
          filter={cardFilterProp}
          size="small"
          busy={busy}
          empty={filterNote}
          emptyPanel={moduleEmpty ? (
            /* One line and the two ways to fill it, as the same dotted rows
               as Add a unit and Add a deck on the course's screen (0.750,
               the owner's 4a): no box, no colour. Restoring from a backup
               file is in the screen's own three dots. */
            <div data-el="module-empty">
              <p className="at-hint">No cards yet. Students need some to practise.</p>
              <button type="button" className="at-deckadd at-addwide" disabled={!!busy} onClick={newCard}>
                <Icon name="add" size={17} />
                New card
              </button>
              <button type="button" className="at-deckadd at-addwide" disabled={!!busy} onClick={() => openAdding(d)}>
                <Icon name="add" size={17} />
                Add existing cards
              </button>
              {hasWordSets(d) && (
                <button type="button" className="at-deckadd at-addwide" disabled={!!busy} onClick={() => setAddingSets(true)}>
                  <Icon name="add" size={17} />
                  Add word sets
                </button>
              )}
              {manyHere && (
                <button type="button" className="at-deckadd at-addwide" disabled={!!busy} onClick={() => setAddingCards({ deckId: d.id })}>
                  <Icon name="add" size={17} />
                  Add several cards
                </button>
              )}
            </div>
          ) : undefined}
          match={matchEntry}
          /* One green + for both ways of filling a module (0.736, the
             owner's choice): it asks which, in place of a second button
             under the list. */
          onNew={() => setAddingHow(true)}
          selected={selCards}
          onSelectedChange={setSelCards}
          bulkActions={[
            { label: `Remove from this ${kindW}`, icon: "folderRemove", onClick: (picked: string[]) => removeFromModule(d, listed.filter((it) => picked.includes(it.id))) },
            { label: "Add to another module", icon: "folderAdd", onClick: () => setCardAction("add") },
            { label: "Add to groups", icon: "tagAdd", onClick: () => setTagAction("add") },
            { label: "Remove from groups", icon: "tagRemove", onClick: () => setTagAction("remove") },
            { label: "Change status", icon: "verify", onClick: () => setStatusAction({ to: null }) },
            { label: "Export", icon: "download", onClick: (picked: string[]) => exportCards(realIds(picked)) },
            {
              label: "Delete",
              icon: "delete",
              danger: true,
              onClick: (ids) => setConfirm({ kind: "cards", ids: realIds(ids), action: () => {} }),
            },
          ]}
          views={cardViews("teacher-deck", manageMenu, setMenu, songRow)}
          renderItem={moduleTile}
        />
            </div>

            </>
            )}
            {tabNow === "courses" && (
            <>
                {/* Which courses carry it (the Courses tab, 0.753): a
                    course added or taken out is saved as it is tapped
                    (0.725). A My space module has no such tab. */}
                {d.personal ? null : isPathUnit(d) ? (
                /* A unit's courses, each with its place there (0.740): a
                   row opens that course, where the unit is arranged. */
                <div className="at-formblock" data-el="module-courses">
                  {unitCourses.length ? (
                    <div className="at-unitcourses">
                      {unitCourses.map((course) => {
                        const path = pathUnits(course, allModules);
                        const at = path.findIndex((u) => u.id === d.id);
                        const live = isLiveIn(course, d.id);
                        const opened = live && (course.opened || []).includes(d.id);
                        return (
                          <button type="button" className="at-unitcourse" key={course.id} data-el="unit-course"
                            aria-label={`Open ${course.title}`} onClick={() => openCourse(course.id)}>
                            <span className="at-unitcoursetext">
                              <b>{course.title}</b>
                              <i data-el="unit-place">{`Unit ${at + 1} of ${path.length} · ${live ? "Open to students" : "Not open yet"}${opened ? " · Opened early" : ""}`}</i>
                            </span>
                            <span className="at-unitcoursego" aria-hidden="true">
                              Open course
                              <Icon name="chevronDown" size={18} />
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <Heed
                      lead="Not in a course yet,"
                      action={
                        <button type="button" className="at-deckadd at-addwide" onClick={() => setPickingCourse(true)}>
                          <Icon name="add" size={17} />
                          Add to a course
                        </button>
                      }
                    >
                      so students can't see it.
                    </Heed>
                  )}
                </div>
                ) : (
                <div className="at-formblock" data-el="module-courses">
                  <Help>{`Students in these courses see this ${kindW}.`}</Help>
                  {!shown.courses.length ? (
                    <Heed
                      lead="Not in a course yet,"
                      action={
                        <ModuleSwitch
                          modules={courses.map((c) => ({ id: c.id, title: c.title }))}
                          chosen={shown.courses}
                          onToggle={(id, on) => saveModuleCourse(d, id, on)}
                          saving={moduleSaving}
                          title="Courses"
                          size={null}
                          words={{
                            first: "Add to a course",
                            another: "Another course",
                            drop: (t) => `Take this ${kindW} out of ${t}`,
                            lede: `Choose the courses whose students see this ${kindW}.`,
                            note: "",
                            none: "You aren't teaching a course yet.",
                          }}
                        />
                      }
                    >
                      so students can't see it.
                    </Heed>
                  ) : (
                    <ModuleSwitch
                      modules={courses.map((c) => ({ id: c.id, title: c.title }))}
                      chosen={shown.courses}
                      onToggle={(id, on) => saveModuleCourse(d, id, on)}
                      saving={moduleSaving}
                      title="Courses"
                      size={null}
                      words={{
                        first: `Add this ${kindW} to a course`,
                        another: "Another course",
                        drop: (t) => `Take this ${kindW} out of ${t}`,
                        lede: `Choose the courses whose students see this ${kindW}.`,
                        note: "",
                        none: "You aren't teaching a course yet.",
                      }}
                    />
                  )}
                </div>
                )}
            </>
            )}
            {/* The whole module's quality, whatever the Cards list is
                showing (0.753: a tab, where it was a row opening a screen
                of its own). A card opened from it comes up over the module,
                and Back returns to this tab. */}
            {tabNow === "quality" && openQuality && (
              <div className="at-formblock" data-el="module-quality">
                {qualityShown(openQuality) ? (<>
                <Help>{QUALITY_LEDE}</Help>
                <ModuleQuality quality={openQuality} cards={cards}
                  lang={langOfModule(d) || LANGUAGES[DEFAULT_LANGUAGE]}
                  busy={busy}
                  /* Any card of the teacher's, so one outside the module can
                     be read before it is added (0.813). */
                  onOpenCard={(id) => openCard(cards.find((c) => String(c.id) === id))}
                  /* Into this module, as the bulk add does; a sentence added
                     under a word is linked to it as well, or it would not
                     count for it. saveNamed names only what changed (the
                     decks, and the links), so a card with changes waiting
                     does not publish them. */
                  onAdd={(id, forWord, into) => {
                    const plan = addPlan(d, id, forWord, into);
                    if (!plan) return;
                    void run(
                      async () => {
                        absorbSaved(await saveNamed(plan.card, plan.decks));
                        if (plan.linkTo) await saveLinks(plan.linkTo, id, [into && into.line]);
                      },
                      () => (plan.sentence ? `Added to ${d.title}, linked to this sentence` : `Added to ${d.title}`),
                    );
                  }}
                  rises={(id, forWord, into) => {
                    const plan = addPlan(d, id, forWord, into);
                    if (!plan) return false;
                    const after = qualityOf(d, false, [{ ...plan.card, decks: plan.decks }, ...(plan.sentence ? [plan.sentence] : [])]).score;
                    return after !== null && !!openQuality && openQuality.score !== null && after > openQuality.score;
                  }}
                  /* Step 1 under an untaught word (0.828): the word is
                     followed from then on, until its two sentences are
                     written; the card made is linked to the sentences
                     it was found in once it is saved. */
                  onMakeCard={(text, into) => {
                    follow(d.id, text, into.map((x) => x.id));
                    setFollowTick((t) => t + 1);
                    setEditing({
                      card: null, decks: [d.id], lang: (langOfModule(d) || LANGUAGES[DEFAULT_LANGUAGE]).id,
                      making: "word", draft: { ar: text }, opened: Date.now(), linkInto: into,
                    });
                  }}
                  /* Or the teacher's own card for it: into the module, and
                     every sentence it was found in linked to it. */
                  onTeach={(id, word, into) => {
                    const card = cards.find((c) => String(c.id) === id);
                    if (!card) return;
                    follow(d.id, word, into.map((x) => x.id));
                    setFollowTick((t) => t + 1);
                    void run(
                      async () => {
                        absorbSaved(await saveNamed(card, [...new Set((card.decks || []).concat([d.id]))]));
                        /* One save a sentence, every line of a conversation
                           that holds the word linked in it. */
                        for (const sid of new Set(into.map((x) => x.id))) {
                          const sentence = cards.find((c) => String(c.id) === sid);
                          if (!sentence) continue;
                          await saveLinks(sentence, id, into.filter((x) => x.id === sid).map((x) => x.line));
                        }
                      },
                      () => (into.length ? `Added to ${d.title}, linked to ${into.length === 1 ? "its sentence" : "its sentences"}` : `Added to ${d.title}`),
                    );
                  }}
                  onWriteSentence={(wordId) => setEditing({
                    card: null, decks: [d.id], lang: (langOfModule(d) || LANGUAGES[DEFAULT_LANGUAGE]).id,
                    making: "sentence", draft: { uses: [wordId] }, opened: Date.now(),
                  })}
                  onConfirm={(x) => {
                    const card = cards.find((c) => String(c.id) === x.cardId);
                    const word = cards.find((c) => String(c.id) === x.wordId);
                    if (!card || !word) return;
                    const lead = leadOf(word);
                    void linkWord(card, { id: String(word.id), ar: lead.ar || "", en: lead.en || "" }, x.line);
                  }} />
                </>) : (
                  <Section title="No score yet">
                    <Help>{`Add a sentence or a recording to see this ${kindW}'s score.`}</Help>
                  </Section>
                )}
              </div>
            )}
            </>)} />

        {improving === d.id && openQuality && langOfModule(d) && (
          <ImproveScreen
            key={d.id}
            {...improveFor(d)}
            quality={openQuality}
            scored={qualityShown(openQuality)}
            noteKey={`${account.handle}:${d.id}`}
            onSave={improveSave(d)}
            onDone={(said) => { setImproving(null); snack(said, "good"); }}
            onClose={() => setImproving(null)}
          />
        )}

        {recordingModule === d.id && langOfModule(d) && (
          <ModuleRecordings
            group={groupOf(d, cards)}
            lang={langOfModule(d) as Lang}
            ask={!d.personal}
            onRecorded={(card) => absorbSaved({ card })}
            onOpenCard={(id) => openCard(cards.find((c) => c.id === id))}
            onClose={() => setRecordingModule(null)}
          />
        )}
        {sharingModule === d.id && <ShareModule module={d} onClose={() => setSharingModule(null)} />}

        {pickingCourse && (
                    <AddSheet
                      title="Courses"
                      lede="Choose the courses whose students see this unit."
                      rows={courses.map((c) => ({ id: c.id, title: c.title, on: shown.courses.includes(c.id), saving: moduleSaving[c.id] }))}
                      none="You aren't teaching a course yet."
                      onToggle={(id, on) => saveModuleCourse(d, id, on)}
                      onClose={() => setPickingCourse(false)}
                    />
                  )}

        {/* What the green + adds (0.736): the module's kind and its name
            in quotes, since italics do not exist in every script. */}
        {addingHow && (
          <PickSheet title={`Add to the ${kindW} \u201c${d.title}\u201d`} className="at-addhow" onClose={() => setAddingHow(false)}>
            <div className="at-sheetacts">
              <SheetAction icon="add" label="New card" note={`Write a new card in this ${kindW}`}
                onClick={() => { setAddingHow(false); newCard(); }} />
              <SheetAction icon="cards" label="Add existing cards" note="Choose from your other cards"
                onClick={() => { setAddingHow(false); openAdding(d); }} />
              {hasWordSets(d) && (
                <SheetAction icon="cards" label="Add word sets" note="Numbers, telling the time, pronouns"
                  onClick={() => { setAddingHow(false); setAddingSets(true); }} />
              )}
              {manyHere && (
                <SheetAction icon="add" label="Add several cards" note="Write a list of new cards, then check and publish them"
                  onClick={() => { setAddingHow(false); setAddingCards({ deckId: d.id }); }} />
              )}
            </div>
          </PickSheet>
        )}

        {addingSets && wordSetsSheet(d)}

        {cardScreen}
        {cardAction === "add" && cardActionScreen(d.id)}
        {exportScreen}
        {importScreen}
        {tagAction && tagActionScreen()}
        {statusAction && statusActionScreen()}

        {discardingModule && (
          <ConfirmModal
            title="Discard your changes?"
            body={<p>{`The ${kindW} goes back to how it was last saved.`}</p>}
            confirmLabel="Discard changes"
            onCancel={() => setDiscardingModule(false)}
            onConfirm={() => {
              setDiscardingModule(false);
              setModuleDraft(null);
            }}
          />
        )}

        {confirm && confirm.kind === "deck" && (
          <ConfirmModal
            title={confirm.title}
            body={confirm.body}
            confirmLabel={confirm.confirmLabel}
            confirmWord={confirm.confirmWord}
            busy={busy}
            onCancel={() => setConfirm(null)}
            onConfirm={() =>
              run(async () => {
                await confirm.action();
                setConfirm(null);
                setModuleDraft(null);
                setOpenModule(null);
                await refresh();
              })
            }
          />
        )}

        {cardsConfirm}
      </Screen>
    );
  }

  /* What kind of module a new one is: asked from New, from To do's Create a
     module, and from an empty course's Modules (0.724), so the course screen
     draws it too. */
  const kindSheet = choosingKind ? (
    <PickSheet title="New module" lede="What kind of module? This can't be changed once it is made." onClose={() => { setChoosingKind(false); setNamingFor(null); }}>
      {/* Spaced as every list of tiles is (0.683); a personal set
          only where the App admin switched them on (0.722). */}
      <div className="at-decklist2">
        {NEW_KINDS.filter((k) => k.kind !== "set" || setsOn).map((k) => (
          <OpenRow key={k.kind} title={k.title} meta={k.meta} label={k.title} icon={k.icon} onOpen={() => {
            setChoosingKind(false);
            setNewKind(k.kind);
            setNaming("new");
          }} />
        ))}
      </div>
    </PickSheet>
  ) : null;

  if (courseView) {
    const c = courses.find((x) => x.id === courseView);
    if (!c) {
      setCourseView(null);
      return null;
    }
    /* Units are on the path above, never among the ordinary decks, nor
       among those that can be added beside it. */
    const mine = modules.filter((d) => !isPathUnit(d) && (d.courses || []).some((l) => l.courseId === c.id));
    const plainModules = modules.filter((d) => !isPathUnit(d));
    /* What of this course's decks — its units with them — students don't
       get yet (0.679), said here as the deck says it of itself: the course
       is where a teacher looks to see what their students have. */
    const courseModules = modules.filter((d) => (d.courses || []).some((l) => l.courseId === c.id));
    const courseCards = [...new Set(courseModules.flatMap((d) => d.cardIds || []))]
      .map((id) => cardById.get(id))
      .filter(Boolean) as Card[];
    const courseOff = notReaching(
      { parts: courseModules.flatMap((d) => d.parts || []), partsWaiting: courseModules.flatMap((d) => d.partsWaiting || []) },
      courseCards,
    );
    /* The cards among them, which Show them lists: a number part is
       written under Numbers, not published. */
    const courseUnpublished = courseCards.filter((x) => x.status === "draft" || x.status === "review").length;
    const units = pathUnits(c, allModules) as Module[];
    /* What the server saved, put on screen as it is — see toggleDeck. */
    const tookCourse = (r: any) => {
      const next = r && r.course;
      if (!next || next.id !== c.id) return;
      setCourses((prev) => prev.map((x) => (x.id === c.id
        ? { ...x, decks: next.decks || x.decks || [], path: next.path, pathLive: next.pathLive, opened: next.opened }
        : x)));
    };
    const tookModule = (r: any) => {
      const saved = r && r.deck;
      if (!saved) return;
      setModules((prev) => (prev.some((d) => d.id === saved.id)
        ? prev.map((d) => (d.id === saved.id ? { ...d, ...saved, courses: saved.courses || d.courses } : d))
        : prev.concat([{ ...saved, cardCount: (saved.cardIds || []).length }])));
    };
    const people = (title: string, list: string[], none: Node) => (
      <Field label={`${title} · ${list.length}`}>
        {list.length ? (
          list.map((h) => {
            /* By name, with the handle under it (0.707). */
            const name = c.people?.[h];
            const initials = name
              ? name.trim().split(/\s+/).slice(0, 2).map((w) => w.charAt(0)).join("").toUpperCase()
              : h.slice(0, 2).toUpperCase();
            return (
              <div className="at-person" key={h}>
                <span className="at-avatar">{initials}</span>
                <span className="at-personname">
                  <PersonName name={name} handle={h} me={account.handle} />
                  {name ? <span className="at-handle">{h}</span> : null}
                </span>
              </div>
            );
          })
        ) : typeof none === "string" ? (
          <Help>{none}</Help>
        ) : none}
      </Field>
    );
    /* A deck put in or taken out of this course. What the server saved
       comes back with the answer — the deck's courses and the course's
       decks — and is put on screen as it is, rather than fetching every
       course, deck and card again: that fetch is what made each tap take
       seconds. */
    const toggleModule = (id: string, on: boolean) => {
      if (moduleSaving[id]) return;
      const title = (modules.find((d) => d.id === id) || allModules.find((d) => d.id === id) || { title: "The module" }).title;
      setModuleSaving((now) => ({ ...now, [id]: on ? "drop" : "add" }));
      run(
        async () => {
          const r: any = on ? await API.detachModule(id, c.id) : await API.attachModule(id, c.id);
          const saved = r && r.deck;
          if (saved && Array.isArray(saved.courses))
            setModules((prev) => prev.map((d) => (d.id === id ? { ...d, courses: saved.courses } : d)));
          else await refresh(true);
          /* With its path too: a unit added or taken out moves on it. */
          tookCourse(r);
        },
        on ? `${title} taken out of ${c.title}` : `${title} added to ${c.title}`,
      ).finally(() =>
        setModuleSaving((now) => {
          const next = { ...now };
          delete next[id];
          return next;
        }),
      );
    };
    return (
      /* Laid out like a deck's screen — see .at-screen.cardform: one sheet
         ruled into sections, each headed at the editor's size with what it
         is for under the heading. Nothing here waits for Edit: a deck added
         or taken out is saved as it is tapped. */
      <Screen
        /* Its name is the bar's title, as a module's is (0.756, the
           owner's 8a): up to two lines, cut short past them. */
        title={c.title}
        scrollKey={c.id}
        className="cardform named"
        onBack={() => { setCourseDraft(null); setCourseView(null); setInviting(null); }}
        /* An administrator renames it from the three dots, where a module
           is renamed; a teacher who is not one sees no dots. */
        action={(account.admin || account.orgAdmin) ? (
          <MoreMenu
            bare
            label="More for this course"
            title={c.title}
            items={[{ label: "Rename this course", icon: "edit", onClick: () => setCourseDraft(c.title) }]}
          />
        ) : undefined}
      >
            <Notice kind="error">{error}</Notice>
            {/* Under the name in the bar, above the tabs so it shows on all
                three (0.756, the owner's 9a): the course's language, then how
                many students and modules. Since 0.795 (the owner's 6a) in one
                dotted panel with Try as a student at its right (0.796, the
                owner's 8a), where a line of facts
                and a grey button took two loose rows; "Course ·" went, as the
                screen it is on says so. */}
            <div className="at-formblock at-namedhead" data-el="course-head">
              {courseDraft === null ? (
                <div className="at-facts" data-el="facts">
                  <div className="at-formrole">
                    <span className="at-formline at-factlead">{languageName(languages, c.language)}</span>
                    <span className="at-formline">{`${plural(c.students.length, "student")} · ${plural((c.decks || []).length, "module")}`}</span>
                  </div>
                  {/* Try it as a student (0.787): over every deck of the
                      course that reaches its students. */}
                  {onTryStudent && (() => {
                    const n = studentCards(courseModules, [c]).length;
                    return (
                      <div className="at-trystudent" data-el="try-student">
                        <Button size="sm" icon="play" className="at-trybtn" disabled={!n || !!busy}
                          onClick={() => tryStudent(courseModules, [c], { tab, courseId: c.id }, c)}>
                          Try as a student
                        </Button>
                        {!n && <Help>Publish a card first.</Help>}
                      </div>
                    );
                  })()}
                </div>
              ) : null}
              {courseDraft !== null ? (() => {
                const title = courseDraft.trim();
                const ok = !!title && title !== c.title && !busy;
                const save = () => {
                  if (!ok) return;
                  run(async () => {
                    const r: any = await API.renameCourse(c.id, title);
                    setCourses((prev) => prev.map((x) => (x.id === c.id ? { ...x, title: (r && r.title) || title } : x)));
                    setCourseDraft(null);
                  }, `Renamed to ${title}`);
                };
                return (
                  <>
                    <Field label="Course name">
                      <input
                        className="at-input"
                        value={courseDraft}
                        maxLength={80}
                        autoFocus
                        onChange={(e) => setCourseDraft(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") { e.preventDefault(); save(); }
                          else if (e.key === "Escape") { e.preventDefault(); setCourseDraft(null); }
                        }}
                      />
                    </Field>
                    <div className="at-row at-mt3 at-mb3">
                      <Button variant="primary" size="sm" disabled={!ok} onClick={save}>Save</Button>
                      <Button size="sm" variant="ghost" onClick={() => setCourseDraft(null)}>Cancel</Button>
                    </div>
                  </>
                );
              })() : null}
            </div>
            {/* Three parts, in the tabs Material's lists are chosen with
                (0.693, the owner's 4b): what the course teaches, who is in
                it, and what its students are asked. The first is named
                Modules since 0.750 (the owner's 9a); the screen is Course. */}
            <Tabs
              label="Modules, people or exercises"
              tabs={[["course", "Modules", "layers"], ["people", "People", "group"], ["exercises", "Exercises", "tune"]]}
              value={courseTab}
              onChange={setCourseTab}
            />
            <TabPanels value={courseTab} render={(courseTab) => (<>
            {courseTab === "course" && (
            <div>

            {/* What the course teaches, in one list (0.740, the owner's
                choice): its units, studied in order, then its decks,
                studied in any order. See CourseModules. No heading of its
                own: the tab above already says Modules. One line saying what
                a module is, as each tab of a course has (0.795, the owner's
                2a, 3a). */}
            <div className="at-formblock">
            <Help className="at-tabline">{MODULES_LINE}</Help>
            <div className="at-coursemods" data-el="course-modules">
              {/* One line since 0.762 (the owner's 1a): the count in amber and
                  Show at the row's end, where a sentence and a dotted
                  button took three rows before the first module. The
                  breakdown is dropped only while Show lists every card it
                  counts; a number part still to be written is not a card
                  Show can list, so then the sentence stays, with Show as a
                  link at its end. */}
              {courseOff && (() => {
                const show = courseUnpublished ? (
                  <button
                    type="button"
                    className="at-linkbtn at-heedshow"
                    aria-label={courseUnpublished === 1 ? "Show the card" : "Show the cards"}
                    onClick={() => {
                      setCardFilter({ ...NO_CARD_FILTER, status: "waiting", deckMode: "in", deckIds: courseModules.map((d) => d.id) });
                      setCourseView(null);
                      setTab("cards");
                    }}
                  >
                    Show
                  </button>
                ) : null;
                const lead = `${plural(courseOff.n, "card")} ${courseOff.n === 1 ? "doesn't" : "don't"} reach students yet`;
                const short = courseUnpublished === courseOff.n;
                return (
                  <div className="at-mb3" data-el="course-heed">
                    {short
                      ? <Heed row lead={lead} action={show} />
                      : <Heed lead={`${lead}:`}>{`${courseOff.why}.`}{show ? <> {show}</> : null}</Heed>}
                  </div>
                );
              })()}
              {/* An empty course has no box of its own (0.748): the tan box
                  read as a warning, and its Create a module repeated what
                  Add a unit and Add a deck below it already do. Each group
                  says what it is for instead. See CourseModules. */}
              <CourseModules
                course={c}
                units={units}
                decks={mine}
                spareUnits={allModules.filter((d) => isPathUnit(d) && !(c.decks || []).includes(d.id))}
                deckChoices={plainModules}
                othersOf={(id) => courses.filter((x) => x.id !== c.id && (x.decks || []).includes(id)).length}
                busy={busy}
                saving={moduleSaving}
                onOpen={(id) => { if (units.some((u) => u.id === id)) setUnitCourse(c.id); setOpenModule(id); }}
                onCreateUnit={(title) => run(async () => {
                  const r = await API.createUnit(c.id, title);
                  tookModule({ deck: { ...r.deck, courses: [{ courseId: c.id }] } });
                  tookCourse(r);
                }, `${title} added to ${c.title}`)}
                onPublish={(id) => {
                  const title = (units.find((u) => u.id === id) || { title: "The unit" }).title;
                  run(async () => tookCourse(await API.publishUnit(c.id, id)), `${title} is open to students in ${c.title}`);
                }}
                onEmptyPublish={() => snack("Add a card first", "warn")}
                onStartMove={setMovingUnit}
                onOpenForClass={(id, open) => run(async () => tookCourse(await API.openUnit(c.id, id, open)),
                  open ? "Opened early" : "Students reach it in order again")}
                onRemove={(id) => {
                  const title = (modules.find((d) => d.id === id) || allModules.find((d) => d.id === id) || { title: "The module" }).title;
                  run(async () => {
                    const r = await API.detachModule(id, c.id);
                    tookModule(r);
                    tookCourse(r);
                  }, `${title} taken out of ${c.title}`);
                }}
                onDelete={(id) => run(async () => {
                  await API.deleteModule(id);
                  await refresh(true);
                })}
                onToggle={toggleModule}
                onAddCards={c.language ? () => setAddingCards({ courseId: c.id }) : undefined}
                onCreateDeck={(title) => run(async () => {
                  const r = await API.createModule(title, "", c.language as LangId);
                  if (!(r && r.deck && r.deck.id)) return;
                  const a = await API.attachModule(r.deck.id, c.id);
                  tookModule(a);
                  tookCourse(a);
                }, `${title} added to ${c.title}`)}
              />
              {kindSheet}
            </div>
            </div>
            {movingUnit && (
              <MoveUnits
                units={units}
                startId={movingUnit}
                busy={busy}
                error={error}
                onClose={() => setMovingUnit(null)}
                onApply={(order) => run(async () => {
                  tookCourse(await API.orderUnits(c.id, order));
                  setMovingUnit(null);
                }, "Unit order changed")}
              />
            )}

            </div>
            )}
            {courseTab === "people" && (
            <div>
            <div className="at-formblock">
              {/* No heading or line (0.795, the owner's 1a, 4): the tab says
                  People, and Invite your class says what to do. */}
              {/* Only the student code lives here, first (0.750, the owner's
                  8a; on the Course tab until then). The teacher code hands
                  over control of the material, so who holds it is the
                  administrator's decision to make, in the admin space. */}
              {/* Invite your class (0.788): the link, to share, and the
                  names as they join, on a screen of its own. */}
              <div className="at-invitestart">
                <Button variant="primary" wide icon="upload" data-el="invite-open" onClick={() => setInviting(c.id)}>Invite your class</Button>
              </div>
              <CodeBox label="Student code" code={c.code} hint="Share this with a class so they can join." />
              {people("Teachers", c.teachers, "Nobody yet.")}
              {people("Students", c.students, (
                <Nudge icon="group">Nobody has joined yet.</Nudge>
              ))}
            </div>
            </div>
            )}
            {courseTab === "exercises" && (
            <div>
            <PracticeSection
              course={c}
              cards={cards.filter((k) => (k.decks || []).some((d) => (c.decks || []).includes(d)))}
              lang={languages[c.language as LangId] || null}
              busy={busy}
              onSave={(next) =>
                run(async () => {
                  const r: any = await API.setCoursePractice(c.id, next);
                  const saved = r && r.course && r.course.practice;
                  if (saved) setCourses((prev) => prev.map((x) => (x.id === c.id ? { ...x, practice: saved } : x)));
                }, `${c.title} now asks ${next.mode === "custom" ? "the exercises you chose" : next.mode === "none" ? "no English" : next.mode === "little" ? "little English" : "everything, with translation"}`)
              }
            />
            </div>
            )}
            </>)} />
            {inviting === c.id && (
              <InviteClass
                course={c}
                slug={(account.org && typeof account.org === "object" && account.org.slug) || (typeof window === "undefined" ? "" : window.location.pathname.split("/")[1] || "")}
                refresh={backgroundRefresh}
                onClose={() => setInviting(null)}
                onInvited={onInvited ? () => onInvited(c.id) : undefined}
              />
            )}
      </Screen>
    );
  }

  return (
    <SpaceFrame
      space="Teaching"
      tabs={[
        /* Home (0.693, Courses until then): To do, then the courses. The
           key stays "courses", which a resumed session may hold. */
        ["courses", "Home", "school"],
        /* Material is the space's decks and cards, My space the teacher's
           own (0.550): the same lists, one side each. Decks and Cards are
           chosen inside each. */
        ["material", "Material", "folder"],
        /* My space is gone (0.719): its material is deleted, and it has no tab. */
        ...(personalOnly ? [["myspace", "My space", "person"] as [string, string, string]] : []),
        /* In context is hidden for now, on the owner's word, and comes
           back later; what it shows is still built when it is asked for. */
        ...(SHOW_IN_CONTEXT ? [["context", "In context", "search"] as [string, string, string]] : []),
      ]}
      tab={isMaterial(tab) ? (mineSide ? "myspace" : "material") : tab}
      onTab={(k: string) => {
        if (k === "material" || k === "myspace") {
          setSide(k === "myspace" ? "mine" : "space");
          if (!isMaterial(tab)) setTab("decks");
        } else {
          /* To do is about what students get, the space's side. */
          if (k === "courses") setSide("space");
          setTab(k);
        }
      }}
      /* How many things To do holds, on Home's own button, so they are
         seen from every tab (0.693, the owner's 5a). */
      counts={todoCount > 0 && !personalOnly && onCourses.length ? { courses: todoCount } : undefined}
      error={error}
      busy={busy}
    >
          {/* Saved cards that were refused once they could be sent, and so
              discarded. Work waiting to be sent is no longer said here: the
              dot on the You button turns amber, and the You menu counts it
              with everything else waiting to sync (0.669). */}
          {lastDropped && lastDropped.length > 0 && (
            <TopBanner
              kind="error"
              actions={<Button size="sm" variant="ghost" onClick={dismissDropped}>Dismiss</Button>}
            >
              {`Not sent, and discarded: ${lastDropped.map((d) => `${d.name} (${API.explain(new Error(d.msg))})`).join("; ")}`}
            </TopBanner>
          )}
          {/* Missing recordings and what an import brought in used to be
              bands across the top of every tab here. Both are in To do on
              Home since 0.693 (the owner's 5a), with its count on Home's
              button in the bar. */}
          {kindSheet}
          {/* Invite your class opened from First steps (0.793): over Home,
              with no course screen under it. */}
          {inviting && !courseView && (() => {
            const c = courses.find((x) => x.id === inviting);
            return c ? (
              <InviteClass
                course={c}
                slug={(account.org && typeof account.org === "object" && account.org.slug) || (typeof window === "undefined" ? "" : window.location.pathname.split("/")[1] || "")}
                refresh={backgroundRefresh}
                onClose={() => setInviting(null)}
                onInvited={onInvited ? () => onInvited(c.id) : undefined}
              />
            ) : null;
          })()}
          {splitting && (
            <MeaningSplits
              cards={twoMeanings}
              busy={busy}
              langOf={langOfCard}
              onClose={() => setSplitting(false)}
              onSplit={(card) =>
                run(async () => {
                  const { kept, made } = splitByMeaning(card);
                  const modulesOf = card.decks || [];
                  const first = await sendOrKeep({ ...kept, lang: kept.lang || "" }, modulesOf);
                  absorbSaved(first);
                  const madeIds: string[] = [];
                  for (const one of made) {
                    const r = await sendOrKeep({ ...one, lang: one.lang || "" }, modulesOf);
                    absorbSaved(r);
                    if (r && r.card) madeIds.push(r.card.id);
                  }
                  /* Named, and with an Undo for the few seconds the message
                     shows (0.763, the owner's 6a): a split makes cards for
                     every student at once, and putting one back together by
                     hand is slow. Undo writes the card's meanings back and
                     takes away the cards the split made. Not offered where
                     a save was only kept on this device for later: there is
                     nothing on the server yet to take back. */
                  const said = `${leadOf(card).ar} split into ${made.length + 1} cards`;
                  const whole = first && first.card && madeIds.length === made.length;
                  snack(said, "good", whole
                    ? () => void run(async () => {
                      absorbSaved(await sendOrKeep({ ...first.card, forms: formsOf(card), lang: first.card.lang || "" }, modulesOf));
                      await API.deleteCards(madeIds);
                      absorbDeleted(madeIds);
                    }, `${leadOf(card).ar} is one card again`)
                    : undefined);
                })
              }
              onKeep={(card) =>
                run(
                  async () => absorbSaved(await sendOrKeep({ ...card, together: true }, card.decks || [])),
                  `${leadOf(card).ar} kept as one card`,
                )
              }
            />
          )}

          {tab === "courses" && (
            <CoursesPage
              courses={onCourses}
              languages={languages}
              busy={busy}
              error={error}
              /* No To do until there is a course to teach (0.695). */
              top={(stepsMode !== "none" && stepCourse && steps) || (todo && onCourses.length) ? (
                <>
                {stepsMode !== "none" && stepCourse && steps ? (
                  <FirstStepsBlock
                    name={String(account.displayName || "").trim().split(/\s+/)[0] || ""}
                    mode={stepsMode}
                    done={steps.done}
                    step3Open={steps.step3Open}
                    onHide={() => onHideFirstSteps && onHideFirstSteps()}
                    onStep={(n) => {
                      const c = stepCourse;
                      setSide("space");
                      if (n === 2) {
                        /* Into the course's one deck while it is empty, else a new deck. */
                        const decks = stepModules.filter((d) => !isPathUnit(d) && !d.set);
                        const only = decks.length === 1 && stepModules.length === 1 && !(decks[0].cardIds || []).length ? decks[0] : null;
                        setAddingCards(only ? { deckId: only.id, courseId: c.id } : { courseId: c.id });
                      } else if (n === 3) {
                        if (steps.step3Open) tryStudent(stepModules, [c], { tab: "courses" }, c);
                      } else {
                        /* Over Home itself (0.793), so back comes straight
                           back here rather than to the course. */
                        setInviting(c.id);
                      }
                    }}
                  />
                ) : null}
                {/* Not while First steps show (0.792): one list of what to do at a time. */}
                {todo && onCourses.length && stepsMode !== "list" ? (
                <TodoSection
                  items={todo}
                  actionsOf={(item) => {
                    const toCards = (filter: typeof NO_CARD_FILTER) => {
                      setCardFilter(filter);
                      setSide("space");
                      setTab("cards");
                    };
                    if (item.key === "lost")
                      return [{ label: lostCards === 1 ? "Show the card" : "Show the cards",
                        onClick: () => toCards({ ...NO_CARD_FILTER, audio: "lost" }) }];
                    if (item.key === "sentences")
                      return [{ label: waitingOn === 1 ? "Show it" : "Show them",
                        onClick: () => toCards({ ...NO_CARD_FILTER, review: "waiting" }) }];
                    if (item.key === "imported")
                      return [
                        { label: importedWaiting === 1 ? "Show the card" : "Show the cards",
                          onClick: () => toCards({ ...NO_CARD_FILTER, status: "waiting" }) },
                        { label: "Dismiss", quiet: true, onClick: () => setImportedIds([]) },
                      ];
                    if (item.key === "meanings")
                      return [{ label: "Review", onClick: () => setSplitting(true) }];
                    /* Both straight to Add cards (0.786): a deck made for
                       the course, or the deck it has filled. */
                    if (item.key.startsWith("start:")) {
                      const c = onCourses.find((x) => x.id === item.course);
                      return [{ label: "Add cards", onClick: () => {
                        setSide("space");
                        if (c && c.language) setAddingCards({ courseId: c.id });
                        else {
                          setNewKind("deck");
                          setNamingFor(c || null);
                          setChoosingKind(true);
                        }
                      } }];
                    }
                    if (item.module) {
                      const m = item.module;
                      return [{ label: "Add cards", onClick: () => {
                        const d = allModules.find((x) => x.id === m);
                        if (d && isPathUnit(d)) setUnitCourse(item.course || null);
                        setSide("space");
                        setAddingCards({ deckId: m, courseId: item.course });
                      } }];
                    }
                    return [];
                  }}
                />
                ) : null}
                </>
              ) : null}
              emptyLead={courses.length ? "None of your courses is in the languages switched on. The language button at the top brings the others back." : undefined}
              /* Join as a button at the foot of My courses and a panel
                 (0.733, the owner's choice): the code box is wanted once
                 per course, not every visit. */
              noneAtAll={courses.length === 0}
              searchFrom={6}
              joinButton={{
                label: "Join another course",
                first: "Join a course",
                title: courses.length ? "Join another course" : "Join a course",
                none: "You aren't teaching a course yet. Ask your administrator to add you, or join with a teacher code.",
              }}
              joinHint="Paste a teacher code another teacher or your administrator gave you."
              joinPlaceholder="Teacher code"
              joinNote={joinNote}
              onJoin={(code) =>
                run(async () => {
                  const r = await API.joinCourse(code);
                  /* The server decides the role from the code used, so a
                     student code pasted here has already enrolled them as a
                     student. Say so rather than let it look like nothing
                     happened. */
                  setJoinNote(
                    r.role === "teacher"
                      ? `You're now teaching ${r.course.title}.`
                      : `That was a student code — you've joined ${r.course.title} as a student, not a teacher.`
                  );
                  await refresh();
                })
              }
              renderCourse={(c) => (
                <Tile
                  title={c.title}
                  meta={`${languageName(languages, c.language)} · ${plural(
                    c.students.length
                  , "student")} · ${plural(c.decks.length, "module")}`}
                  onOpen={() => setCourseView(c.id)}
                />
              )}
            />

          )}

          {tab === "context" && (
            <InContext
              cards={onCards}
              languages={taughtOn}
              langOfCard={langOfCard}
              busy={busy}
              onLink={linkWord}
              onAddWord={(text, lang) =>
                setEditing({ card: null, decks: [], lang: lang.id, draft: { ar: text } })
              }
              onOpenCard={(id) => openCard(cards.find((c) => c.id === id))}
            />
          )}

          {/* Modules, Cards and Word sets: one strip, and the three under it
              as one set of panels, so a swipe shows the next coming in
              (0.765). In context is not one of them. */}
          {isMaterial(tab) && (
            <>
            <ModulesOrCards tab={tab} onTab={setTab} withSets={setsHere} withRecordings={recordingsHere} />
            <TabPanels value={tab} render={(tab) => (<>
          {tab === "cards" && (
            <>
              {newCardLang !== null && (
                <Screen title="New card" onBack={() => setNewCardLang(null)}>
                  <LanguageRadio
                    languages={choicesOn}
                    value={newCardLang}
                    onChange={setNewCardLang}
                    label="Which language is this card in?"
                  />
                  <Help>
                    {multiLang
                      ? "You teach more than one, so the card has to say which it belongs to."
                      : "None of your courses says which language it teaches, so this can't be worked out. Ask the administrator to set it, and you won't be asked again."}{" "}
                    It sets the script, the keyboard and how answers are marked.
                  </Help>
                  <div className="at-row at-mt5">
                    <Button variant="ghost" onClick={() => setNewCardLang(null)}>
                      Cancel
                    </Button>
                    <Button variant="primary"
                      disabled={!newCardLang}
                      onClick={() => {
                        setMaking({ decks: [], lang: newCardLang });
                        setNewCardLang(null);
                      }}
                    >
                      Next
                    </Button>
                  </div>
                </Screen>
              )}

              {confirm && confirm.kind === "cards" && (
                <ConfirmModal
                  title={`Delete ${plural((confirm.ids || []).length, "card")}?`}
                  confirmLabel="Delete them"
                  busy={busy}
                  body={
                    <>
                      <p>
                        Removed from every module, and from the apps of everyone studying them.
                        Recordings go too. This can't be undone.
                      </p>
                      {lockedWarning(confirm.ids || [])}
                    </>
                  }
                  onCancel={() => setConfirm(null)}
                  onConfirm={() =>
                    run(async () => {
                      const r = await API.deleteCards(confirm.ids || []);
                      absorbDeleted(r.deleted || confirm.ids);
                      setConfirm(null);
                      setSelCards(new Set());
                      if (r.refused && r.refused.length) {
                        setError(`${plural(r.refused.length, "card")} belong to someone else and stayed.`);
                      }
                    })
                  }
                />
              )}

              {cardAction && cardActionScreen()}
              {tagAction && tagActionScreen()}
              {statusAction && statusActionScreen()}


              {/* Sentences waiting for review and cards with more than one
                  meaning used to be said here, above the list. They are in
                  To do on Home since 0.693 (the owner's 7a); the Review
                  filter still finds the sentences. A line saying what a card
                  is, taken off in 0.714, is back in 0.725 as one of three
                  matching lines, one per tab (the owner's wording). */}
              {/* Counted over the whole list, not what a search or filter
                  leaves (0.740). */}
              {onListed < EXPLAIN_UNDER ? (
                <Help>A card is something students learn: a word, sentence, conversation or text. Add it to a module to teach it.</Help>
              ) : null}

              <ItemList
                noun="card"
                items={listedCards}
                total={onListed}
                more={cards.length && !mineSide ? [{ label: "Restore from a backup file", icon: "upload", onClick: () => setImporting(true) }] : []}
                sort={cardSort}
                filter={cardFilterProp}
                size="small"
                busy={busy}
                empty={
                  onCards.length
                    ? (
                      <>
                        No cards match the filter.{" "}
                        <Button variant="ghost" size="sm" icon="close" onClick={() => setCardFilter(NO_CARD_FILTER)}>
                        Clear all filters
                      </Button>
                      </>
                    )
                    : "No cards in the languages switched on."
                }
                emptyPanel={cards.length || mineSide ? undefined : (
                  <Nudge
                    icon="cards"
                    action={
                      /* Import sits here, beside New card, while there are no
                         cards; the toolbar holds it once there are. */
                      <div className="at-nudgeacts">
                        <Button variant="primary" icon="add" onClick={() => {
                          if (mustAskOn) setNewCardLang(knownOn[0] || "");
                          else setMaking({ decks: [], lang: soleLangOn });
                        }}>
                          New card
                        </Button>
                        <IconButton icon="upload" label="Restore from a backup file" onClick={() => setImporting(true)} />
                      </div>
                    }
                  >
                    No cards yet. A card is anything to learn, with its meaning. Make your first one, then add it to a module for your students.
                  </Nudge>
                )}
                match={cardMatches}
                /* Nothing new is made in My space (0.712). */
                onNew={mineSide ? undefined : () => {
                  /* Offered first in the language the switch is on, where
                     it is on one. */
                  if (mustAskOn) setNewCardLang(knownOn[0] || "");
                  else setMaking({ decks: [], lang: soleLangOn });
                }}
                selected={selCards}
                onSelectedChange={setSelCards}
                bulkActions={[
                  { label: "Add to a module", icon: "folderAdd", onClick: () => setCardAction("add") },
                  { label: "Remove from a module", icon: "folderRemove", onClick: () => setCardAction("remove") },
                  { label: "Add to groups", icon: "tagAdd", onClick: () => setTagAction("add") },
                  { label: "Remove from groups", icon: "tagRemove", onClick: () => setTagAction("remove") },
                  { label: "Change status", icon: "verify", onClick: () => setStatusAction({ to: null }) },
                  { label: "Export", icon: "download", onClick: (picked: string[]) => exportCards(pickedIds(picked)) },
                  {
                    label: "Delete",
                    icon: "delete",
                    danger: true,
                    onClick: (ids) => setConfirm({ kind: "cards", ids: pickedIds(ids), action: () => {} }),
                  },
                ]}
                views={cardViews("teacher-cards")}
                renderItem={cardTile}
              />

            </>
          )}


          {/* Word sets (0.689): a tab of their own beside Modules and Cards,
              where they were a row at the head of the Cards tab. Where no
              language switched on has one, Modules stands in for it. */}
          {tab === "wordsets" && setsHere && (
            <>
              {wordSetsTab()}
            </>
          )}

          {/* The space's voices and accents (0.912). */}
          {tab === "recordings" && recordingsHere && (
            <RecordingsTab
              langs={Object.keys(taughtOn)}
              languages={languages}
              cards={cards}
              modules={modules}
              systems={heldSystems}
              onRecorded={(card) => absorbSaved({ card })}
              onOpenCard={(id) => openCard(cards.find((c) => c.id === id))}
            />
          )}

          {(tab === "decks" || (tab === "wordsets" && !setsHere) || (tab === "recordings" && !recordingsHere)) && (
            <>
              {toSpace && (
                <ConfirmModal
                  title={`${toSpace.move ? "Move" : "Copy"} ${toSpace.deck.title} to ${spaceName}?`}
                  confirmLabel={toSpace.move ? "Move it" : "Copy it"}
                  danger={false}
                  busy={busy}
                  body={
                    <>
                      <p>
                        {toSpace.move
                          ? "The deck and your cards in it become the space's. Nothing stays in My space."
                          : "A new deck of the space is made, with copies of your cards. The copy and this deck won't stay in sync."}
                      </p>
                      {courses.filter((c: any) => c.teaching || account.admin || account.orgAdmin).length ? (
                        <CheckList
                          options={courses
                            .filter((c: any) => c.teaching || account.admin || account.orgAdmin)
                            .map((c) => ({ id: c.id, title: c.title }))}
                          chosen={toCourses}
                          onToggle={(id: string, wasOn: boolean) =>
                            setToCourses((prev) => (wasOn ? prev.filter((x) => x !== id) : prev.concat([id])))}
                        />
                      ) : null}
                      <Help>Tick the courses to put it in, or none for now.</Help>
                    </>
                  }
                  onCancel={() => {
                    setToSpace(null);
                    setToCourses([]);
                  }}
                  onConfirm={() =>
                    run(async () => {
                      await API.copyToSpace(toSpace.deck.id, toSpace.move, toCourses);
                      setToSpace(null);
                      setToCourses([]);
                      await refresh();
                    })
                  }
                />
              )}
              {moduleAction && (
                <Screen
                  title={
                    moduleAction === "add"
                      ? "Add the selected modules to…"
                      : "Take the selected modules out of…"
                  }
                  onBack={() => setModuleAction(null)}
                >
                  <CheckList
                    options={courses.map((c) => ({
                      id: c.id,
                      title: c.title,
                      note: languageName(languages, c.language),
                    }))}
                    chosen={pickedCourses}
                    onToggle={(id, on) =>
                      setPickedCourses((x) => (on ? x.filter((y) => y !== id) : x.concat([id])))
                    }
                    empty="You aren't teaching a course yet."
                  />
                  <div className="at-row at-mt5">
                    <Button variant="ghost"
                      onClick={() => {
                        setModuleAction(null);
                        setPickedCourses([]);
                      }}
          icon="close"
        >
          Cancel
        </Button>
                    <Button variant="primary"
                      disabled={!pickedCourses.length || busy}
                      onClick={() =>
                        run(
                          async () => {
                            const n = selModules.size;
                            for (const id of selModules) {
                              for (const cid of pickedCourses) {
                                if (moduleAction === "add") await API.attachModule(id, cid);
                                else await API.detachModule(id, cid);
                              }
                            }
                            setModuleAction(null);
                            setPickedCourses([]);
                            setSelModules(new Set());
                            await refresh();
                            return n;
                          },
                          (n) =>
                            `${plural(n, "module")} ${moduleAction === "add" ? "added to" : "removed from"} ${plural(pickedCourses.length, "course")}`
                        )
                      }
          icon="check"
        >
          {moduleAction === "add" ? "Add" : "Remove"}
        </Button>
                  </div>
                </Screen>
              )}

              {confirm && confirm.kind === "deck" && (
                <ConfirmModal
                  title={confirm.title}
                  body={confirm.body}
                  confirmLabel={confirm.confirmLabel}
                  confirmWord={confirm.confirmWord}
                  busy={busy}
                  onCancel={() => setConfirm(null)}
                  onConfirm={() =>
                    run(async () => {
                      await confirm.action();
                      setConfirm(null);
                      setOpenModule(null);
                      await refresh();
                    })
                  }
                />
              )}

              {mineSide || onModules.length >= EXPLAIN_UNDER ? null : (
                <Help>A module is a group of cards. Add it to a course to teach it.</Help>
              )}

              <ItemList
                noun="module"
                items={onModules}
                sort={moduleSort}
                size="large"
                busy={busy}
                empty={
                  modules.length
                    ? "No modules in the languages switched on."
                    : "No modules yet. Make one, then add it to a course so students can see it."
                }
                /* With no decks at all, the same prompt the Cards tab shows
                   with no cards, in place of an empty list. */
                emptyPanel={modules.length || mineSide ? undefined : (
                  <Nudge
                    icon="folder"
                    action={
                      /* Import sits here, beside New deck, while there are no
                         decks; the toolbar holds it once there are. */
                      <div className="at-nudgeacts">
                        <Button variant="primary" icon="add" onClick={newModule}>
                          New module
                        </Button>
                        <IconButton icon="upload" label="Import modules" onClick={() => setImporting(true)} />
                      </div>
                    }
                  >
                    No modules yet. A module is something to learn from, such as a deck of cards. Make your first one, then add it to a course so students can see it.
                  </Nudge>
                )}
                match={(d, q) => d.title.toLowerCase().includes(q)}
                /* A personal set is on New module's sheet again (0.722), not
                   here. */
                more={modules.length && !mineSide ? [{ label: "Restore from a backup file", icon: "upload", onClick: () => setImporting(true) }] : []}
                onNew={mineSide ? undefined : newModule}
                selected={selModules}
                onSelectedChange={setSelModules}
                bulkActions={[
                  { label: "Add to a course", icon: "school", onClick: () => setModuleAction("add") },
                  { label: "Remove from a course", icon: "remove", onClick: () => setModuleAction("remove") },
                  { label: "Export", icon: "download", onClick: (ids: string[]) => exportModules(ids) },
                  {
                    label: "Delete",
                    icon: "delete",
                    danger: true,
                    onClick: (ids) => {
                      const picked = modules.filter((d) => ids.includes(d.id));
                      /* A locked deck is unlocked before it can go. */
                      const held = picked.filter((d) => d.locked && MODULE_LOCKS);
                      if (held.length) {
                        snack(lockedDeleteNote(held.map((d) => d.title)), "warn");
                        return;
                      }
                      const n = picked.reduce((t, d) => t + (d.cardCount || 0), 0);
                      setConfirm({
                        kind: "deck",
                        title: `Delete ${plural(picked.length, "module")}?`,
                        confirmLabel: "Delete them",
                        confirmWord: "delete",
                        body: (
                          <p>
                            {plural(n, "card")} go with them, out of every course and out
                            of the apps of everyone studying them. There is no undoing this.
                          </p>
                        ),
                        action: async () => {
                          for (const d of picked) await API.deleteModule(d.id);
                          setSelModules(new Set());
                        },
                      });
                    },
                  },
                ]}
                renderItem={(d) => {
                  const inCourses = (d.courses || [])
                    .map((l) => (courses.find((c) => c.id === l.courseId) || {}).title)
                    .filter(Boolean);
                  const live = inCourses.length > 0;
                  return (
                    <Tile
                      title={d.title}
                      /* Every module says what kind it is, right after its
                         name (0.729, the owner's 1a, 3a, 4a). */
                      badge={<span className="at-kindbadge" data-el="module-kind">{moduleKindCap(d)}</span>}
                      /* One line under the name (0.715, the owner's 1c):
                         what in it needs looking at, who can see it, and
                         its quality score last (0.720, the owner's wish:
                         no ring left of the name). No score until there is
                         something to score (0.709).
                         Its language and size are off the tile (0.689),
                         and so is how many of its cards send students
                         nothing yet (0.701): its own screen says that. */
                      note={(() => {
                        const ids = new Set(d.cardIds || []);
                        /* How many of its cards have a recording the server
                           lacks, so it is seen from the list. */
                        const lost = cards.filter((c) => ids.has(c.id) && cardLostRecordings(c)).length;
                        const waiting = moduleWaiting(d).replace(/^ · /, "");
                        const score = scores.get(d.id) ?? null;
                        const reach = d.personal ? (
                          /* My space (0.545, 59b): whether you practise it. */
                          d.practise !== false ? "Practised in your Learning" : "Not practised"
                        ) : live ? (
                          <>
                            Available to students in the{" "}
                            {inCourses.length === 1 ? "course" : "courses"}{" "}
                            <b>{inCourses.join(", ")}</b>
                          </>
                        ) : (
                          "Not in a course yet — nobody can see it"
                        );
                        /* A module's kind is its badge, by the name (0.731):
                           "Unit" and "Personal set" are off this line. */
                        const parts = [
                          waiting ? <span key="w">{waiting}</span> : null,
                          lost ? <span key="l" className="at-lostcount">{`${plural(lost, "card")} missing a recording`}</span> : null,
                          <span key="r">{reach}</span>,
                          score !== null ? <span key="q" data-el="module-score">{`score: ${score}`}</span> : null,
                        ].filter(Boolean) as React.ReactElement[];
                        return (
                          <TileNote live={d.personal ? d.practise !== false : live}>
                            <LockMark locked={d.locked && MODULE_LOCKS} />
                            {/* The dot stays with the word before it, so a
                                wrapped line never starts with one. */}
                            {parts.flatMap((p, i) => (i ? ["\u00a0· ", p] : [p]))}
                          </TileNote>
                        );
                      })()}
                      onOpen={() => { setUnitCourse(null); setOpenModule(d.id); }}
                      actions={
                        <>
                          {/* Everything else done with a module, behind its
                              three dots (0.689; the owner's 1a). */}
                          <MoreMenu
                            label={`More for ${d.title}`}
                            title={d.title}
                            ghost
                            bare
                            items={[
                              { label: `Export ${moduleKind(d)}`, icon: "download", onClick: () => exportModules([d.id]) },
                              /* A My space deck into the space (0.549; 2a, 9b, 10a). */
                              d.personal && !personalOnly && {
                                label: `Copy to ${spaceName}`, icon: "copy", onClick: () => setToSpace({ deck: d, move: false }),
                              },
                              d.personal && !personalOnly && {
                                label: `Move to ${spaceName}`, icon: "upload", onClick: () => setToSpace({ deck: d, move: true }),
                              },
                              {
                                label: `Delete ${moduleKind(d)}`,
                                icon: "delete",
                                danger: true,
                                onClick: () => {
                                  if (d.locked && MODULE_LOCKS) {
                                    snack(lockedDeleteNote([d.title]), "warn");
                                    return;
                                  }
                                  setConfirm({
                                    kind: "deck",
                                    title: `Delete ${d.title}?`,
                                    confirmLabel: `Delete the ${moduleKind(d)}`,
                                    confirmWord: d.title,
                                    body: (
                                      <>
                                        {d.owner !== account.handle ? <OthersWork name={d.ownerName} what={moduleKind(d)} /> : null}
                                        <p>
                                          Its {plural(d.cardCount || 0, "card")} go with
                                          it, out of every course and out of the apps of everyone
                                          studying it. There is no undoing this.
                                        </p>
                                      </>
                                    ),
                                    action: () => API.deleteModule(d.id),
                                  });
                                },
                              },
                            ]}
                          />
                        </>
                      }
                    />
                  );
                }}
              />
            </>
          )}
            </>)} />
            </>
          )}

      {/* Over whichever tab it was asked from: a card, ticked cards or a
          deck, from the Cards tab or the Decks tab alike. */}
      {exportScreen}
      {importScreen}
      {cardScreen}
    </SpaceFrame>
  );
}

/* ------------------------------------------------------------------
   Courses, from a student's side

   Course material is pulled down and kept as ordinary cards, so every
   part of the trainer — sessions, scheduling, progress — works on it
   without knowing where it came from. They are marked read-only and
   carry the deck they arrived in, so they can be practiced as a group
   and removed cleanly if the course ends.
   ------------------------------------------------------------------ */


export function StudentCourses({
  courses,
  modules,
  languages,
  busy,
  error,
  onJoin,
  onRefresh,
  onRetry,
  onPractise,
  spaces,
  mySpaceIds,
}: {
  courses: Course[];
  /** Given when the courses could not be checked because the server was
      out of reach: offered as Retry while this screen is open (0.636). */
  onRetry?: () => unknown;
  /** Every space the account is in, to say so when a code joins another. */
  mySpaceIds?: string[];
  /** Your spaces, when Learning shows more than one: the courses go under
      a heading per space (memberships). */
  spaces?: { id: string; name: string }[];
  modules: (Module & { courseId?: string, courseTitle?: string })[];
  languages: Record<LangId, Lang>;
  busy?: boolean;
  error?: Node;
  /** Not given while the super admin tries a space (0.574): no joining. */
  onJoin?: (code: string) => Promise<any>;
  onRefresh?: () => void;
  onPractise: (moduleTitle: string) => void;
}) {
  const [note, setNote] = useState("");
  useReachHold(onRetry, { detail: "Your own cards still work." });
  const joinReach = useReach({ detail: "Joining needs a connection." });
  const joinRef = useRef<(code: string) => Promise<void>>(async () => {});
  const groups = spaces && spaces.length > 1
    ? spaces.map((o) => ({ key: o.id, title: o.name, courses: courses.filter((c) => (c as any).org === o.id) }))
    : undefined;
  return (
    <CoursesPage
      courses={courses}
      groups={groups}
      languages={languages}
      busy={busy}
      error={error}
      emptyLead={onJoin ? "You're not in a course yet. Enter the code your teacher gave you below." : "There are no courses here yet."}
      joinTitle="Join a course"
      joinHint="Enter the code your teacher gave you."
      joinPlaceholder="Course code"
      joinNote={note}
      onJoin={onJoin && (joinRef.current = async (code) => {
        try {
          const r = await onJoin(code);
          joinReach.ok();
          setNote(
            r && r.course
              ? r.space && mySpaceIds && mySpaceIds.length && !mySpaceIds.includes(r.space.id)
                ? `Joined ${r.course.title}, in ${r.space.name}.`
                : `Joined ${r.course.title}.`
              : "Joined."
          );
        } catch (e) {
          setNote(joinReach.caught(e, () => joinRef.current(code)) ? "" : API.explain(e));
        }
      })}
      renderCourse={(c) => {
        const mine = modules.filter((d) => d.courseId === c.id);
        return (
          <Tile
            title={c.title}
            meta={`${languageName(languages, c.language)} · ${plural(mine.length, "module")}`}
            footer={
              <TileNote live={mine.length > 0}>
                {mine.length
                  ? mine.map((d) => d.title).join(", ")
                  : "No modules yet — nothing to study until your teacher adds one"}
              </TileNote>
            }
            actions={
              mine.length ? (
                <Button size="sm"
                  onClick={(e: React.MouseEvent) => {
                    e.stopPropagation();
                    onPractise(mine[0].title);
                  }}
          icon="cards"
        >
          Practice
        </Button>
              ) : null
            }
          />
        );
      }}
      footer={
        <div className="at-row at-mt4">
          <Button variant="ghost" size="sm" disabled={busy} onClick={onRefresh} icon="refresh">{busy ? "Checking…" : "Check for new material"}</Button>
        </div>
      }
    />
  );
}

/*
 * Whose numbers a deck's number parts use (0.541).
 *
 * Saved as soon as it is chosen, like a deck's parts: it is not part of the
 * deck's Edit, because it changes what students hear rather than what the
 * deck is called. Shown only on a deck that holds number parts.
 */
/*
 * The number screen while what is written for it is fetched. Its own
 * component so the fetch is made once on the way in and again on Retry
 * (0.636), rather than on every render as it was.
 */
function FetchingSystems({ name, load, onBack }: { name: string; load: () => Promise<void>; onBack: () => void }) {
  const [error, setError] = useState("");
  const reach = useReach();
  useEffect(() => {
    let live = true;
    const go = (): Promise<void> =>
      load().then(
        () => reach.ok(),
        (e) => {
          if (live) setError(reach.caught(e, go) ? LOAD_UNREACHED : API.explain(e));
        },
      );
    void go();
    return () => {
      live = false;
    };
  }, [load, reach]);
  return (
    <Screen title={`Numbers · ${name}`} onBack={onBack}>
      <Help>Fetching what is written for {name}…</Help>
      {error ? <Notice kind="warn">{error}</Notice> : null}
    </Screen>
  );
}

/** The space a refused key or code belongs to, when the server said so (53b). */
function otherSpace(e: unknown): API.OrgCard | null {
  const err = e as { message?: string; data?: { space?: API.OrgCard } } | null;
  return err && err.message === "other-space" && err.data && err.data.space ? err.data.space : null;
}

/* ------------------------------------------------------------------
   Spaces, for the App admin (0.543; docs/PLAN-spaces.md, B7 stage 3)

   Every space: create one with its first space admin, change its name,
   address, logo and colour, choose its admins, close and reopen it, or
   delete it for good. Built from the screens the rest of Admin uses: tiles
   for the list, a Screen for one space, ConfirmModal for anything that
   can't be taken back.
   ------------------------------------------------------------------ */
function SpacesTab() {
  const [orgs, setOrgs] = useState<API.OrgRow[] | null>(null);
  const [firstOver, setFirstOver] = useState(false);
  const { run: runIt, busy, error, setError } = useRun({ refresh: () => load(), quietDone: true });
  const [openId, setOpenId] = useState<string | null>(null);
  const [making, setMaking] = useState<{ name: string; slug: string; adminName: string; self: boolean } | null>(null);
  const [made, setMade] = useState<{ name: string; admin: string; key: string; slug: string } | null>(null);
  const [restoringAny, setRestoringAny] = useState(false);
  /* Whether it worked, which a dialog waits on before it closes. */
  const run = async (work: () => Promise<unknown>, said?: string) =>
    (await runIt(async () => {
      await work();
      return true;
    }, said)) === true;
  const { setConfirm, modal: dialog } = useConfirm(run, {
    busy,
    after: (p) => {
      if (p.closeAfter) setOpenId(null);
    },
  });

  const loadReach = useReach();
  const load = useCallback(async function loadOrgs(): Promise<void> {
    try {
      const r = await API.adminOrgs();
      setOrgs(r.orgs);
      setFirstOver(!!r.firstOver);
      loadReach.ok();
    } catch (e) {
      setError(loadReach.caught(e, loadOrgs) ? LOAD_UNREACHED : API.explain(e));
    }
  }, [setError, loadReach]);
  useEffect(() => {
    load();
  }, [load]);


  const open = orgs && openId ? orgs.find((o) => o.id === openId) || null : null;

  /* A space's file, for a space that may no longer exist (0.583): the
     file says which space it is. */
  if (restoringAny) {
    return (
      <BackupFlow
        mode="restore"
        door={{ kind: "space" }}
        stem="space"
        onClose={() => {
          setRestoringAny(false);
          load();
        }}
      />
    );
  }

  if (making) {
    return (
      <Screen
        title="New space"
        onBack={() => setMaking(null)}
        action={
          <Button variant="primary" size="sm" icon="check"
            disabled={busy || !making.name.trim() || !making.slug.trim() || (!making.self && !making.adminName.trim())}
            onClick={() =>
              run(async () => {
                const r = await API.createOrg(making.name.trim(), making.slug.trim().toLowerCase(),
                  making.self ? "" : making.adminName.trim(), "", "", making.self);
                /* You are in it now (0.637): the app learns of the new
                   space at once, the way adding yourself to one does. */
                if (making.self) {
                  const acc = API.loadAccount();
                  if (acc) {
                    const me2 = await API.whoAmI(acc.key).catch(() => null);
                    if (me2) API.saveAccount({ ...me2.user, key: acc.key });
                  }
                  window.location.reload();
                  return;
                }
                /* No key to show when you are its admin yourself (0.552). */
                setMade(r.key ? { name: r.org.name, admin: r.admin.displayName, key: r.key, slug: r.org.slug } : null);
                setMaking(null);
              }, `${making.name.trim()} created`)
            }
          >
            {busy ? "Saving…" : "Create"}
          </Button>
        }
      >
        <Notice kind="error">{error}</Notice>
        <Field label={<>Name <span className="req">required</span></>}>
          <input className="at-input" placeholder="Lingua Academy" value={making.name} autoFocus
            onChange={(e) => setMaking({ ...making, name: e.target.value })} />
        </Field>
        <Field label={<>Address <span className="req">required</span></>}>
          <AddressInput placeholder="lingua-academy" value={making.slug}
            onChange={(slug) => setMaking({ ...making, slug })} />
        </Field>
        <Help>An address can be changed later, and the old one keeps working. Once used, it is never given to another space.</Help>
        {/* You as its admin (0.552), so running a new space needs no second
            account. Others can be made its admins later, from the space. */}
        <RadioGroup
          name="new-space-admin"
          label="Its first space admin"
          value={making.self ? "me" : "new"}
          onChange={(v) => setMaking({ ...making, self: v === "me" })}
          options={[
            { value: "me", label: "I'll be this space's admin" },
            { value: "new", label: "Create a new admin account" },
          ]}
        />
        {!making.self && (
          <Field label={<>Their name <span className="req">required</span></>} lede="Their account is made in the new space, and you'll be shown their sign-in key to hand over.">
            <input className="at-input" placeholder="Their name" value={making.adminName}
              onChange={(e) => setMaking({ ...making, adminName: e.target.value })} />
          </Field>
        )}
      </Screen>
    );
  }

  if (open) return <SpaceScreen org={open} busy={busy} error={error} dialog={dialog}
    onBack={() => setOpenId(null)} run={run} ask={setConfirm} />;

  return (
    <>
      {dialog}
      <Notice kind="error">{error}</Notice>
      <div className="at-row" style={{ marginBottom: 14 }}>
        <Button variant="primary" icon="add"
          onClick={() => setMaking({ name: "", slug: "", adminName: "", self: true })}>
          New space
        </Button>
        <Button variant="ghost" icon="refresh" onClick={() => setRestoringAny(true)}>
          Restore a space from a file
        </Button>
      </div>
      {made && (
        <div className="at-sub">
          <CodeBox label={`Sign-in key for ${made.admin}, space admin of ${made.name}`} code={made.key} />
          <div className="at-row" style={{ marginTop: 0, marginBottom: 10 }}>
            <Button variant="ghost" size="sm" onClick={() => setMade(null)}>Done</Button>
          </div>
          <Help>
            Send it to them through something private, with the address manytongues.co/{made.slug}.
            You won't see it again, but you can issue another.
          </Help>
        </div>
      )}
      {/* The homepage's promise, and how much of it is taken (0.950). */}
      {orgs && (
        <Help>
          {firstOver
            ? "The first 100 teachers have signed up. They stay free forever, and the homepage no longer offers it."
            : `First 100 teachers: ${orgs.filter((o) => o.first).length} signed up so far. They stay free forever. A teacher counts once their email is confirmed.`}
        </Help>
      )}
      {/* The library's list, with its search (0.580). */}
      {orgs && (
        <ItemList
          noun="space"
          items={orgs}
          itemKey={(o) => o.id}
          match={(o, q) => `${o.name} ${o.slug}`.toLowerCase().includes(q)}
          empty="No spaces match."
          renderItem={(o) => (
          <Tile key={o.id}
            title={o.name}
            meta={`manytongues.co/${o.slug} · ${plural(o.people.length, "person")}`}
            onOpen={() => setOpenId(o.id)}
            /* Open goes into the space itself, as its admin sees it (0.552);
               the tile still opens its settings. */
            actions={o.archived ? null : (
              <Button size="sm" variant="ghost"
                onClick={(e: React.MouseEvent) => {
                  e.stopPropagation();
                  window.location.assign(`/${o.slug}?open=admin`);
                }}>
                Open
              </Button>
            )}
            footer={o.archived || o.first ? (
              <>
                {o.archived ? <TileNote>Closed</TileNote> : null}
                {o.first ? <TileNote live>Free forever: one of the first 100 teachers</TileNote> : null}
              </>
            ) : null}
          />
          )}
        />
      )}
    </>
  );
}

/*
 * A space's address as one line (0.560): the fixed part of it, then the
 * box the space's own part is typed in, so what is typed is read as the
 * whole address it makes.
 */
function AddressInput({ value, onChange, placeholder }: {
  value: string;
  onChange: (slug: string) => void;
  placeholder?: string;
}) {
  return (
    <label className="at-input at-addrinput">
      <span className="at-addrpre" aria-hidden="true">manytongues.co/</span>
      <input
        aria-label="Address, after manytongues.co/"
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value.toLowerCase().replace(/\s+/g, "-"))}
      />
    </label>
  );
}

/*
 * A space's name, logo and address, for whoever runs it (0.957). What its
 * people see: on its own sign-in page, and at the top of the You menu.
 * Nothing is sent until Save, the logo included.
 */
function SpaceFace({ space, busy, error, run, ask, onChanged }: {
  space: { id: string; name: string; slug: string; logo?: string };
  busy: boolean;
  error: string;
  run: (work: () => Promise<unknown>, said?: string) => Promise<boolean>;
  ask: (p: Pending) => void;
  onChanged: (org: API.OrgCard) => void;
}) {
  const saved = { name: space.name, slug: space.slug, logo: space.logo || "" };
  const [draft, setDraft] = useState<typeof saved | null>(null);
  const [picking, setPicking] = useState(false);
  const { src } = usePicture((draft || saved).logo);
  if (draft && picking) {
    return (
      <ImageScreen
        logo
        title="Logo"
        images={draft.logo ? [draft.logo] : []}
        onChange={(next) => setDraft({ ...draft, logo: next[next.length - 1] || "" })}
        onClose={() => setPicking(false)}
      />
    );
  }
  if (!draft) {
    return (
      <Section head title="Name, logo and address" lede="What people see when they sign in to this space.">
        <Tile
          title={src ? <span className="at-spaceline" style={{ padding: 0, color: "inherit" }}><img className="at-spacebadge" src={src} alt="" />{space.name}</span> : space.name}
          meta={`manytongues.co/${space.slug}`}
          onOpen={() => setDraft(saved)}
        />
      </Section>
    );
  }
  const name = draft.name.trim();
  const slug = draft.slug.trim().toLowerCase();
  const changed = name !== saved.name || slug !== saved.slug || draft.logo !== saved.logo;
  const save = async () => {
    let org: API.OrgCard | null = null;
    const ok = await run(async () => {
      org = (await API.updateOrg(space.id, {
        ...(name !== saved.name ? { name } : {}),
        ...(draft.logo !== saved.logo ? { logo: draft.logo } : {}),
        ...(slug !== saved.slug ? { slug } : {}),
      })).org;
      return true;
    }, "Saved");
    if (!ok) return;
    setDraft(null);
    if (org) onChanged(org);
  };
  return (
    <Screen
      title="Name, logo and address"
      onBack={() => (changed
        ? ask({
          title: "Discard your changes?",
          confirmLabel: "Discard",
          body: <p>What you changed hasn't been saved.</p>,
          action: async () => setDraft(null),
        })
        : setDraft(null))}
      backIcon="close"
      backLabel="Cancel"
      action={<Button variant="primary" size="sm" disabled={!changed || !name || busy} onClick={save}>Save</Button>}
    >
      <Notice kind="error">{error}</Notice>
      <Field label={<>Name<span className="at-reqstar" aria-hidden="true" /></>}>
        <input className="at-input" value={draft.name} maxLength={60} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
      </Field>
      <Field label="Logo" lede="Shown on the space's sign-in page and at the top of the You menu.">
        <div className="at-spaceline" style={{ padding: 0 }}>
          {src ? <img className="at-spacebadge" src={src} alt="The logo" /> : null}
          <Button size="sm" icon="image" onClick={() => setPicking(true)}>{draft.logo ? "Change the logo" : "Add a logo"}</Button>
        </div>
      </Field>
      <Field label="Address" lede="Links and addresses you have already shared keep working.">
        <AddressInput value={draft.slug} onChange={(next) => setDraft({ ...draft, slug: next })} />
      </Field>
    </Screen>
  );
}

/* One space, as the App admin manages it. */
function SpaceScreen({ org, busy, error, dialog, onBack, run, ask }: {
  org: API.OrgRow;
  busy: boolean;
  error: string;
  dialog: React.ReactNode;
  onBack: () => void;
  run: (work: () => Promise<unknown>, said?: string) => Promise<boolean>;
  ask: (p: Pending) => void;
}) {
  /* Read until Edit, as a deck is (0.559): the draft is what Edit opened
     with, and nothing reaches the server until Save. */
  type SpaceDraft = { name: string; slug: string };
  const [draft, setDraft] = useState<SpaceDraft | null>(null);
  const [picking, setPicking] = useState(false);
  const snack = useSnackbar();
  const editing = !!draft;
  const saved: SpaceDraft = { name: org.name, slug: org.slug };
  const shown = draft || saved;
  const edit = (change: Partial<SpaceDraft>) => setDraft((d) => ({ ...(d || saved), ...change }));
  const changed = !!draft && (draft.name.trim() !== org.name || draft.slug.trim() !== org.slug);
  if (picking) {
    return (
      <ImageScreen
        logo
        title={`${org.name}'s logo`}
        images={org.logo ? [org.logo] : []}
        onChange={(next) => run(() => API.updateOrg(org.id, { logo: next[next.length - 1] || "" }), "Logo saved")}
        onClose={() => setPicking(false)}
      />
    );
  }
  const admins = new Set(org.admins || []);
  return (
    /* Laid out like a deck's screen (0.559): read first, Edit and Save
       floating in the corner, the cross asking before anything is lost. */
    <Screen
      title={editing ? "Edit space" : "Space"}
      scrollKey={org.id}
      className="cardform"
      onBack={
        editing
          ? () => (changed
            ? ask({
              title: "Discard your changes?",
              confirmLabel: "Discard",
              body: <p>What you changed about {org.name} hasn't been saved.</p>,
              action: async () => setDraft(null),
            })
            : setDraft(null))
          : onBack
      }
      backIcon={editing ? "close" : "back"}
      backLabel={editing ? "Cancel" : "Back"}
      fab={
        editing
          ? {
            icon: "save",
            label: "Save",
            off: !changed || !shown.name.trim(),
            busy,
            onClick: async () => {
              if (busy || !draft) return;
              if (!changed) return snack("No changes to save.");
              if (!draft.name.trim()) return snack("Some required fields are missing. They're marked with *.", "warn");
              const ok = await run(() => API.updateOrg(org.id, {
                name: draft.name.trim(),
                ...(draft.slug.trim() !== org.slug ? { slug: draft.slug.trim().toLowerCase() } : {}),
              }), "Saved");
              if (ok) setDraft(null);
            },
          }
          : { icon: "edit", label: "Edit", onClick: () => setDraft(saved) }
      }
    >
      {dialog}
      <Notice kind="error">{error}</Notice>
      {org.archived ? <Notice kind="warn">This space is closed. Its people can't sign in.</Notice> : null}
      {/* The space's own facts, headed the way a deck heads "This deck".
          Read, they are the edit's own controls held still. */}
      <div className="at-formblock">
        <div className="at-formhead">
          <span className="at-formnum">About this space</span>
        </div>
        <fieldset className="at-cardlock" disabled={!editing}>
          <Field label={<>Name<span className="at-reqstar" aria-hidden="true" /></>}>
            <input className="at-input" value={shown.name} onChange={(e) => edit({ name: e.target.value })} />
          </Field>
          <Field label="Address">
            {editing ? (
              <AddressInput value={shown.slug} onChange={(slug) => edit({ slug })} />
            ) : (
              <p className="at-readvalue">manytongues.co/{shown.slug}</p>
            )}
            {org.formerSlugs.length ? (
              <Help>Still answers to {org.formerSlugs.map((x) => `/${x}`).join(", ")}</Help>
            ) : null}
          </Field>
          <Field label="Logo" lede="Shown on the space's sign-in page and at the top of the You menu.">
            {editing ? (
              <Button size="sm" icon="image" onClick={() => setPicking(true)}>{org.logo ? "Change the logo" : "Add a logo"}</Button>
            ) : (
              <p className="at-readvalue">{org.logo ? "Set" : "None"}</p>
            )}
          </Field>
        </fieldset>
      </div>
      {/* What the space's teachers may make (0.683): personal sets are off
          until the App admin switches them on here, and hidden while off
          (0.684). */}
      <Section title="Features">
        <Field label="Personal sets" lede="Pictures each student answers a question about once, then practises with their own word. While off, they're hidden from this space's teachers and students; switched back on, they return as they were, with every student's answers.">
          <RadioGroup
            name={`space-sets-${org.id}`}
            label="Personal sets"
            quiet
            value={org.sets ? "on" : "off"}
            options={[{ value: "off", label: "Off" }, { value: "on", label: "On" }]}
            onChange={(v) => {
              if (busy || (v === "on") === !!org.sets) return;
              void run(() => API.updateOrg(org.id, { sets: v === "on" }), v === "on" ? "Personal sets switched on" : "Personal sets switched off");
            }}
          />
        </Field>
        {/* On unless switched off (0.858); off, holding the Quality tab is
            no different from tapping it. */}
        <Field label="Improve" lede="Teachers press and hold a module's Quality tab to get a text for an LLM, then bring back the cards it writes. While off, holding the tab does nothing.">
          <RadioGroup
            name={`space-improve-${org.id}`}
            label="Improve"
            quiet
            value={org.improve === false ? "off" : "on"}
            options={[{ value: "off", label: "Off" }, { value: "on", label: "On" }]}
            onChange={(v) => {
              if (busy || (v === "on") === (org.improve !== false)) return;
              void run(() => API.updateOrg(org.id, { improve: v === "on" }), v === "on" ? "Improve switched on" : "Improve switched off");
            }}
          />
        </Field>
      </Section>
      {org.first ? <Help>One of the first 100 teachers, so this space stays free forever.</Help> : null}
      <Section title="Storage limit" lede="For its pictures, recordings and songs. When it is reached, nothing is deleted, but no more can be added.">
        <div className="at-mb3"><SpaceStorage key={`${org.id} ${org.limit}`} org={org.id} /></div>
        <RadioGroup
          name={`space-limit-${org.id}`}
          label="Storage limit"
          quiet
          value={String(Math.round((org.limit || 0) / (1024 * 1024)))}
          options={[...new Set([0, 50, 200, 500, 2048, Math.round((org.limit || 0) / (1024 * 1024))])]
            .map((mb) => ({ value: String(mb), label: mb ? limitWords(mb * 1024 * 1024) : "None" }))}
          onChange={(v) => {
            if (busy || Number(v) === Math.round((org.limit || 0) / (1024 * 1024))) return;
            void run(() => API.updateOrg(org.id, { limitMb: Number(v) }), Number(v) ? `Limit set to ${limitWords(Number(v) * 1024 * 1024)}` : "No limit");
          }}
        />
      </Section>
      <Section title="Invite people">
      <CodeBox long label="Invitation link" hint="Anyone with it can make an account in this space."
        code={`${window.location.origin}/${org.slug}?join=${org.inviteCode}`} />
      </Section>
      <Section title="Space admins" lede="They run this space: its courses, its people, its reports.">
        {org.people.length === 0 ? <Help>Nobody is in this space yet.</Help> : null}
        {org.people.map((p) => (
          <Tile key={p.handle}
            title={p.displayName}
            meta={admins.has(p.handle) ? "Space admin" : p.handle}
            actions={
              admins.has(p.handle) ? (
                <Button variant="ghost" size="sm" disabled={busy}
                  onClick={() => run(() => API.orgAdmins(org.id, { remove: p.handle }), `${p.displayName} is no longer a space admin`)}>
                  Remove as admin
                </Button>
              ) : (
                <Button variant="ghost" size="sm" disabled={busy}
                  onClick={() => run(() => API.orgAdmins(org.id, { add: p.handle }), `${p.displayName} is now a space admin`)}>
                  Make space admin
                </Button>
              )
            }
          />
        ))}
      </Section>
      <SpaceExtras org={org} />
      {/* Main closes and goes like any other space (0.560); the server
          refuses the one your own account is in. */}
      <Section title="Closing">
          <div className="at-row">
            {org.archived ? (
              <Button disabled={busy} onClick={() => run(() => API.archiveOrg(org.id, false), `${org.name} reopened`)}>
                Reopen the space
              </Button>
            ) : (
              <Button disabled={busy}
                onClick={() => ask({
                  title: `Close ${org.name}?`,
                  confirmLabel: "Close the space",
                  body: <p>Its people won't be able to sign in until you reopen it. Nothing is deleted.</p>,
                  action: () => API.archiveOrg(org.id, true),
                })}>
                Close the space
              </Button>
            )}
            <Button variant="danger" disabled={busy}
              onClick={() => ask({
                title: `Delete ${org.name} for good?`,
                confirmLabel: "Delete the space",
                confirmWord: org.name,
                closeAfter: true,
                body: (
                  <>
                    <p>
                      Every account in it ({plural(org.people.length, "person")}), with their practice history, and every
                      course, module and card in it are deleted. Its address becomes free again.
                    </p>
                    <p>This can't be undone.</p>
                  </>
                ),
                action: () => API.deleteOrg(org.id, org.name),
              })}>
              Delete the space
            </Button>
          </div>
        </Section>
    </Screen>
  );
}

/*
 * The space's invitation link, at the top of People (0.544, 37a): to copy
 * and send, and to replace when it has gone somewhere it shouldn't.
 */
function InviteLink({ invite, busy, onReplace }: {
  invite: { code: string; slug: string; name: string };
  busy: boolean;
  onReplace: () => void;
}) {
  /* The join codes' own box (0.549), laid out for something as long as a link. */
  return (
    <CodeBox
      long
      label="Invitation link"
      hint={`Anyone with it can make an account in ${invite.name}. You then give them a role.`}
      code={`${window.location.origin}/${invite.slug}?join=${invite.code}`}
      busy={busy}
      onNew={onReplace}
    />
  );
}

const FORMER_WHY: Record<string, string> = {
  left: "Left",
  removed: "Removed",
  "deleted-self": "Deleted their account",
  "deleted-by-admin": "Deleted by the app admin",
};

/*
 * Former members (0.544; 25a, 30c, 67a, 31a): who left, was removed or was
 * deleted, with what can still be done — reactivate a suspended account,
 * hand someone's material to a teacher who is still here, and delete them
 * for good (0.552): their account, everything they made here, and the entry.
 */
function FormerMembers({ former, people, busy, ask }: {
  former: import("./types.ts").FormerMember[];
  people: { handle: string; displayName: string }[];
  busy: boolean;
  ask: (p: Pending) => void;
}) {
  const [handingFrom, setHandingFrom] = useState<string | null>(null);
  const [heir, setHeir] = useState("");
  return (
    <Section head title="Former members" lede="People who left, were removed or were deleted.">
      <ItemList
        noun="former member"
        items={former.slice().reverse()}
        itemKey={(r) => r.handle}
        match={(r, q) => `${r.displayName} ${r.handle}`.toLowerCase().includes(q)}
        empty="Nobody matches."
        renderItem={(r) => {
        const suspended = r.why === "left" || r.why === "removed";
        /* Folded like every list of people (0.640); no key or link here. */
        return (
          <PersonFold key={r.handle}
            title={r.displayName}
            meta={`${FORMER_WHY[r.why] || r.why} · ${shortDate(r.left)} · joined ${shortDate(r.joined)}${
              r.courses.length ? ` · was in ${r.courses.map((c) => c.title).join(", ")}` : ""}`}
          >
            <div className="at-row at-mt3">
                {suspended && (
                  <Button size="sm" disabled={busy}
                    onClick={() => ask({
                      title: `Reactivate ${r.displayName}?`,
                      confirmLabel: "Reactivate",
                      body: <p>They can sign in again and are put back on the courses they were in.</p>,
                      action: () => API.reactivateUser(r.handle),
                    })}>
                    Reactivate
                  </Button>
                )}
                <Button variant="ghost" size="sm" disabled={busy}
                  onClick={() => {
                    setHeir("");
                    setHandingFrom(r.handle);
                  }}>
                  Hand their material to…
                </Button>
                {/* Only for someone whose account is already gone (0.578):
                    an account is deleted only from Super admin → People,
                    never from here. This clears the entry and what of
                    theirs is left in the space. */}
                {!suspended && (
                  <IconButton icon="delete" label="Delete permanently" danger
                    onClick={() => ask({
                      title: `Delete ${r.displayName} permanently?`,
                      confirmLabel: "Delete permanently",
                      body: (
                        <p>
                          Their account is already gone. This takes them off this list, and deletes any
                          decks and cards of theirs still in this space. There is no undoing this.
                        </p>
                      ),
                      action: () => API.purgeFormer(r.handle),
                    })} />
                )}
            </div>
          </PersonFold>
        );
      }}
      />
      {handingFrom ? (
        <ConfirmModal
          title="Hand their material to…"
          confirmLabel="Hand it over"
          danger={false}
          busy={busy || !heir}
          body={
            <RadioGroup
              name="hand-over"
              label="Who should own their modules and cards now"
              value={heir}
              onChange={setHeir}
              options={people.map((p) => ({ value: p.handle, label: p.displayName }))}
            />
          }
          onCancel={() => setHandingFrom(null)}
          onConfirm={() => {
            const from = handingFrom;
            setHandingFrom(null);
            ask({
              title: "Hand it over?",
              confirmLabel: "Hand it over",
              danger: false,
              body: <p>Every module and card they made for the space becomes theirs to look after. Their numbers stay theirs.</p>,
              action: () => API.handOver(from, heir),
            } as Pending);
          }}
        />
      ) : null}
    </Section>
  );
}

/* Deleting what somebody else made (0.544, 94a): said first, in so many words. */
function OthersWork({ name, what }: { name?: string; what: ModuleKind | "card" }) {
  return (
    <Notice kind="warn">
      {name ? `${name} made this ${what}.` : `Someone else made this ${what}.`} Deleting it removes it from
      every course it's in, for every student. This can't be undone.
    </Notice>
  );
}


/*
 * How full a space is (0.932), and what takes the room.
 */
function StorageMeter({ storage }: { storage: API.SpaceStorage }) {
  const { limit, used, by } = storage;
  const part = limit ? Math.min(1, used / limit) : 0;
  const rows: [string, number][] = [["Pictures", by.pictures], ["Recordings", by.recordings], ["Songs", by.songs], ["Not on a card yet", by.waiting]];
  return (
    <>
      {limit ? (
        <div className="at-progress" role="meter" aria-label="Storage used" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(part * 100)}>
          <i style={{ width: `${part * 100}%` }} />
        </div>
      ) : null}
      <p className="at-readvalue">{limit ? `${sizeWords(used)} of ${limitWords(limit)} used` : `${sizeWords(used)} used, no limit`}</p>
      <Help>{rows.filter(([, n]) => n > 0).map(([label, n]) => `${label}: ${sizeWords(n)}`).join(" · ") || "Pictures, recordings and songs take the room. Words take none."}</Help>
      {part >= 0.8 ? (
        <div className="at-mt3"><Notice kind="warn">
          {part >= 1 ? "This space is full." : "This space is nearly full."} When it is, everything in it goes on working, but
          no picture, recording or song can be added. Taking some off cards makes room.
        </Notice></div>
      ) : null}
    </>
  );
}

/* The same, asked for and read: for the space being worked in, or for any
   other by its id, which the App admin may (0.954). */
function SpaceStorage({ org }: { org?: string }) {
  const [storage, setStorage] = useState<API.SpaceStorage | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let live = true;
    API.spaceStorage(org).then((r) => live && setStorage(r.storage), () => live && setFailed(true));
    return () => {
      live = false;
    };
  }, [org]);
  if (failed) return <Help>Couldn't check how much is used.</Help>;
  return storage ? <StorageMeter storage={storage} /> : <Help>Checking how much is used…</Help>;
}

/*
 * Deleting a space, for whoever runs it (0.932). The App admin does it on
 * the space's own screen.
 */
function OwnSpace({ invite, ask, onDeleted }: {
  invite: { id: string; name: string };
  ask: (p: Pending) => void;
  onDeleted: () => void | Promise<void>;
}) {
  return (
    <Section head title="Delete this space">
      <Help>To keep your cards first, select them under Material and choose Export.</Help>
      <div className="at-row at-mt3"><Button
        variant="danger"
        onClick={() => ask({
          title: `Delete ${invite.name} for good?`,
          confirmLabel: "Delete the space",
          confirmWord: invite.name,
          closeAfter: true,
          body: (
            <>
              <p>
                Every course, module and card in it is deleted, and so is every account that is only in this space,
                yours included, with its practice history.
              </p>
              <p>This can't be undone.</p>
            </>
          ),
          action: async () => {
            await API.deleteOrg(invite.id, invite.name);
            await onDeleted();
          },
        })}
      >
        Delete this space
      </Button></div>
    </Section>
  );
}

/*
 * A space's storage figures, its backup and its restore (0.546; 60a, 63a;
 * 0.583, docs/PLAN-space-backup.md): how much it holds, and the whole of it
 * in one file — its people, courses, modules, cards, recordings and pictures,
 * its members' My space here, and every member's practice — with the same
 * choice of parts as the site's backup. Put back through the same engine as
 * the site's, which never overwrites.
 */
function SpaceExtras({ org }: { org: API.OrgRow }) {
  const [usage, setUsage] = useState<API.OrgUsage | null>(null);
  const [flow, setFlow] = useState<"download" | "restore" | null>(null);
  const [said, setSaid] = useState("");
  useEffect(() => {
    let live = true;
    API.orgUsage(org.id).then((r) => live && setUsage(r.usage), () => {});
    return () => {
      live = false;
    };
  }, [org.id]);
  const megabytes = usage ? (usage.bytes / (1024 * 1024)).toFixed(1) : "";
  return (
    <Section title="Storage and backup">
      {usage ? (
        <Help>
          {plural(usage.people, "person")}, {plural(usage.courses, "course")}, {plural(usage.decks, "deck")},{" "}
          {plural(usage.cards, "card")}, including everyone's My space here; {plural(usage.recordings, "recording")} and{" "}
          {plural(usage.pictures, "picture")}, about {megabytes} MB. A recording used by two spaces counts in both.
        </Help>
      ) : null}
      <div className="at-row">
        <Button size="sm" icon="download" onClick={() => setFlow("download")}>
          Back up this space
        </Button>
        <Button size="sm" variant="ghost" icon="refresh" onClick={() => setFlow("restore")}>
          Restore this space from a file
        </Button>
      </div>
      {said ? <Help>{said}</Help> : null}
      {flow && (
        <BackupFlow
          mode={flow}
          door={{ kind: "space", space: org.id, name: org.name }}
          source={() => API.exportOrgManifest(org.id)}
          stem={`space-${org.slug}`}
          onClose={() => setFlow(null)}
          onFinished={(p) =>
            setSaid(p.state === "done" ? `Saved a backup of ${org.name}. ${p.note || ""}` : p.note || "")
          }
        />
      )}
    </Section>
  );
}

/*
 * Super admin · People (0.547; 6b, 7b): everyone in every space, under each
 * space's name, with one search over all of them. A new key, suspending,
 * reactivating and deleting work wherever the person is: each call is sent
 * as from their space.
 */
type Person = User & { org: string; orgs?: string[]; suspendedIn?: Record<string, unknown>; suspendedApp?: unknown; linkSlug?: string };

function EveryonePeople({ me, find = "" }: { me: string; find?: string }) {
  const [data, setData] = useState<{
    orgs: API.SuperOrg[];
    /* Every space each person is in, and their suspension in each
       (memberships); `org` alone from an older server. */
    people: Person[];
  } | null>(null);
  /* Adding an existing person to a space (memberships): who, and where. */
  const [adding, setAdding] = useState<User | null>(null);
  const [addTo, setAddTo] = useState("");
  const [q, setQ] = useState(find);
  /* See useRun and useConfirm: a yes runs, then the list is read again. */
  const { run, busy, setBusy, error, setError } = useRun({ refresh: () => load() });
  const { setConfirm, modal: confirmModal } = useConfirm(run, { busy });
  const [newKey, setNewKey] = useState<{ name: string; handle?: string; key: string } | null>(null);
  /* Everyone once, or under each of their spaces (0.578). */
  const [view, setView] = useState<"all" | "spaces">("all");
  /* Taking one space away from someone (0.578): who, and which. */
  const [removing, setRemoving] = useState<Person | null>(null);
  const [removeFrom, setRemoveFrom] = useState("");
  const loadReach = useReach();
  /* Adding someone, and taking a space away: the second is redone only
     when Retry is pressed (0.636). */
  const addReach = useReach();
  const removeReach = useReach({ auto: false });
  const load = useCallback(function loadPeople(): Promise<void> {
    return API.everyone().then(
      (r) => {
        loadReach.ok();
        setData(r);
      },
      (e) => setError(loadReach.caught(e, loadPeople) ? LOAD_UNREACHED : API.explain(e)),
    );
  }, [setError, loadReach]);
  useEffect(() => {
    load();
  }, [load]);
  const needle = q.trim().toLowerCase();
  const match = (u: User) => !needle || `${u.displayName} ${u.handle}`.toLowerCase().includes(needle);
  /* Why someone is not using a space (memberships, 0.578): "suspended",
     "removed", "left", or "" when they are. */
  const whyIn = (u: Person, org: string): string => {
    const was: any = u.suspendedIn ? u.suspendedIn[org] : u.org === org ? u.suspended : null;
    return was ? String(was.why || "suspended") : "";
  };
  const spacesOf = (u: Person) => u.orgs || (u.org ? [u.org] : []);
  const gone = (u: Person, org: string) => {
    const why = whyIn(u, org);
    return why === "removed" || why === "left";
  };
  /* One person, folded (0.640): opened, their new key if one was just
     made, a student's sign-in link, and the actions. */
  const fold = (u: Person, meta: string, o: API.SuperOrg | null) => (
    <PersonFold key={u.handle} title={u.displayName} meta={meta} open={!!newKey && newKey.handle === u.handle}>
      {newKey && newKey.handle === u.handle ? <NewKeyNote made={newKey} onDone={() => setNewKey(null)} /> : null}
      <PersonLink name={u.displayName} slug={u.linkSlug} code={u.linkKey} />
      <div className="at-row at-mt3">{actionsFor(u, o)}</div>
    </PersonFold>
  );
  /* The same actions in both views; `o` is the space a row is under, or
     null in All. */
  const actionsFor = (u: Person, o: API.SuperOrg | null) => {
    const keyOrg = o ? o.id : spacesOf(u)[0];
    const hereWhy = o ? whyIn(u, o.id) : "";
    const others = u.handle !== me && !u.admin;
    const removable = spacesOf(u).filter((id) => !gone(u, id));
    const theirSpaces = spacesOf(u).map((id) => (data && data.orgs.find((x) => x.id === id)) || null).filter(Boolean) as API.SuperOrg[];
    return (
      <>
        <PersonActions
          person={u}
          org={o}
          keyOrg={keyOrg}
          mayKey
          /* Under a space, its own actions; in All, taking a space away
             asks which, below. */
          mayAct={others && !!o}
          suspendable={!u.suspendedApp}
          suspendedHere={!!o && (hereWhy === "suspended" || gone(u, o.id))}
          removable={!!o && !gone(u, o.id)}
          onConfirm={setConfirm}
          onNewKey={setNewKey}
        />
        {/* Yourself too, as the super admin (0.575). */}
        {(!u.admin || u.handle === me) && data && data.orgs.some((x) => !x.archived && !spacesOf(u).includes(x.id)) && (
          <IconButton icon="add" label="Add to a space" onClick={() => {
            setAddTo("");
            setAdding(u);
          }} />
        )}
        {others && !o && removable.length > 0 && (
          <IconButton icon="close" label="Remove from a space" onClick={() => {
            setRemoveFrom(removable.length === 1 ? removable[0] : "");
            setRemoving(u);
          }} />
        )}
        {/* Across the whole app (0.578): yours alone, to lift too. */}
        {others && (u.suspendedApp ? (
          <IconButton icon="unlock" label="Lift the suspension everywhere" onClick={() => setConfirm({
            title: `Lift ${u.displayName}'s suspension?`,
            confirmLabel: "Lift it",
            body: <p>They can sign in again and are put back on the courses they were on, in every space.</p>,
            action: () => API.liftApp(u.handle),
          })} />
        ) : (
          <IconButton icon="block" label="Suspend everywhere" onClick={() => setConfirm({
            title: `Suspend ${u.displayName} everywhere?`,
            confirmLabel: "Suspend everywhere",
            body: (
              <p>
                They can't sign in anywhere, and come off every course in every space. Each space
                shows them as suspended by the super admin, and only you can lift it. Nothing is
                deleted.
              </p>
            ),
            action: () => API.suspendApp(u.handle),
          })} />
        ))}
        {u.handle !== me && (
          <IconButton icon="delete" label="Delete person" danger onClick={() => setConfirm({
            title: `Delete ${u.displayName}?`,
            confirmLabel: "Delete for good",
            confirmWord: u.handle,
            body: (
              <p>
                {theirSpaces.length
                  ? `${u.displayName} is in ${theirSpaces.map((x) => x.name).join(", ")}. Their account goes from ${theirSpaces.length === 1 ? "it" : "all of them"}: `
                  : "Their account goes: "}
                key, My space, practice history and course places. What they made for a space stays
                there, under their name. There is no undoing this.
              </p>
            ),
            action: () => API.deleteUser(u.handle, keyOrg),
          })} />
        )}
      </>
    );
  };
  return (
    <>
      {confirmModal}
      {adding && data && (() => {
        const theirs = (data.people.find((p) => p.handle === adding.handle) || {}) as { orgs?: string[]; org?: string };
        const inNow = theirs.orgs || (theirs.org ? [theirs.org] : []);
        const open = data.orgs.filter((o) => !o.archived && !inNow.includes(o.id));
        return (
          <ConfirmModal
            title={`Add ${adding.displayName} to a space`}
            confirmLabel="Add"
            busy={busy}
            body={
              <>
                <p>Their own key opens it too. No new key is made.</p>
                <RadioGroup
                  name="add-to-space"
                  label="Space"
                  value={addTo}
                  options={open.map((o) => ({ value: o.id, label: o.name }))}
                  onChange={setAddTo}
                />
              </>
            }
            onCancel={() => setAdding(null)}
            onConfirm={async function addIt() {
              if (!addTo) return;
              setBusy(true);
              try {
                await API.addMember(adding.handle, addTo);
                addReach.ok();
                /* Yourself (0.575): the app learns of the new space at
                   once, and starts again if it changes where you are. */
                if (adding.handle === me) {
                  const acc = API.loadAccount();
                  if (acc) {
                    const r = await API.whoAmI(acc.key).catch(() => null);
                    if (r) API.saveAccount({ ...r.user, key: acc.key });
                  }
                  window.location.reload();
                  return;
                }
                setAdding(null);
                await load();
              } catch (e) {
                if (!addReach.caught(e, addIt)) setError(API.explain(e));
              } finally {
                setBusy(false);
              }
            }}
          />
        );
      })()}
      {removing && data && (() => {
        const theirs = spacesOf(removing).filter((id) => !gone(removing, id));
        const open = data.orgs.filter((o) => theirs.includes(o.id));
        return (
          <ConfirmModal
            title={`Remove ${removing.displayName} from a space`}
            confirmLabel="Remove"
            busy={busy}
            body={
              <>
                <p>
                  They come off that space's courses and People list, and move to its Former members.
                  Their account and their other spaces stay.
                </p>
                <RadioGroup
                  name="remove-from-space"
                  label="Space"
                  value={removeFrom}
                  options={open.map((o) => ({ value: o.id, label: o.name }))}
                  onChange={setRemoveFrom}
                />
              </>
            }
            onCancel={() => setRemoving(null)}
            onConfirm={async function removeIt() {
              if (!removeFrom) return;
              setBusy(true);
              try {
                await API.removeFromSpace(removing.handle, removeFrom);
                removeReach.ok();
                setRemoving(null);
                await load();
              } catch (e) {
                if (!removeReach.caught(e, removeIt)) setError(API.explain(e));
              } finally {
                setBusy(false);
              }
            }}
          />
        );
      })()}
      <Notice kind="error">{error}</Notice>
      {/* Everyone once, or under each space they are in (0.578). */}
      <Tabs
        tabs={[["all", "All", "person"], ["spaces", "By space", "layers"]]}
        value={view}
        onChange={(v: string) => setView(v === "spaces" ? "spaces" : "all")}
        label="Everyone or by space"
      />
      <SearchBox placeholder="Search everyone, in every space" aria-label="Search everyone, in every space"
        value={q} onChange={setQ} style={{ marginBottom: 14 }} />
      <TabPanels value={view} render={(view) => (<>
      {data && view === "all" && (() => {
        const everyone = data.people.filter(match).slice().sort((a, b) => a.displayName.localeCompare(b.displayName));
        return (
          <div className="at-everyone" data-el="everyone-all">
            <ItemList
              noun="person"
              plural="people"
              items={everyone}
              itemKey={(u) => u.handle}
              query={q}
              match={(u, nq) => `${u.displayName} ${u.handle}`.toLowerCase().includes(nq)}
              empty="Nobody matches."
              renderItem={(u) => {
              const names = spacesOf(u).map((id) => {
                const o = data.orgs.find((x) => x.id === id);
                const why = whyIn(u, id);
                return `${o ? o.name : id}${why === "suspended" ? " (suspended)" : why === "removed" ? " (removed)" : why === "left" ? " (left)" : ""}`;
              });
              return fold(
                u,
                `${u.handle}${u.admin ? " · App admin" : ""}${u.suspendedApp ? " · Suspended everywhere" : ""} · ${names.join(", ") || "In no space"}`,
                null,
              );
              }}
            />
          </div>
        );
      })()}
      {/* Each space a part of its own, headed the way Settings and
          Progress head theirs (0.552). Someone in several spaces is under
          each. */}
      {data && view === "spaces" && (
      <div className="at-ruled at-everyone" data-el="everyone-spaces">
      {data.orgs.map((o) => {
        const here = data.people.filter((u) => spacesOf(u).includes(o.id) && match(u));
        if (!here.length) return null;
        return (
          <Section head key={o.id} title={o.name} lede={`manytongues.co/${o.slug}`}>
            <ItemList
              noun="person"
              plural="people"
              items={here}
              itemKey={(u) => u.handle}
              query={q}
              match={(u, nq) => `${u.displayName} ${u.handle}`.toLowerCase().includes(nq)}
              renderItem={(u) => {
              const why = whyIn(u, o.id);
              return fold(
                u,
                `${u.handle}${u.admin ? " · App admin" : o.admins.includes(u.handle) ? " · Space admin" : ""}${
                  u.suspendedApp ? " · Suspended everywhere" : why === "suspended" ? " · Suspended" : why === "removed" ? " · Removed" : why === "left" ? " · Left" : ""}`,
                o,
              );
              }}
            />
          </Section>
        );
      })}
      </div>
      )}
      </>)} />
    </>
  );
}

/*
 * Super admin · Reports (0.547; 1c, 8b): learners' reports from every
 * space, each with its space, to read and dismiss. A card is fixed from
 * inside its space.
 */
function EveryReport({ languages }: { languages: Record<string, any> }) {
  /* Ticked reports, per space (0.580: the same list Admin's Reports tab is). */
  const [picked, setPicked] = useState<Record<string, Set<string>>>({});
  const [clearing, setClearing] = useState<{ ids: string[]; org: string } | null>(null);
  /* Ticked feedback, and feedback waiting on "Clear?" (0.646). */
  const [pickedFeedback, setPickedFeedback] = useState<Set<string>>(new Set());
  const [clearingFeedback, setClearingFeedback] = useState<string[] | null>(null);
  const copyReports = useCopyReports();
  const [data, setData] = useState<{ orgs: API.SuperOrg[]; flags: (Flag & { org: string })[]; feedback?: Feedback[] } | null>(null);
  const [error, setError] = useState("");
  /* Card reports or feedback about the app (0.552), and whichever was
     looked at last opens next time. */
  const [kind, setKindState] = useState<"cards" | "feedback">(() => {
    try {
      return localStorage.getItem(REPORTS_KIND_KEY) === "feedback" ? "feedback" : "cards";
    } catch (e) {
      return "cards";
    }
  });
  const setKind = (next: "cards" | "feedback") => {
    setKindState(next);
    try {
      localStorage.setItem(REPORTS_KIND_KEY, next);
    } catch (e) {
      /* private browsing: it opens on card reports next time */
    }
  };
  const loadReach = useReach();
  const dismissReach = useReach();
  const load = useCallback(function loadReports(): Promise<void> {
    return API.allReports().then(
      (r) => {
        loadReach.ok();
        setError("");
        setData(r);
      },
      (e) => setError(loadReach.caught(e, loadReports) ? LOAD_UNREACHED : API.explain(e)),
    );
  }, [loadReach]);
  useEffect(() => {
    load();
  }, [load]);
  if (!data) return <Notice kind="error">{error}</Notice>;
  const nameOf = (id: string) => (data.orgs.find((o) => o.id === id) || { name: id }).name;
  const flags = data.flags.slice().sort((a, b) => (b.at || 0) - (a.at || 0));
  const feedback = (data.feedback || []).slice().sort((a, b) => (b.at || 0) - (a.at || 0));
  const copyFeedback = (chosen: Feedback[]) => {
    void copyReports(
      "feedback",
      chosen,
      (numbers) =>
        feedbackToText(chosen, {
          at: Date.now(),
          release: APP_BUILD,
          shots: numbers,
          names: { kind: feedbackTitle, space: nameOf, when: dateTime },
        }),
      chosen.length === 1 ? "Feedback copied" : `${chosen.length} pieces of feedback copied`,
    );
  };
  const dismiss = async (work: () => Promise<unknown>): Promise<void> => {
    try {
      await work();
      dismissReach.ok();
      await load();
    } catch (e) {
      if (!dismissReach.caught(e, () => dismiss(work))) setError(API.explain(e));
    }
  };
  return (
    <>
      {/* Tabs, like People's All and By space one tab over (0.685, 2a). */}
      <Tabs
        label="Which reports"
        tabs={[["cards", "Card reports", "flag"], ["feedback", "Feedback", "feedback"]]}
        value={kind}
        onChange={(k) => setKind(k === "feedback" ? "feedback" : "cards")}
      />
      <Notice kind="error">{error}</Notice>
      <TabPanels value={kind} render={(kind) => (<>
      {kind === "cards" ? (
        <>
          {!flags.length ? <Help>No reports in any space.</Help> : null}
          {/* Each space's under its name, in the list Admin uses. */}
          {[...new Set(flags.map((f) => f.org))].map((org) => {
            const here = flags.filter((f) => f.org === org);
            return (
              <Section key={org} title={nameOf(org)} count={here.length}>
                <ReportList
                  flags={here}
                  languages={languages}
                  selected={picked[org] || new Set()}
                  onSelectedChange={(next) => setPicked((was) => ({ ...was, [org]: next }))}
                  onCopy={(chosen) => {
                    void copyReports(
                      "flag",
                      chosen,
                      (numbers) =>
                        flagsToText(chosen, {
                          at: Date.now(),
                          release: APP_BUILD,
                          cards: {},
                          shots: numbers,
                          names: {
                            kind: flagTitle,
                            exercise: (language, type) => exerciseLabel(languages, language, type),
                            course: () => "",
                            deck: () => "",
                            when: dateTime,
                          },
                        }),
                      `${plural(chosen.length, "report")} copied`,
                    );
                  }}
                  onClear={(ids) => setClearing({ ids, org })}
                />
              </Section>
            );
          })}
          {clearing && (
            <ConfirmModal
              title={`Clear ${plural(clearing.ids.length, "report")}?`}
              confirmLabel="Clear"
              body={<p>They go for good. Nothing about the cards changes.</p>}
              onCancel={() => setClearing(null)}
              onConfirm={async () => {
                const { ids, org } = clearing;
                setClearing(null);
                setPicked((was) => ({ ...was, [org]: new Set() }));
                await dismiss(() => API.deleteFlagsIn(ids, org));
              }}
            />
          )}
        </>
      ) : (
        <>
          {!feedback.length ? <Help>No feedback from any space.</Help> : null}
          {/* The same list card reports are (0.646): Copy all in the
              toolbar, select for Copy and Clear on what is ticked, and
              Copy and Clear on each. */}
          {feedback.length ? (
            <ItemList
              noun="message"
              items={feedback}
              itemKey={(f) => f.id}
              size="large"
              match={(f, q) =>
                `${feedbackTitle(f.kind)} ${f.handleName || f.handle} ${nameOf(f.org)} ${f.screen || ""} ${f.note || ""}`
                  .toLowerCase()
                  .includes(q)
              }
              empty="Nothing matches."
              tools={
                <Button size="sm" icon="copy" onClick={() => copyFeedback(feedback)}>
                  {`Copy all ${plural(feedback.length, "message")}`}
                </Button>
              }
              selected={pickedFeedback}
              onSelectedChange={setPickedFeedback}
              bulkActions={[
                {
                  label: "Copy",
                  icon: "copy",
                  /* In the order on screen, as card reports are. */
                  onClick: (ids) => copyFeedback(feedback.filter((f) => ids.includes(f.id))),
                },
                {
                  label: "Clear",
                  icon: "delete",
                  danger: true,
                  onClick: (ids) => setClearingFeedback(ids),
                },
              ]}
              renderItem={(f) => {
                const gist = gistOf(f.note);
                const said = String(f.note || "").trim();
                const rest = said && said !== gist ? f.note : "";
                return (
                  <Tile key={f.id}
                    title={
                      <>
                        {feedbackTitle(f.kind)}
                        {gist && <span className="at-flagsaid">: {gist}</span>}
                      </>
                    }
                    meta={`Submitted by ${f.handleName || f.handle} · ${nameOf(f.org)} · ${dateTime(f.at)}${f.screen ? ` · on ${f.screen}` : ""}`}
                    actions={
                      <>
                        {f.email ? (
                          <a className="at-linkbtn" onClick={(e) => e.stopPropagation()}
                            href={`mailto:${f.email}?subject=${encodeURIComponent("Your ManyTongues feedback")}&body=${encodeURIComponent(`\n\nYou wrote:\n${f.note || ""}`)}`}>
                            Reply
                          </a>
                        ) : null}
                        <IconButton
                          icon="copy"
                          label="Copy this message"
                          onClick={(e: React.MouseEvent) => {
                            e.stopPropagation();
                            copyFeedback([f]);
                          }}
                        />
                        <IconButton
                          icon="delete"
                          label="Clear this message"
                          danger
                          onClick={(e: React.MouseEvent) => {
                            e.stopPropagation();
                            setClearingFeedback([f.id]);
                          }}
                        />
                      </>
                    }
                    footer={rest || f.role || f.courses || f.context || f.shots ? (
                      <div className="at-flagreport">
                        {rest && <p className="at-flagreport-note">{rest}</p>}
                        <ShotThumbs of="feedback" id={f.id} count={f.shots} />
                        {/* Who they are there and what they were doing
                            (0.646): the facts to find the source by. The
                            rest, device included, is in what Copy gives. */}
                        {(f.role || f.courses) && (
                          <p className="at-flagreport-facts">
                            {[
                              f.role,
                              f.courses
                                ? f.courses.length
                                  ? f.courses.map((c) => `${c.title || c.id} (${c.roles.join(" and ")})`).join(", ")
                                  : "on no course here"
                                : "",
                            ].filter(Boolean).join(" · ")}
                          </p>
                        )}
                        {f.context && (f.context.courseTitle || f.context.deckTitle || f.context.question) && (
                          <p className="at-flagreport-facts">
                            {`Practising ${[
                              f.context.question ? `"${f.context.question}"` : "",
                              f.context.courseTitle ? `in ${f.context.courseTitle}` : "",
                              f.context.deckTitle ? `› ${f.context.deckTitle}` : "",
                            ].filter(Boolean).join(" ")}`}
                          </p>
                        )}
                      </div>
                    ) : undefined}
                  />
                );
              }}
            />
          ) : null}
          {clearingFeedback && (
            <ConfirmModal
              title={`Clear ${plural(clearingFeedback.length, "message")}?`}
              confirmLabel="Clear"
              body={<p>They go for good.</p>}
              onCancel={() => setClearingFeedback(null)}
              onConfirm={async () => {
                const ids = clearingFeedback;
                setClearingFeedback(null);
                setPickedFeedback(new Set());
                await dismiss(() => API.deleteFeedback(ids));
              }}
            />
          )}
        </>
      )}
      </>)} />
    </>
  );
}
const REPORTS_KIND_KEY = "arabic-trainer:super-reports";

