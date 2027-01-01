/*
 * The handful of pieces the trainer needs at startup, kept apart from the
 * rest of spaces.tsx so that the onboarding, teaching and admin screens can
 * load as their own chunk, on the first tap that needs them, instead of
 * being parsed by every student on every launch.
 */

import { descriptionAsked, storedDescription } from "./description.ts";
import { modulesForSystem } from "./number-modules.ts";
import { installHow } from "./install-steps.ts";
import { noteError, noteStep } from "./report-trail.ts";
import React, { createContext, useContext, useState, useEffect, useRef, useMemo, useCallback, useLayoutEffect } from "react";
import type { Card, Course, Module, ExerciseState, FlagKind, Form, Item, Lang, LangId, Millis, Parked } from "./types.ts";
import { formsOf, leadOf, progressName, wordOf } from "./cards.ts";
import { createPortal, flushSync } from "react-dom";
import * as API from "./courses-api.ts";
import { answerFields, askLabel, cap, categoryLabel, dimValues, holdsKind, kindOf, LANGUAGES, DEFAULT_LANGUAGE, scriptVars, verbOf } from "./languages.ts";
import { holesOf, isDialog, isText, isTwoSided, linesOf, namedPart, sideOf } from "./dialogs.ts";
import { asMeaning, blankName, cardRef, fillNames, fillsOf, isSentence, mergeMet, saidToPerson, slotsOf, splitSlots } from "./variables.ts";
import { reviewOf } from "./review.ts";
import type { Reader, TableGroup } from "./card-facts.ts";
import { askLine, A_SENTENCE, blanksOn, cellTitle, CLIP_KINDS, combosOf, dimsSaid, dimText, EXAMPLES_CEILING,
  examplesOf, fillersOn, IN_NO_MODULE, linkSaid, isTableCell, lexicalKeys, lexicalLabel, NO_PART, NOT_DRILLED,
  rowsLine, tablesOn, tableTitle, unnamedOn } from "./card-facts.ts";
import { colOf, foldJoined, personAt, personsFor, personsOf, rowOf, slotLinks, slotRows, tensesOf } from "./verbs.ts";
import { isOffline, watchNet } from "./net.ts";
import { BACK, LEVEL_OVER, LEVEL_TAB } from "./back-swipe.ts";
import { dismissReach, holdReach, isUnreachable, reachState, releaseReach, retryReach, showReach, watchReach } from "./reach.ts";
import type { ReachState } from "./reach.ts";
import { isTenseForm, skillTableOf, withTenses } from "./tense-skills.ts";
import { pronounWordsOf, rowCells, tenseExamplesOf, tenseSentence } from "./tense-examples.ts";
/* A teacher's numbers and their clock, which arrive with the material and
   become cards on the way in. Reached through the registry, never by
   naming a language — see src/numbers/. */
import { composerFor, timeComposerFor } from "./numbers/index.ts";
import { readNumberSystem, readTimeSystem } from "./numbers/schema.ts";
import { setsWithNouns } from "./numbers/nouns.ts";
import type { SystemSet } from "./numbers/generate.ts";
import { fileIntoModules, generate, handOn, handOnCounting, handOnSplit } from "./numbers/generate.ts";
/* The one reading of which schedules say nothing (0.580: this file had its
   own, which dropped a skipped-but-never-answered state when set aside). */
import { compactStates } from "./sync.ts";
import { MISSING_CLIPS, pictureData } from "./pictures.ts";
import { swipeTabs, tabPeeker } from "./tab-swipe.ts";
import { cleanMarks, clock, songOf } from "./song.ts";
import { pairSeq, wordClipsIn } from "./people.ts";
import type { Song } from "./song.ts";
import { evenBlob } from "./even-loudness.ts";
import type { HeardAccents } from "./speakers.ts";
import { readHeard, readVoices, setVoicesHere, voiceOn } from "./speakers.ts";

/* A card's song as the card stores it (0.843). */
const songStored = (s: { clip: string; name: string; secs: number } | null): Song | undefined =>
  s ? { clips: [s.clip], name: s.name, secs: s.secs } : undefined;

/*
 * Anything React will render: an element, a string, a list of them, or
 * nothing. Written once because nearly every component here takes one —
 * and spelt out as an alias rather than left to `Node`, which in a
 * TypeScript file is the DOM's Node and accepts none of those things.
 */
export type Node = React.ReactNode;

/*
 * Which build this is.
 *
 * The release — 0.1, 0.2, 0.3 — is the headline, because "which version am
 * I on?" wants a number that counts rather than a hash. The commit sits
 * beside it, because "is what I merged actually running?" can only be
 * answered by the thing that changes on every deploy.
 *
 * Both are frozen in at build time (see vite.config.js). Here rather than
 * in the trainer because two unrelated screens now say which build they
 * are — the version line, and any report copied out of Admin, where the
 * build a problem was seen on is half of what makes it reproducible.
 */
export const APP_RELEASE = typeof __APP_RELEASE__ === "string" && __APP_RELEASE__ ? __APP_RELEASE__ : "dev";
export const APP_COMMIT = typeof __APP_VERSION__ === "string" ? __APP_VERSION__ : "dev";
/** The two together, which is how a build is named anywhere it is written down. */
export const APP_BUILD = `${APP_RELEASE} (${APP_COMMIT})`;



/* When to ask, and how hard.
 *
 * The test is the consequence, not the noun. Typing a name is friction worth
 * spending only where the damage lands on other people and cannot be undone;
 * anything less than that gets a plain yes, and anything reversible should
 * not interrupt at all.
 *
 *   affectsOthers + permanent -> type the name back
 *   permanent, yours alone    -> a plain confirm
 *   reversible                -> no dialog; just do it
 */
export function confirmStrength({ permanent, affectsOthers, name }: {
  permanent?: boolean;
  affectsOthers?: boolean;
  name?: string;
}) {
  if (!permanent) return {};
  if (affectsOthers && name) return { confirmWord: name };
  return {};
}

/* ------------------------------------------------------------------
   Icons

   Material Design glyphs, inlined as paths rather than pulled from a web
   font. The app is offline-first, and a font request that fails leaves
   every button showing a blank box or a stray ligature name — inlining
   costs a few kilobytes and can't fail.

   One component, one size scale, so an icon in a button and an icon in a
   list are the same icon.
   ------------------------------------------------------------------ */

const ICONS: Record<string, string> = {
  /* Three stops joined by a line, climbing: a course's path (0.733). */
  path: "M6 15.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zM12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zM18 3.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zM7.4 15.2l2.4-2.4 1.4 1.4-2.4 2.4zM13.4 9.2l2.4-2.4 1.4 1.4-2.4 2.4z",
  /* An empty ring of dashes: not out yet — the draft beside Published's
     tick. */
  draft: "M20.92 13.17A9 9 0 0 1 19.14 17.48L17.55 16.26A7 7 0 0 0 18.94 12.91zM17.48 19.14A9 9 0 0 1 13.17 20.92L12.91 18.94A7 7 0 0 0 16.26 17.55zM10.83 20.92A9 9 0 0 1 6.52 19.14L7.74 17.55A7 7 0 0 0 11.09 18.94zM4.86 17.48A9 9 0 0 1 3.08 13.17L5.06 12.91A7 7 0 0 0 6.45 16.26zM3.08 10.83A9 9 0 0 1 4.86 6.52L6.45 7.74A7 7 0 0 0 5.06 11.09zM6.52 4.86A9 9 0 0 1 10.83 3.08L11.09 5.06A7 7 0 0 0 7.74 6.45zM13.17 3.08A9 9 0 0 1 17.48 4.86L16.26 6.45A7 7 0 0 0 12.91 5.06zM19.14 6.52A9 9 0 0 1 20.92 10.83L18.94 11.09A7 7 0 0 0 17.55 7.74z",
  add: "M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z",
  search:
    "M15.5 14h-.79l-.28-.27C15.41 12.59 16 11.11 16 9.5 16 5.91 13.09 3 9.5 3S3 5.91 3 9.5 5.91 16 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z",
  close:
    "M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z",
  delete:
    "M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z",
  edit:
    "M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04c.39-.39.39-1.02 0-1.41l-2.34-2.34a.9959.9959 0 00-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z",
  /* English in a box: a course that shows English (0.738, the owner's 2b);
     the same letters with only the box's corners, a course that shows a
     little of it. Pictures for the Exercises tab's choices. */
  english:
    "M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM4 6v12h16V6zM6.5 8H11v1.6H8.3v1.6h2.4v1.6H8.3v1.6H11V16H6.5zM12.5 8h1.7l2.3 4.4V8h1.7v8h-1.7l-2.3-4.4V16h-1.7z",
  englishLittle:
    "M2 4h5v2H4v3H2zM17 4h5v5h-2V6h-3zM22 20h-5v-2h3v-3h2zM2 20v-5h2v3h3v2zM6.5 8H11v1.6H8.3v1.6h2.4v1.6H8.3v1.6H11V16H6.5zM12.5 8h1.7l2.3 4.4V8h1.7v8h-1.7l-2.3-4.4V16h-1.7z",
  /* Lines of small writing, and the same struck out: a word's pronunciation
     note, on the questions about how you like to learn (0.903). */
  notes:
    "M20 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zM5 12h2c.55 0 1 .45 1 1s-.45 1-1 1H5c-.55 0-1-.45-1-1s.45-1 1-1zm8 6H5c-.55 0-1-.45-1-1s.45-1 1-1h8c.55 0 1 .45 1 1s-.45 1-1 1zm6 0h-2c-.55 0-1-.45-1-1s.45-1 1-1h2c.55 0 1 .45 1 1s-.45 1-1 1zm0-4h-8c-.55 0-1-.45-1-1s.45-1 1-1h8c.55 0 1 .45 1 1s-.45 1-1 1z",
  notesOff:
    "M20 4H6.83l8 8H19c.55 0 1 .45 1 1s-.45 1-1 1h-2.17l4.93 4.93c.15-.28.24-.59.24-.93V6c0-1.1-.9-2-2-2zm0 16-6-6-1.71-1.71L12 12 3.16 3.16a.996.996 0 1 0-1.41 1.41l.49.49c-.15.29-.24.6-.24.94v12c0 1.1.9 2 2 2h13.17l2.25 2.25a.996.996 0 1 0 1.41-1.41L20 20zM8 13c0 .55-.45 1-1 1H5c-.55 0-1-.45-1-1s.45-1 1-1h2c.55 0 1 .45 1 1zm6 4c0 .55-.45 1-1 1H5c-.55 0-1-.45-1-1s.45-1 1-1h8c.08 0 .14.03.21.04l.74.74c.02.08.05.14.05.22z",
  /* A funnel: Filter, everywhere (0.735, the owner's 4a). `tune` stays for
     settings: the Exercises tab, a card's Content tab. */
  filter: "M4.25 5.61C6.27 8.2 10 13 10 13v6c0 .55.45 1 1 1h2c.55 0 1-.45 1-1v-6s3.72-4.8 5.74-7.39c.51-.66.04-1.61-.79-1.61H5.04c-.83 0-1.3.95-.79 1.61z",
  tune:
    "M3 17v2h6v-2H3zM3 5v2h10V5H3zm10 16v-2h8v-2h-8v-2h-2v6h2zM7 9v2H3v2h4v2h2V9H7zm14 4v-2H11v2h10zm-6-4h2V7h4V5h-4V3h-2v6z",
  /* Ordering a list. `filter` beside it is what
     narrowing one looks like, so the three buttons over a card list read as
     three different jobs rather than three shades of the same one. */
  sort: "M3 18h6v-2H3v2zM3 6v2h18V6H3zm0 7h12v-2H3v2z",
  /* The four ways a card list can be drawn, each a picture of itself: many
     small tiles, a few big ones, lines, and a table with its heading row. */
  viewSmall:
    "M4 4h4v4H4V4zm6 0h4v4h-4V4zm6 0h4v4h-4V4zM4 10h4v4H4v-4zm6 0h4v4h-4v-4zm6 0h4v4h-4v-4zM4 16h4v4H4v-4zm6 0h4v4h-4v-4zm6 0h4v4h-4v-4z",
  viewLarge: "M4 4h7v7H4V4zm9 0h7v7h-7V4zM4 13h7v7H4v-7zm9 0h7v7h-7v-7z",
  viewList: "M3 5h3v3H3V5zm5 0h13v3H8V5zM3 10.5h3v3H3v-3zm5 0h13v3H8v-3zM3 16h3v3H3v-3zm5 0h13v3H8v-3z",
  viewTable: "M3 3v18h18V3H3zm2 6h4v4H5V9zm0 6h4v4H5v-4zm6 4v-4h8v4h-8zm8-6h-8V9h8v4z",
  check: "M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z",
  layers: "M11.99 18.54l-7.37-5.73L3 14.07l9 7 9-7-1.63-1.27-7.38 5.74zM12 16l7.36-5.73L21 9l-9-7-9 7 1.63 1.27L12 16z",
  back: "M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z",
  save:
    "M17 3H5c-1.11 0-2 .9-2 2v14c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2V7l-4-4zm-5 16c-1.66 0-3-1.34-3-3s1.34-3 3-3 3 1.34 3 3-1.34 3-3 3zm3-10H5V5h10v4z",
  folder:
    "M10 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2h-8l-2-2z",
  /* A folder with a plus or a minus on it, and a tag with one beside it:
     putting things into a module or taking them out, and tagging them or
     untagging them, as rows of a selection's Actions panel (0.728) — where
     every row has a picture of its own, so two of them cannot both be a
     folder. */
  folderAdd:
    "M20 6h-8l-2-2H4c-1.11 0-1.99.89-1.99 2L2 18c0 1.11.89 2 2 2h16c1.11 0 2-.89 2-2V8c0-1.11-.89-2-2-2zm-1 8h-3v3h-2v-3h-3v-2h3V9h2v3h3v2z",
  folderRemove:
    "M20 6h-8l-2-2H4c-1.11 0-1.99.89-1.99 2L2 18c0 1.11.89 2 2 2h16c1.11 0 2-.89 2-2V8c0-1.11-.89-2-2-2zm-1 8h-8v-2h8v2z",
  tagAdd:
    "M17.63 5.84C17.27 5.33 16.67 5 16 5h-6v2h6l3.55 5L16 17h-6v2h6c.67 0 1.27-.33 1.63-.84L22 12zM6 9H4v3H1v2h3v3h2v-3h3v-2H6z",
  tagRemove:
    "M17.63 5.84C17.27 5.33 16.67 5 16 5h-6v2h6l3.55 5L16 17h-6v2h6c.67 0 1.27-.33 1.63-.84L22 12zM1 12h8v2H1z",
  cards:
    "M2.53 19.65l1.34.56v-9.03l-2.43 5.86c-.41 1.02.08 2.2 1.09 2.61zm19.5-3.7L17.07 3.98c-.31-.75-1.04-1.21-1.81-1.23-.26 0-.53.04-.79.15L7.1 5.95c-.75.31-1.21 1.03-1.23 1.8-.01.27.04.54.15.8l4.96 11.97c.31.76 1.05 1.22 1.83 1.23.26 0 .52-.05.77-.15l7.36-3.05c1.02-.42 1.51-1.59 1.09-2.6zM7.88 8.75c-.55 0-1-.45-1-1s.45-1 1-1 1 .45 1 1-.45 1-1 1zM5.88 19.75c0 1.1.9 2 2 2h1.45l-3.45-8.34v6.34z",
  person:
    "M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z",
  group:
    "M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z",
  key:
    "M12.65 10C11.83 7.67 9.61 6 7 6c-3.31 0-6 2.69-6 6s2.69 6 6 6c2.61 0 4.83-1.67 5.65-4H17v4h4v-4h2v-4H12.65zM7 14c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2z",
  download: "M19 9h-4V3H9v6H5l7 7 7-7zM5 18v2h14v-2H5z",
  upload: "M9 16h6v-6h4l-7-7-7 7h4v6zm-4 2h14v2H5v-2z",
  verify:
    "M14 10H2v2h12v-2zm0-4H2v2h12V6zM2 16h8v-2H2v2zm19.5-4.5L23 13l-6.99 7-4.51-4.5L13 14l3.01 3 5.49-5.5z",
  play: "M8 5v14l11-7z",
  /* A column chart: a saved session's Progress (0.886). */
  chart: "M4 9h4v11H4zm6-5h4v16h-4zm6 9h4v7h-4z",
  /* The same triangle inside a circle drawn as a broken line: play, but not
     at the speed the solid one runs at. It is what every video player uses
     for slow motion, so it is not a private symbol this app invented. */
  slow:
    "M13.05 9.79 10 7.5v9l3.05-2.29L16 12l-2.95-2.21zM11 4.07V2.05c-2.01.2-3.84 1-5.32 2.21L7.1 5.69c1.11-.86 2.44-1.44 3.9-1.62zM5.69 7.1 4.26 5.68C3.05 7.16 2.25 8.99 2.05 11h2.02c.18-1.46.76-2.79 1.62-3.9zM4.07 13H2.05c.2 2.01 1 3.84 2.21 5.32l1.43-1.43c-.86-1.11-1.44-2.44-1.62-3.89zm1.61 6.74C7.16 20.95 9 21.75 11 21.95v-2.02c-1.46-.18-2.79-.76-3.9-1.62l-1.42 1.43zM22 12c0 5.16-3.92 9.42-8.95 9.95v-2.02C16.97 19.41 20 16.05 20 12s-3.03-7.41-6.95-7.93V2.05C18.08 2.58 22 6.84 22 12z",
  pause: "M6 19h4V5H6v14zm8-14v14h4V5h-4z",
  block: "M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zM4 12c0-4.42 3.58-8 8-8 1.85 0 3.55.63 4.9 1.69L5.69 16.9C4.63 15.55 4 13.85 4 12zm8 8c-1.85 0-3.55-.63-4.9-1.69L18.31 7.1C19.37 8.45 20 10.15 20 12c0 4.42-3.58 8-8 8z",
  view:
    "M12 4.5C7 4.5 2.73 7.61 1 12c1.73 4.39 6 7.5 11 7.5s9.27-3.11 11-7.5c-1.73-4.39-6-7.5-11-7.5zM12 17c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5zm0-8c-1.66 0-3 1.34-3 3s1.34 3 3 3 3-1.34 3-3-1.34-3-3-3z",
  select:
    "M22 7h-9v2h9V7zm0 8h-9v2h9v-2zM5.54 11L2 7.46l1.41-1.41 2.12 2.12 4.24-4.24 1.41 1.41L5.54 11zm0 8L2 15.46l1.41-1.41 2.12 2.12 4.24-4.24 1.41 1.41L5.54 19z",
  school:
    "M5 13.18v4L12 21l7-3.82v-4L12 17l-7-3.82zM12 3L1 9l11 6 9-4.91V17h2V9L12 3z",
  copy:
    "M16 1H4c-1.1 0-2 .9-2 2v14h2V3h12V1zm3 4H8c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h11c1.1 0 2-.9 2-2V7c0-1.1-.9-2-2-2zm0 16H8V7h11v14z",
  refresh:
    "M17.65 6.35C16.2 4.9 14.21 4 12 4c-4.42 0-7.99 3.58-8 8s3.57 8 8 8c3.73 0 6.84-2.55 7.73-6h-2.08c-.82 2.33-3.04 4-5.65 4-3.31 0-6-2.69-6-6s2.69-6 6-6c1.66 0 3.14.69 4.22 1.78L13 11h7V4l-2.35 2.35z",
  mic:
    "M12 14c1.66 0 2.99-1.34 2.99-3L15 5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3zm5.3-3c0 3-2.54 5.1-5.3 5.1S6.7 14 6.7 11H5c0 3.41 2.72 6.23 6 6.72V21h2v-3.28c3.28-.49 6-3.31 6-6.72h-1.7z",
  remove: "M19 13H5v-2h14v2z",
  image: "M21 19V5c0-1.1-.9-2-2-2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2zM8.5 13.5l2.5 3.01L14.5 12l4.5 6H5l3.5-4.5z",
  /* A clipboard, for pasting a picture copied elsewhere. */
  paste:
    "M19 2h-4.18C14.4.84 13.3 0 12 0S9.6.84 9.18 2H5c-1.1 0-2 .9-2 2v16c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm-7 0c.55 0 1 .45 1 1s-.45 1-1 1-1-.45-1-1 .45-1 1-1zm7 18H5V4h2v3h10V4h2v16z",
  camera:
    "M9 2 7.17 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2h-3.17L15 2H9zm3 15c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5zm0-8.2a3.2 3.2 0 1 0 0 6.4 3.2 3.2 0 0 0 0-6.4z",
  /* A learner saying "this one, please" — see `priority` on a card. A star
     rather than the flag beside it, which is already how a learner says
     something is wrong with a question. */
  star:
    "M12 17.27 18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z",
  chevronDown: "M7.41 8.59 12 13.17l4.59-4.58L18 10l-6 6-6-6z",
  chevronUp: "M12 8l-6 6 1.41 1.41L12 10.83l4.59 4.58L18 14z",
  /* A row that opens something (0.812): the Quality tab's card rows. */
  chevronRight: "M10 6 8.59 7.41 13.17 12l-4.58 4.59L10 18l6-6z",
  /* A speaker with a line through it, for saying you cannot hear this
     one, and a flag for reporting it. Both were bare text glyphs — ⚑ and
     nothing at all — which set at different weights from each other and
     from the type around them. */
  soundOff:
    "M16.5 12c0-1.77-1.02-3.29-2.5-4.03v2.21l2.45 2.45c.03-.2.05-.41.05-.63zm2.5 0c0 .94-.2 1.82-.54 2.64l1.51 1.51C20.63 14.91 21 13.5 21 12c0-4.28-2.99-7.86-7-8.77v2.06c2.89.86 5 3.54 5 6.71zM4.27 3 3 4.27 7.73 9H3v6h4l5 5v-6.73l4.25 4.25c-.67.52-1.42.93-2.25 1.18v2.06c1.38-.31 2.63-.95 3.69-1.81L19.73 21 21 19.73l-9-9L4.27 3zM12 4 9.91 6.09 12 8.18V4z",
  feedback: "M20 2H4c-1.1 0-1.99.9-1.99 2L2 22l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm-7 12h-2v-2h2zm0-4h-2V6h2z",
  flag: "M14.4 6 14 4H5v17h2v-7h5.6l.4 2h7V6z",
  menu: "M3 18h18v-2H3v2zm0-5h18v-2H3v2zm0-7v2h18V6H3z",
  help:
    "M11 18h2v-2h-2v2zm1-16C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8zm0-14c-2.21 0-4 1.79-4 4h2c0-1.1.9-2 2-2s2 .9 2 2c0 2-3 1.75-3 5h2c0-2.25 3-2.5 3-5 0-2.21-1.79-4-4-4z",
  theme:
    "M12 3c-4.97 0-9 4.03-9 9s4.03 9 9 9 9-4.03 9-9-4.03-9-9-9zm0 16V5c3.87 0 7 3.13 7 7s-3.13 7-7 7z",
  language:
    "M11.99 2C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2zm6.93 6h-2.95c-.32-1.25-.78-2.45-1.38-3.56 1.84.63 3.37 1.91 4.33 3.56zM12 4.04c.83 1.2 1.48 2.53 1.91 3.96h-3.82c.43-1.43 1.08-2.76 1.91-3.96zM4.26 14C4.1 13.36 4 12.69 4 12s.1-1.36.26-2h3.38c-.08.66-.14 1.32-.14 2 0 .68.06 1.34.14 2H4.26zm.82 2h2.95c.32 1.25.78 2.45 1.38 3.56-1.84-.63-3.37-1.9-4.33-3.56zm2.95-8H5.08c.96-1.66 2.49-2.93 4.33-3.56C8.81 5.55 8.35 6.75 8.03 8zM12 19.96c-.83-1.2-1.48-2.53-1.91-3.96h3.82c-.43 1.43-1.08 2.76-1.91 3.96zM14.34 14H9.66c-.09-.66-.16-1.32-.16-2 0-.68.07-1.35.16-2h4.68c.09.65.16 1.32.16 2 0 .68-.07 1.34-.16 2zm.25 5.56c.6-1.11 1.06-2.31 1.38-3.56h2.95c-.96 1.65-2.49 2.93-4.33 3.56zM16.36 14c.08-.66.14-1.32.14-2 0-.68-.06-1.34-.14-2h3.38c.16.64.26 1.31.26 2s-.1 1.36-.26 2h-3.38z",
  lock:
    "M18 8h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zm-6 9c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2zm3.1-9H8.9V6c0-1.71 1.39-3.1 3.1-3.1 1.71 0 3.1 1.39 3.1 3.1v2z",
  /* The padlock open, for unlocking a deck. */
  unlock:
    "M12 17c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zm6-9h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6h1.9c0-1.71 1.39-3.1 3.1-3.1 1.71 0 3.1 1.39 3.1 3.1v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zm0 12H6V10h12v10z",
  /* A dumbbell, level rather than on the slant the usual one takes, which
     at this size read as an "expand" arrow: training on top of the daily
     session — weak spots, a session built by hand, the ones kept (0.650). */
  dumbbell:
    "M4 11h16v2H4zM5 6.5a1 1 0 0 1 1-1h1a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1zM16 6.5a1 1 0 0 1 1-1h1a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1h-1a1 1 0 0 1-1-1zM2 9.5a1 1 0 0 1 1-1h1v7H3a1 1 0 0 1-1-1zM20 8.5h1a1 1 0 0 1 1 1v5a1 1 0 0 1-1 1h-1z",
  /* Focused training's choices (0.679), each a picture of what it does:
     a target for the weak spots, the clock running back for what has not
     been seen lately, the sliders a session is built with, a calendar
     ticked off for a date being prepped for, and a bookmark for the
     sessions kept. Material's glyphs, like every other icon here. */
  target:
    "M12 2C6.49 2 2 6.49 2 12s4.49 10 10 10 10-4.49 10-10S17.51 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8zm3-8c0 1.66-1.34 3-3 3s-3-1.34-3-3 1.34-3 3-3 3 1.34 3 3z",
  timer:
    "M15 1H9v2h6V1zm-4 13h2V8h-2v6zm8.03-6.61l1.42-1.42c-.43-.51-.9-.99-1.41-1.41l-1.42 1.42C16.07 4.74 14.12 4 12 4c-4.97 0-9 4.03-9 9s4.02 9 9 9 9-4.03 9-9c0-2.12-.74-4.07-1.97-5.61zM12 20c-3.87 0-7-3.13-7-7s3.13-7 7-7 7 3.13 7 7-3.13 7-7 7z",
  history:
    "M13 3c-4.97 0-9 4.03-9 9H1l3.89 3.89.07.14L9 12H6c0-3.87 3.13-7 7-7s7 3.13 7 7-3.13 7-7 7c-1.93 0-3.68-.79-4.94-2.06l-1.42 1.42C8.27 19.99 10.51 21 13 21c4.97 0 9-4.03 9-9s-4.03-9-9-9zm-1 5v5l4.28 2.54.72-1.21-3.5-2.08V8H12z",
  event:
    "M16.53 11.06 15.47 10l-4.88 4.88-2.12-2.12-1.06 1.06L10.59 17l5.94-5.94zM19 3h-1V1h-2v2H8V1H6v2H5c-1.11 0-1.99.9-1.99 2L3 19c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 16H5V8h14v11z",
  bookmark: "M17 3H7c-1.1 0-1.99.9-1.99 2L5 21l7-3 7 3V5c0-1.1-.9-2-2-2z",
  /* A drawing pin, for a saved session put on Home (0.680), and the same
     pin outlined and struck through for taking it off again. */
  pin: "M16 9V4h1c.55 0 1-.45 1-1s-.45-1-1-1H7c-.55 0-1 .45-1 1s.45 1 1 1h1v5c0 1.66-1.34 3-3 3v2h5.97v7l1 1 1-1v-7H19v-2c-1.66 0-3-1.34-3-3z",
  pinOff:
    "M14 4v5c0 1.12.37 2.16 1 3H9c.65-.86 1-1.9 1-3V4h4m3-2H7c-.55 0-1 .45-1 1s.45 1 1 1h1v5c0 1.66-1.34 3-3 3v2h5.97v7l1 1 1-1v-7H19v-2c-1.66 0-3-1.34-3-3V4h1c.55 0 1-.45 1-1s-.45-1-1-1zM3.4 2 2 3.4 20.6 22l1.4-1.4z",
  /* Three dots stood on end: more you can do with the thing it sits on,
     in a menu (0.679). */
  more:
    "M12 8c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zm0 2c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm0 6c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2z",
  /* The number sign, for the screen a language's numbers are written on. */
  hash: "M20 10V8h-4V4h-2v4h-4V4H8v4H4v2h4v4H4v2h4v4h2v-4h4v4h2v-4h4v-2h-4v-4h4zm-6 4h-4v-4h4v4z",
  /* A cloud struck through: the server out of reach (0.636). */
  "cloud-off":
    "M19.35 10.04C18.67 6.59 15.64 4 12 4c-1.48 0-2.85.43-4.01 1.17l1.46 1.46C10.21 6.23 11.08 6 12 6c3.04 0 5.5 2.46 5.5 5.5v.5H19c1.66 0 3 1.34 3 3 0 1.13-.64 2.11-1.56 2.62l1.45 1.45C23.16 18.16 24 16.68 24 15c0-2.64-2.05-4.78-4.65-4.96zM3 5.27l2.75 2.74C2.56 8.15 0 10.77 0 14c0 3.31 2.69 6 6 6h11.73l2 2L21 20.73 4.27 4 3 5.27zM7.73 10l8 8H6c-2.21 0-4-1.79-4-4s1.79-4 4-4h1.73z",
};

export function Icon({ name, size = 20 }: { name: string; size?: number }) {
  const d = ICONS[name];
  if (!d) return null;
  return (
    <svg
      className="at-ic"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
    >
      <path d={d} />
    </svg>
  );
}

/*
 * The same icon, built as a DOM node rather than rendered.
 *
 * One place draws an icon outside React: the blank inside a card's text
 * field, which is a pill in a contenteditable box and so is put together
 * by hand — see BlankText in the editor. Drawing its cross as a text
 * glyph would be a second icon set of one character, setting at a weight
 * of its own beside every other control in the app. This is the same
 * `ICONS` entry `Icon` renders, through the same viewBox.
 */
export function iconNode(name: string, size = 20): SVGSVGElement | null {
  const d = ICONS[name];
  if (!d) return null;
  const NS = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("class", "at-ic");
  svg.setAttribute("width", String(size));
  svg.setAttribute("height", String(size));
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("fill", "currentColor");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("focusable", "false");
  const path = document.createElementNS(NS, "path");
  path.setAttribute("d", d);
  svg.appendChild(path);
  return svg;
}

/* ------------------------------------------------------------------
   Playing a clip

   The button says what it will do next, and returns to Play by itself when
   the clip ends or is paused — it listens to the audio element rather than
   assuming, so the icon can never disagree with what you are hearing.
   ------------------------------------------------------------------ */

/* A recording to play from the server's copy, at the level every recording
   plays at (0.902). The player it is handed to revokes it. */
export async function serverClipUrl(hash: string): Promise<string | null> {
  const { data } = await API.getClip(hash);
  const blob = data ? base64ToBlob(data) : null;
  return blob ? URL.createObjectURL(await evenBlob(hash, blob)) : null;
}

/* One recording, wherever it comes from. The teaching space holds server
   hashes; the learning space holds local ids that may need fetching. Passing
   the loader in means one player rather than three. */
function ClipRow({ hash, label, index, onRemove, onName, onAgain, named, load }: {
  hash: string;
  label?: string | null;
  index: number;
  onRemove?: () => void;
  /** Opens the question of who is speaking on it (0.887). */
  onName?: () => void;
  /** Makes it again, in its place (0.912). */
  onAgain?: () => void;
  /** Whether it has a name already, which is what the pencil says. */
  named?: boolean;
  load?: (hash: string) => Promise<string | null>;
}) {
  const [state, setState] = useState("idle"); // idle | loading | playing
  const [error, setError] = useState("");
  /* Asked before removing. A recording is a minute of somebody's voice and
     the × sits a thumb's width from Play, which is a poor trade for a
     control that used to act on the first tap. */
  const [asking, setAsking] = useState<Confirmation | null>(null);
  const audio: React.MutableRefObject<HTMLAudioElement | null> = useRef(null);

  /* An object URL made for this row is this row's to release. */
  const owned = useRef("");
  const releaseSrc = () => {
    if (owned.current && owned.current.startsWith("blob:")) URL.revokeObjectURL(owned.current);
    owned.current = "";
  };

  useEffect(
    () => () => {
      if (audio.current) {
        audio.current.pause();
        audio.current = null;
      }
      releaseSrc();
    },
    []
  );

  async function toggle() {
    if (state === "playing") {
      if (audio.current) audio.current.pause();
      setState("idle");
      return;
    }
    setError("");
    setState("loading");
    try {
      const src = await (load || serverClipUrl)(hash);
      if (!src) {
        setState("idle");
        setError("Not on this device");
        return;
      }
      if (!audio.current) audio.current = new Audio();
      const el = audio.current;
      el.onended = () => setState("idle");
      el.onpause = () => setState((v) => (v === "playing" ? "idle" : v));
      el.onplaying = () => setState("playing");
      el.onerror = () => {
        setState("idle");
        setError("Couldn't play that");
      };
      releaseSrc();
      owned.current = src;
      el.src = src;
      await el.play();
    } catch (e) {
      setState("idle");
      setError("Couldn't play that");
      noteError("recording would not play");
    }
  }

  const askRemove = () =>
    setAsking(
      askConfirm({
        title: "Delete this recording?",
        verb: "Delete it",
        /* Reversible: the card holds it until it is saved, so this is
           a plain confirm rather than one that asks for a typed
           word. See confirmStrength. */
        permanent: false,
        body: (
          <p>
            It goes from the card when you save. Leave the card without
            saving and the recording stays.
          </p>
        ),
        action: onRemove || (() => {}),
      })
    );

  return (
    <div className="at-clip">
      {/* Pressable rather than a button, so a recording can be played on a
          locked card. */}
      <Pressable
        className={`at-clipplay${state === "playing" ? " on" : ""}`}
        onClick={toggle}
        disabled={state === "loading"}
        aria-label={state === "playing" ? "Pause" : "Play"}
        title={state === "playing" ? "Pause" : "Play"}
      >
        {state === "loading" ? "…" : state === "playing" ? "❚❚" : "▶"}
      </Pressable>
      <span className="at-clipname">
        {label || `Voice ${index + 1}`}
        {error ? ` — ${error}` : ""}
      </span>
      {/* On the recording screen, what can be done with it is one panel
          (0.912): three icons in a row left no room for the name. */}
      {onName ? (
        <MoreMenu
          label="What to do with this recording"
          title={label || `Voice ${index + 1}`}
          items={[
            onAgain && { label: "Record again", icon: "mic", note: "The new one takes its place, with the same name.", onClick: onAgain },
            { label: named ? "Change who is speaking" : "Add who is speaking", icon: "person", onClick: onName },
            onRemove && { label: "Delete", icon: "delete", danger: true, onClick: askRemove },
          ]}
        />
      ) : onRemove ? (
        <button className="at-x" aria-label="Remove recording" onClick={askRemove}>
          ×
        </button>
      ) : null}

      {asking && (
        <ConfirmModal
          {...asking}
          onCancel={() => setAsking(null)}
          onConfirm={() => {
            setAsking(null);
            asking.action();
          }}
        />
      )}
    </div>
  );
}


/* ==================================================================
   Primitives

   The layer under the screens. Before these existed every screen built
   buttons, fields, section headers and empty states out of raw class
   strings and inline margins, so the same thing was written dozens of
   times and drifted a little each time. Nothing here is clever; the
   point is that there is exactly one of each.
   ================================================================== */

/* --- plural -------------------------------------------------------
   Written out by hand forty-four times before this, always the same
   way, occasionally with the wrong noun. */
/**
 * @param many  Only where adding "s" is wrong.
 */
export function plural(n: number, one: string, many?: string) {
  const word = n === 1 ? one : many || `${one}s`;
  return `${n} ${word}`;
}

/**
 * How much a deck holds, said on the deck: its cards, number parts among
 * them (0.563) — a part is one skill on the teacher's numbers, held by the
 * deck as an id (Deck.parts), and counted as the card it is to a student.
 */
export function moduleSize(d: { cardCount?: number; parts?: string[] }, cards = d.cardCount || 0) {
  /* A number part is a card like any other (0.563): it is counted with
     them, and whether it reaches students is notReaching's to say. */
  return plural(cards + (d.parts || []).length, "card");
}

/*
 * How many of a deck's cards don't reach students yet, and why (0.563):
 * drafts, cards waiting for review, and number parts whose number words
 * aren't written. Null when every card does. `cards` are the deck's cards
 * as the teacher holds them, which say their status.
 */
export function notReaching(
  d: { parts?: string[]; partsWaiting?: string[] },
  cards: { status?: string }[],
): { n: number; long: string; why: string; lines: { kind: "draft" | "review" | "numbers"; n: number; text: string }[] } | null {
  const drafts = cards.filter((c) => c.status === "draft").length;
  const review = cards.filter((c) => c.status === "review").length;
  const held = d.parts || [];
  const numbers = (d.partsWaiting || []).filter((p) => held.includes(p)).length;
  const n = drafts + review + numbers;
  if (!n) return null;
  const why = [
    drafts ? plural(drafts, "draft") : "",
    review ? `${review} waiting for review` : "",
    numbers ? `${numbers} ${numbers === 1 ? "needs its" : "need their"} number words written` : "",
  ].filter(Boolean).join(", ");
  /* Each reason on its own, said of the cards (0.819, the owner's ask):
     "3 cards waiting for review", which the deck's screen shows one to a
     line, each a tap into the cards it counts. */
  const lines = [
    drafts ? { kind: "draft" as const, n: drafts, text: `${plural(drafts, "draft card")}` } : null,
    review ? { kind: "review" as const, n: review, text: `${plural(review, "card")} waiting for review` } : null,
    numbers
      ? { kind: "numbers" as const, n: numbers, text: `${plural(numbers, "card")} ${numbers === 1 ? "needs its" : "need their"} number words written` }
      : null,
  ].filter(Boolean) as { kind: "draft" | "review" | "numbers"; n: number; text: string }[];
  return {
    n,
    lines,
    long: `${n} ${n === 1 ? "doesn't" : "don't"} reach students yet: ${why}`,
    /* The reasons alone, for a sentence that names the cards its own way —
       a course's (0.679). */
    why,
  };
}

/* --- Button -------------------------------------------------------
   Four looks and two sizes. The class strings used to be assembled at
   the call site, which is how "sm ghost" and "ghost sm" both came to
   exist, along with a stray "at-btn" with no variant at all. */
/*
 * Whether the screen this sits in is locked: a teacher's card read rather
 * than edited. See CardEditor's `locked` in card-editor.tsx, which is what
 * says so.
 *
 * A locked card is a disabled fieldset, so every box, tick and button in it
 * stops answering without being told — including the ones added after this
 * was written, which is the point. The few controls that only help
 * somebody *read* — a fold, a recording played, a blank's words shown, a
 * link to another card — are drawn as Pressable instead, which a fieldset
 * cannot reach. This context is for the rest: a control that is not a form
 * element at all (a box typed into through the app's own keypad) and has to
 * be told.
 */
export const Locked = React.createContext(false);

/**
 * Something pressed to read rather than to change: a fold, a play button, a
 * chip that shows what fills a blank. A button in every way a person or a
 * screen reader can tell — focusable, named, answering Enter and Space —
 * except the one that matters on a locked card: a disabled fieldset does
 * not disable it.
 */
export function Pressable({ onClick, disabled, children, className = "", ...rest }: {
  onClick?: (e: React.SyntheticEvent) => void;
  disabled?: boolean;
  children?: Node;
  className?: string;
} & Record<string, any>) {
  return (
    <span
      role="button"
      tabIndex={disabled ? -1 : 0}
      aria-disabled={disabled || undefined}
      className={`at-pressable${className ? " " + className : ""}`}
      onClick={(e) => {
        if (!disabled && onClick) onClick(e);
      }}
      onKeyDown={(e) => {
        if (e.key !== "Enter" && e.key !== " ") return;
        e.preventDefault();
        if (!disabled && onClick) onClick(e);
      }}
      {...rest}
    >
      {children}
    </span>
  );
}

export function Button({
  variant = "default",
  size,
  wide,
  icon,
  iconSize,
  off,
  reads,
  className = "",
  children,
  ...rest
}: {
  variant?: "default" | "primary" | "ghost" | "danger";
  size?: "sm";
  wide?: boolean;
  icon?: string;
  iconSize?: number;
  off?: boolean;
  /** Pressed to read or to go somewhere, never to change what is on the
      screen — so it keeps working on a locked card. See Pressable. */
  reads?: boolean;
  className?: string;
  children?: Node;
} & Record<string, any>) {
  const cls = [
    "at-btn",
    variant !== "default" ? variant : "",
    size === "sm" ? "sm" : "",
    wide ? "wide" : "",
    off ? "off" : "",
    className,
  ]
    .filter(Boolean)
    .join(" ");
  /* The words, in a box of their own. Nothing anywhere sees the box — it
     is `display: contents` — except a row of buttons, which lets a label
     longer than the whole row take a second line inside it rather than
     push the button off the side of the screen. See .at-btnlabel. */
  const label = children == null || children === false || children === "" ? null : (
    <span className="at-btnlabel">{children}</span>
  );
  return (
    /* `off` is disabled with its voice left on: it looks exactly like a
       disabled button and reads as one — aria-disabled is what a screen
       reader announces — but the press still arrives, so the handler can
       say why nothing happened. A `disabled` button swallows the press,
       which is the right answer where the reason is already on the screen
       beside it and the wrong one where a learner is left tapping a dead
       button and guessing. Both are here; which to reach for is a question
       about whether anything else says why. */
    reads ? (
      <Pressable className={cls} {...rest}>
        {icon ? <Icon name={icon} size={iconSize || (size === "sm" ? 16 : 18)} /> : null}
        {label}
      </Pressable>
    ) : (
      <button type="button" className={cls} aria-disabled={off || undefined} {...rest}>
        {icon ? <Icon name={icon} size={iconSize || (size === "sm" ? 16 : 18)} /> : null}
        {label}
      </button>
    )
  );
}

/* An icon on its own still needs a name: it is the only label a screen
   reader has to go on.

   `ghost` is the same not-quite-a-button as Button's ghost variant — the
   outline without the fill. It exists so an icon can sit in a row beside a
   ghost Button without reading as the heavier of the two, which is what the
   hint button did next to "I don't know". */
export function IconButton({ icon, label, danger, ghost, className = "", ...rest }: {
  icon: string;
  label: string;
  danger?: boolean;
  ghost?: boolean;
  className?: string;
} & Record<string, any>) {
  return (
    <button
      type="button"
      className={`at-icon${danger ? " danger" : ""}${ghost ? " ghost" : ""}${
        className ? " " + className : ""
      }`}
      title={label}
      aria-label={label}
      {...rest}
    >
      <Icon name={icon} />
    </button>
  );
}

/*
 * A search field (0.599). Once anything is typed, a cross at its right end
 * empties it, and the cursor stays in the box for the next search. Every
 * box that narrows a list is one of these, so they all clear the same way.
 *
 * The browser's own clear button, which type="search" draws in some
 * browsers only, is hidden: one cross, in the same place everywhere. It
 * sits on the right whatever language is typed, as asked.
 */
export function SearchBox({ value, onChange, className = "", boxClassName = "", style, ...rest }: {
  value: string;
  onChange: (next: string) => void;
  /** On the input itself, beside at-input. */
  className?: string;
  /** On the wrapper, where the box's place in a row or its margin is set. */
  boxClassName?: string;
  style?: React.CSSProperties;
} & Omit<React.InputHTMLAttributes<HTMLInputElement>, "value" | "onChange" | "className" | "style">) {
  const box = useRef<HTMLInputElement>(null);
  return (
    <div className={`at-searchbox${value ? " has" : ""}${boxClassName ? " " + boxClassName : ""}`} style={style}>
      <input
        ref={box}
        type="search"
        className={`at-input${className ? " " + className : ""}`}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        {...rest}
      />
      {value && (
        <button
          type="button"
          className="at-searchclear"
          aria-label="Clear the search"
          title="Clear the search"
          /* Kept from taking focus, so the keyboard on a phone stays up. */
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => {
            onChange("");
            box.current?.focus();
          }}
        >
          <Icon name="close" size={18} />
        </button>
      )}
    </div>
  );
}

/* --- Text ---------------------------------------------------------
   at-hint used to do eight jobs at once, so the helper text under a
   control could not be restyled without also restyling every empty
   state and count line. Each job now says which it is. */
/*
 * The on-screen keys toggle, which sits inside the field it types into.
 *
 * A learner answering in Arabic and a teacher writing a card need the same
 * control, and it was drawn twice — once here as a labelled button under
 * the answer box, once in the card editor as an icon in the corner of the
 * field. The corner is the better of the two: it costs no vertical space,
 * which matters most on a phone with its own keyboard already up, and it
 * sits on the thing it acts on.
 *
 * Its own glyph rather than an Icon: the set is single-path and filled, and
 * a keyboard reads as a keyboard only with the keys punched out of it.
 */
export function KeysButton({ on, onClick, label = "On-screen keys" }: {
  on?: boolean;
  onClick?: () => void;
  label?: string;
}) {
  return (
    <button
      type="button"
      className={`at-keybtn${on ? " on" : ""}`}
      onClick={onClick}
      aria-label={label}
      aria-pressed={!!on}
      title={label}
    >
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        aria-hidden="true"
        focusable="false"
      >
        <rect x="2.5" y="6" width="19" height="12" rx="2.5" />
        <path d="M6.5 9.5h.01M10 9.5h.01M13.5 9.5h.01M17 9.5h.01M6.5 12.8h.01M10 12.8h.01M13.5 12.8h.01M17 12.8h.01M8.5 15.6h7" />
      </svg>
    </button>
  );
}

export function Lede({ children, className = "" }: { children?: Node; className?: string }) {
  return <p className={`at-lede${className ? " " + className : ""}`}>{children}</p>;
}
export function Help({ children, className = "", ...rest }: {
  children?: Node;
  className?: string;
} & Record<string, any>) {
  return (
    <p className={`at-hint${className ? " " + className : ""}`} {...rest}>
      {children}
    </p>
  );
}
export function Meta({ children, className = "" }: { children?: Node; className?: string }) {
  return <span className={`at-meta${className ? " " + className : ""}`}>{children}</span>;
}

/* --- Notice -------------------------------------------------------
   Every failure, warning, confirmation and "working…" line. The same
   error used to read as a red toast on one screen and grey helper text
   on another, purely by which idiom the screen happened to use. */
export function Notice({ kind = "info", children, plain }: {
  kind?: "info" | "error" | "warn" | "ok" | "busy";
  children?: Node;
  plain?: boolean;
}) {
  if (!children) return null;
  return (
    <p className={`at-notice ${kind}${plain ? " plain" : ""}`} role={kind === "error" ? "alert" : undefined}>
      {children}
    </p>
  );
}

/* --- Section ------------------------------------------------------
   An eyebrow, an optional count, an optional lede. Thirty-two hand
   assembled copies of this shape, each with its own inline margins. */
export function Section({ title, count, lede, action, children, className = "", head = false }: {
  title?: Node;
  /**
   * The title as a heading, the way the Courses tab heads "My courses" and
   * "Join a course", rather than as the small capitals over a group of
   * settings. For a screen made of a few large parts, like Progress.
   */
  head?: boolean;
  count?: number;
  lede?: Node;
  /**
   * One small control, beside the title.
   *
   * One, because the header is a flex row that shrinks its title and
   * cannot shrink a button: a pair of them has a min-content width of
   * both their labels, and the second goes off the side of the screen
   * where nobody can see it or reach it. A row of buttons is `.at-row`
   * under the section's own content, which is built to fit.
   */
  action?: Node;
  children?: Node;
  className?: string;
}) {
  return (
    <div className={`at-section${className ? " " + className : ""}`}>
      {(title || count || action) && (
        <div className="at-sectiontop">
          {title ? head ? <h3 className="at-sectionhead">{title}</h3> : <p className="at-eyebrow">{title}</p> : <span />}
          {action || (count != null ? <span className="at-sectioncount">{count}</span> : null)}
        </div>
      )}
      {lede ? <p className="at-hint at-sectionlede">{lede}</p> : null}
      {children ? <div className="at-sectionbody">{children}</div> : null}
    </div>
  );
}

/* --- Empty --------------------------------------------------------
   Sixteen different ad-hoc versions of "there is nothing here",
   fifteen of which did not use the class that existed for it. */
export function Empty({ title, children, action, art, slim }: { title?: Node; children?: Node; action?: Node;
  /** A small picture above the words, where the screen is otherwise bare
      (0.642: the home screen with nothing to practise). */
  art?: Node;
  /** On one row, picture beside the words, about a third of the height:
      a quiet To do on Teaching's Home (0.733). */
  slim?: boolean }) {
  return (
    <div className={`at-empty2${slim ? " slim" : ""}`}>
      {art ? <div className="at-emptyart" aria-hidden="true">{art}</div> : null}
      {title ? <p className="at-eyebrow">{title}</p> : null}
      {children ? <p className="at-hint">{children}</p> : null}
      {action ? <div className="at-row">{action}</div> : null}
    </div>
  );
}

/* --- ChatArt ------------------------------------------------------
   Three speech bubbles in the colours of the dialect-map mark, for a
   screen with nothing on it yet (0.642). Like the mark, the bubbles carry
   their own colours, so it reads the same in either theme; only the faint
   sparkles follow the page. */
export function ChatArt() {
  return (
    <svg className="at-chatart" viewBox="0 0 160 120" width="160" height="120" focusable="false">
      <path d="M22 30c0-9 7-16 16-16h46c9 0 16 7 16 16v26c0 9-7 16-16 16H52l-16 14 3-14h-1c-9 0-16-7-16-16z"
        fill="#FF7A59" />
      <circle cx="44" cy="43" r="4.5" fill="#0F2A28" />
      <circle cx="61" cy="43" r="4.5" fill="#0F2A28" />
      <circle cx="78" cy="43" r="4.5" fill="#0F2A28" />
      <path d="M70 66c0-8 7-15 15-15h43c8 0 15 7 15 15v22c0 8-7 15-15 15h-2l3 12-15-12H85c-8 0-15-7-15-15z"
        fill="#7FD1C7" />
      <path d="M86 74h40M86 86h26" stroke="#0F2A28" strokeWidth="5" strokeLinecap="round" />
      <path d="M112 12c0-5 4-9 9-9h21c5 0 9 4 9 9v11c0 5-4 9-9 9h-10l-8 7 1-7h-4c-5 0-9-4-9-9z" fill="#F7C548" />
      <path d="M131 13l2 4 4 1-4 2-2 4-2-4-4-2 4-1z" fill="#0F2A28" />
      <g fill="currentColor" opacity=".35">
        <circle cx="12" cy="88" r="3" />
        <circle cx="150" cy="52" r="2.5" />
        <circle cx="58" cy="104" r="2" />
      </g>
    </svg>
  );
}

/* --- TeaArt -------------------------------------------------------
   A cup of tea on its saucer, steam rising, drawn as the logo is: loose
   loops in its four colours, and its dot (0.693). For To do on Teaching's
   Home when nothing is waiting: time for a cup. The lines carry their own
   colours, so it reads the same in either theme; the dot follows the
   page's ink, as the Home card's does. */
export function TeaArt() {
  return (
    <svg className="at-teaart" viewBox="0 0 240 150" width="240" height="150" focusable="false">
      <g fill="none" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round">
        <path d="M100 46C92 36 110 28 102 14" stroke="#A99BE0" />
        <path d="M128 46C120 36 138 28 130 14" stroke="#A99BE0" />
        <path d="M156 75C178 68 192 84 184 98C177 110 160 110 151 101" stroke="#F7C548" />
        <path d="M74 62C100 57 138 57 162 62C165 98 150 123 118 124C86 125 71 100 74 62Z" stroke="#FF7A59" />
        <path d="M50 134C78 126 158 124 188 132C194 140 162 144 118 144C76 144 44 141 50 134Z" stroke="#7FD1C7" />
      </g>
      <circle cx="117" cy="90" r="7" fill="currentColor" />
    </svg>
  );
}

/* --- Nudge ---------------------------------------------------------
   "Nothing here yet", said inside an open deck or course where the
   section would otherwise be one grey line. An icon, one warm sentence,
   and room for the way to fill it — passed only while it can be acted
   on, so a screen being read shows the message alone. `tone` says how
   much it matters: "attention" where students are missing out because
   of it, "calm" where empty is a fine way to be. */
export function Nudge({ icon, tone = "calm", children, action }: {
  icon: string;
  tone?: "calm" | "attention";
  children: Node;
  action?: Node;
}) {
  return (
    <div className={`at-nudge ${tone}`}>
      <span className="at-nudgeico" aria-hidden="true">
        <Icon name={icon} size={22} />
      </span>
      <div className="at-nudgebody">
        <p className="at-nudgetext">{children}</p>
        {action ? <div className="at-nudgeact">{action}</div> : null}
      </div>
    </div>
  );
}

/* --- Heed ---------------------------------------------------------
   Something to put right, said under a heading that already names the
   section (0.753): one line, its first words in amber, and the way to fix
   it as a dotted button. Nudge's box is for a screen that is otherwise
   bare. */
export function Heed({ lead, children, action, row }: { lead: Node; children?: Node; action?: Node; row?: boolean }) {
  return (
    <div className={`at-heed${row ? " row" : ""}`}>
      <p className="at-hint at-heedtext"><b className="at-heedlead">{lead}</b>{children ? <> {children}</> : null}</p>
      {action ? <div className="at-heedact">{action}</div> : null}
    </div>
  );
}

/* --- StickyFoot ---------------------------------------------------
   The foot of an exercise screen: the row of buttons that carries the
   question forward, and above it an optional line of plain text — the
   way out of a listening question, or the way to report a bad one.

   One fixed element holding both, rather than two fixed elements with
   the lower one's height written into the upper one's offset. The bar's
   height is 8px of padding plus whatever a button is today, and that
   changes with the type scale and again when the phone keyboard is up;
   anything that hard-codes it is one button-size edit away from a gap or
   an overlap. Stacked in a column, the browser does the arithmetic.

   The page reserves room underneath from .at-footextra's presence, so
   the last line of an answer is never left under the foot. */
export function StickyFoot({ above, children, className }: {
  above?: Node;
  children?: Node;
  className?: string;
}) {
  return (
    <div className={`at-foot${className ? " " + className : ""}`}>
      {above ? <div className="at-footextra">{above}</div> : null}
      <div className="at-row at-answerbar">{children}</div>
    </div>
  );
}

/* --- accepted answers ---------------------------------------------
   Lives in answers.ts, which is where the pairing between an answer and
   its transliteration is decided — and which a test can import. Re-exported
   here because this is where the screens look for it. */
export { splitAlternatives, joinAlternatives } from "./answers.ts";
import { answersOf, firstOfEach, meaningsOf, shownAlternatives, storedAnswer } from "./answers.ts";

/*
 * What one listed sentence means, a line for each meaning.
 *
 * تعبان اليوم is *I am tired today*, *you are tired today* and *he is
 * tired today* — see ADJECTIVE_IS_SLOT — and strung along one line with
 * slashes between them that read as one long sentence whose first words
 * were "I am". Stacked, each person is a sentence of its own, which is
 * what a teacher checking them is checking. Shared by the card's examples,
 * the editor's and the review list, so the three read alike.
 */
export function AskedMeanings({ en }: { en?: string | null }) {
  const list = meaningsOf({ en: en || "" });
  return (
    <>
      {list.map((one, i) => (
        <span className="at-askedmeans" key={i}>
          {asMeaning(one)}
        </span>
      ))}
    </>
  );
}

/*
 * A listed sentence's script and romanisation, as a student will see them,
 * and the other ways of writing it that are marked right.
 *
 * Palestinian teaches بالشغل where a sentence says في الشغل and means a
 * place, and accepts في الشغل and فالشغل too — see taughtInAt. A teacher
 * reading the card's examples or reviewing its sentences reads what the
 * student is shown, and underneath it what gets through, so a version
 * they would not accept is in front of them before it reaches anybody.
 * Shared by the three lists, so they read alike.
 */
export function AskedScript({ line, lang }: { line: { ar?: string; lat?: string; en?: string }; lang: Lang }) {
  const taught = lang.taught ? lang.taught({ ar: line.ar, lat: line.lat, en: line.en }) : null;
  const ar = taught ? taught.ar : String(line.ar || "");
  const lat = taught && taught.lat ? taught.lat : String(line.lat || "");
  const also = ar && lang.alsoAccepted ? lang.alsoAccepted(ar, line.en) : [];
  const script = { fontFamily: lang.fontStack, ...scriptVars(lang) };
  return (
    <>
      {ar ? (
        <span className="at-askedscript" lang={lang.id} dir={lang.direction} style={script}>
          {ar}
        </span>
      ) : null}
      {lat ? <span className="at-askedsaid">{lat}</span> : null}
      {also.length > 0 ? (
        <span className="at-askedalso" data-el="also-accepted">
          Also accepted:{" "}
          {also.map((one, i) => (
            <span key={i}>
              {i > 0 ? " · " : ""}
              <span lang={lang.id} dir={lang.direction} style={script}>
                {one}
              </span>
            </span>
          ))}
        </span>
      ) : null}
    </>
  );
}

/* --- Segmented ----------------------------------------------------
   Pick one of a few. Replaces eighteen groups of buttons that each
   toggled their own "primary" class, and tells assistive software what
   is chosen, which none of them did. */
/**
 * Pick one from a few. Options may be {value, label} or bare values.
 *
 * Generic in the value because not every choice here is a word: the
 * session sheet picks a number of questions and a number of minutes, and
 * the settings screen picks an on or an off. The value goes out and comes
 * back untouched, and turning it into a string on the way would put the
 * parsing back on every caller.
 *
 * null is one of those values rather than the absence of one: a scene's
 * "either part" is a choice a teacher makes, sits in the row beside the
 * named parts, and reads back as null. A group with nothing chosen passes
 * no value at all.
 */
export function Segmented<T extends string | number | boolean | null>({
  options,
  value,
  onChange,
  size = "sm",
  label,
  disabled,
  ...rest
}: {
  options: ({ value: T; label?: Node } | T)[];
  value?: T | null;
  onChange: (value: T) => void;
  size?: string | null;
  label?: string;
  disabled?: boolean;
} & Record<string, any>) {
  return (
    <div
      className={`at-segmented${size === "sm" ? " sm" : ""}`}
      data-n={options.length}
      role="group"
      aria-label={label}
      {...rest}
    >
      {options.map((o) => {
        /* `typeof null` is "object", so a bare null option has to be told
           apart from a {value, label} one by looking for the wrapper. */
        const wrapped = !!o && typeof o === "object";
        const v = wrapped ? (o as { value: T }).value : (o as T);
        const text = wrapped ? (o as { label?: Node }).label : (o as Node);
        const on = v === value;
        return (
          <button
            key={String(v)}
            type="button"
            className={`at-seg${on ? " on" : ""}`}
            aria-pressed={on}
            disabled={disabled}
            onClick={() => onChange(v)}
          >
            {text}
          </button>
        );
      })}
    </div>
  );
}

/* --- Tabs ---------------------------------------------------------
   The trainer, the teaching space and the admin space each had their
   own copy of this, and only one of them said which tab was current.

   Inside a page, every set of tabs is the one full-width track the card
   screen had (0.685, the owner's 1a): the parts share it equally, the
   current one raised. Anything that changes what a page lists is these
   tabs, not a Segmented — that is a setting, and a screen reader says so;
   the sentence review, Narrow a blank and Super admin's reports were
   Segmented until then (2a). */
/**
 * The main half of the bar that floats at the foot of the window, for a
 * space's own sections to be shown in. The app owns the bar, because the
 * other half — languages and spaces, and the corner menu — is the app's;
 * the sections are each space's, so a space hands its tab strip over
 * rather than the app knowing what the spaces are divided into.
 */
export const DockContext = createContext<HTMLElement | null>(null);

/**
 * Where you are (0.601): the button at the top of every page that says
 * which space, which mode and which languages, and opens the one sheet
 * that changes them. The app builds it, because only the app knows; a
 * tab's title shows it, wherever the tab is drawn. Nothing when there is
 * nothing to choose.
 */
export const PlaceContext = createContext<Node>(null);

/**
 * @param props  Each tab is [key, label, iconName].
 */
/*
 * The phone's back swipe (0.766): while `on`, this is something a back
 * swipe backs out of, by calling `back` — the same thing its own Back or ✕
 * does. Only the top one answers; see back-swipe.ts for the order.
 */
export function useBack(back: (() => void) | null | undefined, level = LEVEL_OVER, on = true) {
  const fn = useRef(back);
  fn.current = back;
  /* Taken while drawing, which React does parent first. */
  const at = useRef(0);
  if (!at.current && BACK) at.current = BACK.nextSeq();
  const live = on && !!back;
  useEffect(() => {
    if (!live || !BACK) return undefined;
    return BACK.add(level, at.current, () => {
      if (fn.current) fn.current();
    });
  }, [live, level]);
}

export function Tabs({ tabs, value, onChange, label = "Section", dots = [], counts, dock = false, holds, onHold }: {
  tabs: [string, string, string?][];
  value?: string;
  onChange: (key: string) => void;
  label?: string;
  /** Tabs with something on them worth looking at, marked with a dot and
      said out loud. */
  dots?: string[];
  /** How many are on each tab, after its name, where the number helps
      choose between them — the sentences waiting, struck and approved on
      a card's review. Most tabs have none. */
  counts?: Record<string, number>;
  /** A space's own sections, shown in the bar at the foot of the window
      rather than at the top of the page. Where there is no bar — the
      component gallery — they are drawn as a page's tabs. */
  dock?: boolean;
  /** A tab that does something else when it is held (0.857), and what.
      Nothing on the tab says so. */
  holds?: string;
  onHold?: (key: string) => void;
}) {
  const { holdProps, swallowed } = useHold<string>((k) => onHold && onHold(k), { enabled: !!onHold, mouse: true });
  const slot = useContext(DockContext);
  const docked = !!(dock && slot);
  /* From any tab of the bar at the foot but its first, a back swipe goes to
     the first (0.766, the owner's 1a). */
  const first = tabs.length ? tabs[0][0] : undefined;
  useBack(() => first !== undefined && onChange(first), LEVEL_TAB, docked && first !== undefined && value !== first);
  const strip = useRef<HTMLDivElement | null>(null);
  /* A page's tabs are as wide as their names (0.754), so a long set runs
     past the edge and slides sideways. This brings the current tab into
     view, and marks the strip while there is more to the right, which is
     what fades its edge — see .at-tabsq[data-more]. The strip's own
     scrollLeft is set rather than scrollIntoView called, which would move
     the page as well. */
  useEffect(() => {
    const el = strip.current;
    if (!el || docked) return;
    const mark = () => {
      if (el.scrollWidth - el.clientWidth - el.scrollLeft > 1) el.setAttribute("data-more", "");
      else el.removeAttribute("data-more");
    };
    const on = el.querySelector<HTMLElement>(".on");
    if (on) {
      const left = on.offsetLeft;
      const right = left + on.offsetWidth;
      if (left < el.scrollLeft) el.scrollLeft = left;
      else if (right > el.scrollLeft + el.clientWidth) el.scrollLeft = right - el.clientWidth;
    }
    mark();
    el.addEventListener("scroll", mark, { passive: true });
    window.addEventListener("resize", mark);
    return () => {
      el.removeEventListener("scroll", mark);
      window.removeEventListener("resize", mark);
    };
  }, [docked, value, tabs.length]);
  /* Swiping across the page changes tab too (0.761) — every page's tabs,
     not the bar at the foot of the window. See tab-swipe.ts. The latest
     tabs and handler are read at the moment of the swipe. */
  const latest = useRef({ tabs, value, onChange });
  latest.current = { tabs, value, onChange };
  useEffect(() => {
    const el = strip.current;
    if (!el || docked) return;
    return swipeTabs(
      el,
      () => latest.current.tabs.map(([k]) => k),
      () => latest.current.value,
      /* Drawn at once: the swipe hands over from the content that slid in
         to the tab's own in the same moment (0.765). */
      (k) => flushSync(() => latest.current.onChange(k)),
    );
  }, [docked]);
  const body = (
    <div ref={strip} className={docked ? "at-docktabs" : "at-tabsq"} data-n={tabs.length} role="tablist" aria-label={label}>
      {tabs.map(([k, text, icon]) => (
        <button
          key={k}
          type="button"
          role="tab"
          className={`${docked ? "at-tab2" : "at-tabq"}${value === k ? " on" : ""}${holds === k ? " holds" : ""}`}
          aria-selected={value === k}
          aria-current={value === k ? "page" : undefined}
          {...(holds === k ? holdProps(k) : {})}
          onClick={(e) => { if (holds !== k || !swallowed(e)) onChange(k); }}
        >
          {icon && docked ? <Icon name={icon} size={18} /> : null}
          {text}
          {counts && k in counts ? <span className="at-tabcount">{counts[k]}</span> : null}
          {dots.includes(k) ? <span className="at-tabdot" aria-label="needs a look" /> : null}
        </button>
      ))}
    </div>
  );
  return docked && slot ? createPortal(body, slot) : body;
}

/**
 * A page's tab panels, under its `Tabs` (0.765): the current tab's, drawn
 * by `render`. While a finger swipes towards another tab, that tab's is
 * drawn too, beside it, so it comes in with the finger rather than
 * appearing once the swipe is over; see tab-swipe.ts. When the swipe
 * lands, the panel that came in is the one that stays — the same one, not
 * drawn again.
 *
 * Everything that changes with the tab belongs inside `render`; what is
 * above it stays still while the content slides. `render` is called for a
 * tab that is not current while it is being swiped towards, so it reads
 * the key it is given, never the screen's own state.
 */
export function TabPanels({ value, render, className = "" }: {
  value: string;
  render: (key: string) => Node;
  className?: string;
}) {
  const box = useRef<HTMLDivElement | null>(null);
  const [peeks, setPeeks] = useState<string[]>([]);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    return tabPeeker(el, (keys) => flushSync(() => setPeeks(keys)));
  }, []);
  const keys = [value, ...peeks.filter((k) => k !== value)];
  return (
    <div ref={box} className={`at-tabpanels${className ? " " + className : ""}`}>
      {keys.map((k) => (
        <div key={k} role="tabpanel" data-tab={k} aria-label={k} hidden={k !== value}>
          {render(k)}
        </div>
      ))}
    </div>
  );
}

/* --- Stat ---------------------------------------------------------
   One big number with its label, instead of a font size written inline
   on a paragraph borrowed from somewhere else. */
export function Stat({ value, label, big, lang, dir, style, className = "" }: {
  value?: Node;
  label?: Node;
  big?: boolean;
  lang?: string;
  dir?: string;
  style?: React.CSSProperties;
  className?: string;
}) {
  return (
    <div className={`at-stat2${big ? " big" : ""}`}>
      <p className={`at-statvalue${className ? " " + className : ""}`} lang={lang} dir={dir} style={style}>
        {value}
      </p>
      {label ? <p className="at-statlabel">{label}</p> : null}
    </div>
  );
}

/* --- Field --------------------------------------------------------
   A label, a control, and the helper text underneath. Forty-eight
   hand-built copies, nine of which carried marginBottom:0 to undo a
   default that is now handled by the stylesheet. */
export function Field({ label, lede, hint, optional, htmlFor, children, className = "" }: {
  label?: Node;
  /** What the question means, between its name and the box that answers
      it. A `hint` is a note about the answer and reads after it; this is
      part of the asking, and a reader who needs it needs it before they
      start answering rather than under what they have just written. */
  lede?: Node;
  hint?: Node;
  optional?: boolean;
  htmlFor?: string;
  children?: Node;
  className?: string;
}) {
  return (
    <div className={`at-field${className ? " " + className : ""}`}>
      {label ? (
        <label className="at-label" htmlFor={htmlFor}>
          {label}
          {optional ? <span className="at-optional"> — {optional === true ? "optional" : optional}</span> : null}
        </label>
      ) : null}
      {lede ? <p className="at-fieldlede">{lede}</p> : null}
      {children}
      {hint ? <p className="at-hint">{hint}</p> : null}
    </div>
  );
}

/* --- SpaceFrame ---------------------------------------------------
   The Teaching and Admin spaces are the same frame: a full-bleed screen,
   whatever is waiting to be confirmed, the error and busy lines, then a
   tab strip and the tab's contents. Both built that by hand, which is how
   one of them came to show the busy line and the other not. */
/* --- TabTitle -----------------------------------------------------
   The name of the tab a page is, at its top (0.553): the heading size
   used inside Progress, held in place as the page scrolls (0.555). */
/* --- BrandMark -----------------------------------------------------
   The app's logo (0.664). In dark mode it is the four loops alone, with
   no tile behind them: on a dark page the tile only reads as a box (the
   owner's 1a). Both are in the page and the theme picks one, so a change
   of theme needs no reload and the mark never flashes the wrong one. The
   browser-tab icon and the installed app's icon keep the tile, since a
   phone always sets an app icon on a square of its own. */
export function BrandMark({ size, className = "at-brandmark" }: { size: number; className?: string }) {
  return (
    <>
      <img className={`${className} at-mark-tiled`} src="/logo.svg" alt="" width={size} height={size} />
      <img className={`${className} at-mark-loops`} src="/logo-loops.svg" alt="" width={size} height={size} />
    </>
  );
}

export function TabTitle({ children }: { children?: Node }) {
  /* Held at the top while the page scrolls under it (0.555), with the
     app's mark beside it and a rule beneath. Where you are sits at its
     right (0.601), for anyone with somewhere else to be. */
  const place = useContext(PlaceContext);
  return (
    <div className="at-pagetitle">
      <BrandMark size={28} />
      <h2 className="at-sectionhead">{children}</h2>
      {place}
    </div>
  );
}

export function SpaceFrame({ tabs, tab, onTab, error, busy, label = "Section", dialog, space, counts, children }: {
  tabs: [string, string, string?][];
  /** A number on a tab's button in the bar: what Teaching's To do holds,
      on Home (0.693). */
  counts?: Record<string, number>;
  /** Which of Teaching, Admin or Super admin this is. Each tab is headed
      with its own name (0.553); the mode itself is said by where you are,
      at the title's right (0.601), so it no longer prefixes the name. */
  space?: string;
  tab?: string;
  onTab: (key: string) => void;
  error?: Node;
  busy?: boolean;
  label?: string;
  dialog?: Node;
  children?: Node;
}) {
  /* The frame is a fixed panel that scrolls inside itself, so the page's
     own scroll position is not the one a tab change has to reset — this
     is. Switching tabs from halfway down a long list used to hand you the
     next tab already scrolled past its heading. */
  const bodyRef: React.MutableRefObject<HTMLDivElement | null> = useRef(null);
  useEffect(() => {
    if (bodyRef.current) bodyRef.current.scrollTop = 0;
  }, [tab]);

  /* "Working…" used to be a line in the flow above the tabs, which meant
     every arrival in a space shoved the tabs and everything under them
     down a notch and pulled them back up again a moment later. It is a
     passing remark about the app, not a part of the page, so it is said
     where the app's other passing remarks are said: in the snackbar's
     place, over the content, moving nothing. The confirmation that
     follows a slow save then lands in the same spot the waiting was in. */
  useWorking(busy);

  return (
    <div className="at-screen bare">
      {dialog}
      <div className="at-screenbody" ref={bodyRef}>
        <div className="at-screeninner">
          {/* No app name here (0.554): each tab is headed with its own name
              below. The space's sections are in the bar at the foot. */}
          <Notice kind="error">{error}</Notice>
          <Tabs tabs={tabs} value={tab} onChange={onTab} label={label} counts={counts} dock />
          {/* The tab's own name at the top (0.553), in the words of the bar.
              A screen opened over the tab covers it, with its own title. */}
          {space && tabs.find((t) => t[0] === tab) ? (
            <TabTitle>{(tabs.find((t) => t[0] === tab) as [string, string])[1]}</TabTitle>
          ) : null}
          {children}
        </div>
      </div>
    </div>
  );
}

/* --- language naming ----------------------------------------------
   Lived in spaces.tsx, so the trainer built its own "not set" fallback
   with a ternary and the two could disagree. */
/**
 * @param languages  Only the name is read.
 */
export function languageName(languages: Record<string, { name?: string }>, id?: LangId) {
  if (!id) return "Language not set";
  return ((languages || {})[id] || {}).name || id;
}

export function LanguageTag({ languages, id }: {
  languages: Record<string, { name?: string }>;
  id?: LangId;
}) {
  return <span className={`at-flag ${id ? "forms" : "flagged"}`}>{languageName(languages, id)}</span>;
}

/*
 * A card's own words, with any holes in them drawn as holes.
 *
 * A frame is listed as the card was written — a hole where a word goes —
 * and the hole is drawn the way the editor draws it, as a small pill with
 * the blank's name in it. The braces it is stored with are not shown: they
 * are a storage format, and 0.159 took them off the one screen a teacher
 * used to have to type them on, so a list that still printed them would be
 * the only place left in the app they appear.
 *
 * The name inside the pill is Latin sitting in the middle of the taught
 * script. Every size in the stylesheet was tuned by eye against Arabic,
 * and Latin fills far more of its em box than Arabic does, so Latin left
 * at a script-tuned size reads as the louder of the two. In a tile that is
 * exactly what happened: {{name}} came out larger and heavier than the
 * word it stood beside, and on a frame with two holes it took both lines
 * of the tile and pushed the Arabic off the end.
 *
 * The correction the app already has for this is --lscale, and it is used
 * here as a ratio rather than as a factor. --lscale applies to Latin sized
 * from the base, as the meaning and the romanisation are; a slot is Latin
 * sized from the *script's* em, which is already multiplied by --sscale.
 * Dividing by --sscale takes that multiplication back out, which is what
 * makes the rule right in a language whose script is itself Latin: in
 * Vietnamese --lscale and --sscale are the same number, the ratio is one,
 * and a slot stays exactly the size of the words either side of it.
 *
 * Not exported: it is how a card's words are drawn, not something a screen
 * composes. Anything outside this file that needs it wants CardTile.
 */
function Written({ text }: { text?: string | null }) {
  const runs = splitSlots(shownAlternatives(text));
  if (runs.length === 1 && !runs[0].slot) return <>{runs[0].text}</>;
  return (
    <>
      {runs.map((run, i) =>
        run.slot ? (
          <span className="at-slot" key={i}>
            {blankName(run.slot)}
          </span>
        ) : (
          <React.Fragment key={i}>{run.text}</React.Fragment>
        ),
      )}
    </>
  );
}

/* --- CardTile -----------------------------------------------------
   The student's card list and the teacher's card list had their own
   tiles built from the same classes, showing different things and
   counting forms two different ways. One tile, with what differs
   passed in. */
/**
 * The card is a form rather than a `Card` or an `Item`, because both
 * sides show these: only the wording is read, and that is all a form is.
 */
export function CardTile({ card, lang, showLat, meta, bar, actions, corner, onClick, className, standIn }: {
  /* A card, not one of its forms: the tile shows the card's own word —
     the first of them — and says what the card is called, which is a fact
     about the card. */
  card: Record<string, any>;
  lang?: Lang;
  showLat?: boolean;
  meta?: Node;
  /**
   * How far along the card is, where the list it is in is a list about
   * progress. A percentage, drawn and said.
   *
   * An object rather than a bare number, so nought per cent is a bar at
   * nought and not a tile with no bar at all — which is the one reading a
   * list of cards nobody has started would otherwise get.
   *
   * What the number means is the caller's to decide and the caller's to
   * label: this draws it.
   */
  bar?: { pct: number } | null;
  actions?: Node;
  /** Drawn in the tile's top corner rather than along its foot: a card's
      three dots (0.717), so the tile is the card and nothing under it. */
  corner?: Node;
  onClick?: () => void;
  className?: string;
  /** What goes in the meaning's place on a card with no meaning (0.733,
      the teacher's grids): its transliteration, or that it is a picture
      or a recording. See standIn in cards.ts. Left out, the line is blank. */
  standIn?: { kind: string; text: string } | null;
}) {
  const L = lang || LANGUAGES[DEFAULT_LANGUAGE];
  /* A conversation has no front of its own: its first line stands in for
     one, which is what a person recognises it by. Here rather than at each
     list, so every place cards are shown says the same thing about them —
     the tile with an empty face was the alternative. */
  /* One accepted answer of each kind, not all of them: see firstOfEach. */
  const lead = firstOfEach(leadOf(card));
  /* And one of the ten figures, which has no word: the figure is its face. */
  const face = isDialog(card) ? firstOfEach(linesOf(card)[0]).ar : lead.ar || String(card.numeral || "");
  return (
    <div
      className={`at-minicard${corner ? " cornered" : ""}${className ? " " + className : ""}`}
      /* Which card, for a test asking whether a question is about it: the
         words on the tile are not always on the question. */
      data-card={card.id || undefined}
      onClick={onClick}
      /*
       * A tile that opens something is something to press, and a keyboard
       * has to be able to reach it. Not a real <button>, because two of
       * these carry Edit and Delete inside them and a button holding
       * buttons is not a thing a browser can make sense of — so the role
       * and the two keys that go with it, by hand.
       *
       * The Progress screen is what made this show: the one keyboard-
       * reachable way into a card there was a tile in the deck sections,
       * and those are gone.
       */
      {...(onClick
        ? {
            role: "button",
            tabIndex: 0,
            onKeyDown: (e: React.KeyboardEvent) => {
              if (e.key !== "Enter" && e.key !== " ") return;
              /* Space scrolls the page otherwise, which is the one thing
                 a person pressing it here did not ask for. */
              e.preventDefault();
              onClick();
            },
          }
        : null)}
    >
      {/* And it says so. A conversation's face is somebody else's opening
          line, which on its own reads as a phrase card written oddly —
          this is the word that makes it one of the kinds of card rather
          than a puzzle. Only this kind is marked: word, phrase and
          sentence look like what they are, and a label on every tile is
          the small print this list was cleared of. */}
      {/* Which of the two kinds of scene, which says more on a tile than
          that it is a scene at all. */}
      {isDialog(card) ? <div className="at-minikind">{isText(card) ? "Text" : "Conversation"}</div> : null}
      {/* Its own direction as well as its own lettering (0.758): the
          stylesheet reads the direction from --sdir, which the screen sets
          from the teacher's own language, so a Vietnamese card under an
          Arabic-speaking teacher ran right to left — invisible on "Mì khô",
          plain on anything with a comma or an ellipsis in it. */}
      <div className="ar" lang={L.id} dir={L.direction}
        style={{ ...(L.fontStack ? { fontFamily: L.fontStack } : null), ...scriptVars(L), "--sdir": L.direction || "ltr" } as React.CSSProperties}>
        <Written text={face} />
      </div>
      {/* The meaning and the romanisation leave the same holes the script
          does — every field with words in it leaves the same blanks — so
          they are drawn the same way, and a tile shows one card rather
          than a frame beside two lines of braces. */}
      {/*
        * A name, where the card has one, takes the meaning's line.
        *
        * A verb in a language with no infinitive is saved as the form a
        * dictionary lists, so its meaning reads "he ate" — one cell of its
        * table rather than the verb. Where the teacher has said what to call
        * it, the name is the card's meaning now, and "he ate" beside "to
        * eat" reads as a correction of it.
        *
        * In the meaning's place and the meaning's style, not as a headline
        * above the script: a bold name on top made named tiles taller and
        * louder than every other tile in the list, and the script is what
        * the list is for. `dir="auto"` because a name is whatever the
        * teacher typed — "to eat" as often as the verbal noun in the taught
        * script.
        */}
      {card.name
        ? <div className="at-minien at-mininame" dir="auto">{asMeaning(card.name)}</div>
        : !lead.en && standIn
        ? standIn.kind === "lat"
          ? <div className="at-minien standin"><i>{standIn.text}</i></div>
          : <div className="at-minien standin"><Icon name={standIn.kind === "picture" ? "image" : "play"} size={14} /> {standIn.text}</div>
        : <div className="at-minien"><Written text={asMeaning(lead.en)} /></div>}
      {showLat && lead.lat ? <div className="at-minilat"><Written text={lead.lat} /></div> : null}
      {/* One line of small print, and the caller decides what it says.
          It used to carry the language, the decks the card was in, how
          many forms it had and how many recordings — four facts in a
          tile you are scanning past, none of them what you came to the
          list for. */}
      {meta ? <div className="at-minimeta">{meta}</div> : null}
      {/* And how far along it is, where that is what the list is about.
          The number is written out and the bar is the same number drawn,
          so a screen reader is told once — the bar is scenery, the way the
          deck bars on Progress are. */}
      {bar ? (
        <div className="at-minibar">
          <span className="at-minibarrail" aria-hidden="true">
            <span style={{ width: `${bar.pct}%` }} />
          </span>
          <b>{bar.pct}%</b>
        </div>
      ) : null}
      {actions ? <div className="at-miniacts">{actions}</div> : null}
      {corner ? <div className="at-minicorner">{corner}</div> : null}
    </div>
  );
}

/* --- what can be wrong with a question ----------------------------
 *
 * Four things, each shown as a card: a title saying what is wrong, and a
 * line saying when to pick it — three complaints, and one that is not a
 * complaint at all but the learner saying a question was beneath them. The list was four one-line labels, and two
 * of them were guesses about what a label meant — "The check was too
 * strict" describes the marking rather than the complaint, and someone
 * whose recording was silent had to choose between "the card's data" and
 * "something else" with nothing to go on. A sentence under each title
 * costs a line and removes the guessing, which is what makes the reports
 * worth reading at the other end.
 *
 * Here rather than in the trainer because both ends need it: the learner
 * picks from this list, and Admin → Flags names what they picked. Two
 * copies of it would be two vocabularies for one thing, and the admin one
 * would be the one that went stale.
 *
 * `fixes` marks the option that also overturns the marking; `asks` marks
 * the one that cannot be sent without the learner's own words, because it
 * covers everything not listed. Every option takes words — the box is
 * shared by all four — but only that one needs them. `lifts` marks the one
 * that is the learner's own shortcut rather than a report: it moves the
 * form that was asked up a level of its ladder, on this device, and is
 * sent to nobody unless the learner wrote something with it.
 */
export const FLAG_KINDS: { key: FlagKind; title: string; what: string; fixes?: boolean; asks?: boolean; lifts?: boolean }[] = [
  {
    key: "strict",
    title: "My answer should have been accepted",
    what: "What you typed means the same thing, and the check marked it wrong.",
    fixes: true,
  },
  {
    key: "data",
    title: "The card's data is incorrect",
    what: "The word, its meaning, one of its forms or its recording is wrong.",
  },
  {
    key: "easy",
    title: "This was too easy",
    what: "By flagging this exercise as too easy, we'll automatically graduate this card to the next level",
    lifts: true,
  },
  {
    key: "other",
    title: "Something else",
    what: "Anything the ones above don't cover. Tell us what happened below.",
    asks: true,
  },
];

/* Long enough for a paragraph explaining what went wrong, short enough
   that the report stays a report. The server enforces the same number. */
export const FLAG_NOTE_MAX = 500;

/* What a flag of this kind is called, for a screen showing one that was
   sent by somebody else. Falls back to the stored key rather than to
   nothing: a kind this build does not know about is still a report. */
export function flagTitle(kind: string) {
  const found = FLAG_KINDS.find((k) => k.key === kind);
  return found ? found.title : String(kind || "Something else");
}

/*
 * Feedback about the app itself (0.552), sent from the You menu. The same
 * screen as flagging a question, with these two options in place of the
 * four about a card. Read by the App admin alone, in Super admin → Reports.
 * Both take the person's own words: the option alone says nothing anybody
 * could act on.
 */
export type FeedbackKind = "broken" | "idea" | "content";
export const FEEDBACK_KINDS: { key: FeedbackKind; title: string; what: string; asks: true }[] = [
  {
    key: "broken",
    title: "Something isn't working properly",
    what: "Something went wrong, looks broken, or didn't do what you expected.",
    asks: true,
  },
  {
    key: "idea",
    title: "I have an idea of something to improve",
    what: "Something new the app could do, or a way to make it easier to use.",
    asks: true,
  },
  {
    key: "content",
    title: "Something here shouldn't be in the app",
    what: "Offensive or unsafe material, or somebody's work used without permission. It goes to whoever runs ManyTongues, not to your teacher.",
    asks: true,
  },
];
export function feedbackTitle(kind: string) {
  const found = FEEDBACK_KINDS.find((k) => k.key === kind);
  return found ? found.title : String(kind || "Feedback");
}

/* --- the two speeds a word is recorded at -------------------------
 *
 * `CLIP_KINDS` is in card-facts.ts, with the rest of what a card holds, and
 * re-exported here: both ends need it — the teacher records against these
 * and the learner's card shows what it got under the same names — and a
 * pure module is where a read-out's list of fields can reach it.
 */
export { CLIP_KINDS };

/* Every recording on one form, named by the speed it was made at, in the
   shape ClipList reads. Numbered only where there is more than one of a
   speed — "Slow" alone says more than "Slow 1". The speed is carried as
   well as written into the label, because the app has to sort recordings by
   it and reading a label back is not sorting, it is guessing. */
export function clipsOf(form?: { clips?: string[]; slowClips?: string[] }) {
  const out: { id: string; label: string; speed: "regular" | "slow" }[] = [];
  for (const kind of CLIP_KINDS) {
    const list = (form && form[kind.key]) || [];
    const speed = kind.key === "slowClips" ? "slow" : "regular";
    for (let i = 0; i < list.length; i++) {
      out.push({
        id: list[i],
        label: list.length > 1 ? `${kind.short} ${i + 1}` : kind.short,
        speed,
      });
    }
  }
  return out;
}

/* The same, with who is speaking on each where the teacher said (0.629):
   "Recorded by" and the name, beside the speed. For the screens that list
   a form's recordings; a question's player reads `voices` itself. */
export function voicedClips(form?: { clips?: string[]; slowClips?: string[]; voices?: Record<string, string> }) {
  const voices = (form && form.voices) || {};
  return clipsOf(form).map((c) => {
    const { name, accent } = voiceOn(c.id, voices[c.id] || "");
    return name || accent ? { ...c, label: [c.label, name && `Recorded by ${name}`, accent].filter(Boolean).join(" · ") } : c;
  });
}

/* Whether a form has any recording at all, whichever speed it is at. */
export const formHasAudio = (form?: { clips?: string[]; slowClips?: string[] }) =>
  CLIP_KINDS.some((k) => ((form && form[k.key]) || []).length > 0) || !!pairSeq(form);

/* Every recording a whole card refers to, its other forms included — for
   the places that care about the bytes rather than about the card: a backup
   checking that nothing it names is missing. */
export function clipHashes(card: {
  clips?: string[];
  slowClips?: string[];
  subs?: { clips?: string[], slowClips?: string[] }[];
  song?: unknown;
}) {
  const on = (form: { clips?: string[]; slowClips?: string[] }) => CLIP_KINDS.flatMap((k) => form[k.key] || []).concat(wordClipsIn(form));
  /* And a text's song, which a backup holds as it holds a recording (0.843).
     Both callers check a backup; neither downloads anything. */
  const song = songOf(card);
  return formsOf(card).flatMap(on).concat(song ? [song.clip] : []);
}

/* A stored recording or song, as the bytes it is (moved here in 0.843, so a
   teacher's screen can play a song it fetched back). Some phones report no
   type for a recording, which is why one is guessed. */
export function base64ToBlob(dataUrl: unknown) {
  const [head, body] = String(dataUrl).split(",");
  const mime = (head.match(/data:([^;]+)/) || [])[1] || "audio/webm";
  const bin = atob(body || "");
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new Blob([bytes], { type: mime });
}

/* --- shortDate ----------------------------------------------------
   A date small enough for the foot of a tile. The year is left off when
   it is this one, because "6 Sep" is what you would say out loud and the
   year only earns its space when it is not the obvious one. */
export function shortDate(ms?: Millis) {
  if (!ms) return "";
  const d = new Date(ms);
  if (Number.isNaN(d.getTime())) return "";
  const sameYear = d.getFullYear() === new Date().getFullYear();
  return d.toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    ...(sameYear ? null : { year: "numeric" }),
  });
}

/* The same date with the time on it, for the places where "which day" is
   not enough — an administrator asking whether somebody has opened the app
   since being told to wants the hour, not the date. Empty for a moment
   that never happened, so the caller decides what to say instead. */
export function dateTime(ms?: Millis) {
  if (!ms) return "";
  const d = new Date(ms);
  if (Number.isNaN(d.getTime())) return "";
  return `${shortDate(ms)}, ${d.toLocaleTimeString(undefined, {
    hour: "numeric",
    minute: "2-digit",
  })}`;
}

/* --- useClipPlayer ------------------------------------------------
   One audio element, one object URL, one state machine. There were
   three copies of this, and every fix — the leaked URL, the missing
   error handler — had to be made in each of them separately. */
/* --- Tile ---------------------------------------------------------
   The deck and course tile. Lived in spaces.tsx, which meant the one
   library the docs point at did not actually hold it. */
export function Tile({ title, badge, meta, onOpen, actions, footer, note }: {
  title?: Node;
  /** A small label right after the title, such as a module's kind
      (0.729). It sits beside the title, not inside it, so the title's
      text stays the name alone. */
  badge?: Node;
  meta?: Node;
  onOpen?: () => void;
  actions?: Node;
  footer?: Node;
  /** A line straight under the title, inside the title's column, where
      `footer` sits under the whole row (0.715). */
  note?: Node;
}) {
  return (
    /* data-open marks a tile that actually opens something, so only those
       get the hover treatment. */
    <div className="at-deckcard" onClick={onOpen} data-open={onOpen ? "" : undefined}>
      <div className="at-deckrow2">
        <div className="at-deckmain">
          {badge ? (
            <div className="at-decktitlerow">
              <div className="at-decktitle">{title}</div>
              {badge}
            </div>
          ) : (
            <div className="at-decktitle">{title}</div>
          )}
          {meta ? <div className="at-deckmeta">{meta}</div> : null}
          {note}
        </div>
        {actions ? <div className="at-deckacts">{actions}</div> : null}
      </div>
      {footer}
    </div>
  );
}

/* The line at the foot of a tile: whether anyone can see it. No rule over
   it since 0.715 (the owner's wish), so it reads as part of the tile's
   text rather than a separate strip. Said in words
   alone — a green or grey dot beside them repeated the sentence in a code
   nobody had been told. `live` is kept on the element for anything that
   wants to tell the two apart. */
export function TileNote({ live, children }: { live?: boolean; children?: Node }) {
  return (
    <div className={`at-reach${live ? " live" : ""}`}>
      <span className="at-reachtext">{children}</span>
    </div>
  );
}

/** @param load  Absent on a read-only list. */
export function useClipPlayer(load?: (hash: string) => Promise<string | null>) {
  const [state, setState] = useState("idle"); // idle | loading | playing | missing
  const audio: React.MutableRefObject<HTMLAudioElement | null> = useRef(null);
  const url = useRef("");

  const release = () => {
    if (url.current && url.current.startsWith("blob:")) URL.revokeObjectURL(url.current);
    url.current = "";
  };

  useEffect(
    () => () => {
      if (audio.current) audio.current.pause();
      audio.current = null;
      release();
    },
    []
  );

  const play = async (id: string) => {
    if (state === "playing") {
      if (audio.current) audio.current.pause();
      setState("idle");
      return;
    }
    setState("loading");
    let src = null;
    try {
      src = load ? await load(id) : null;
    } catch (e) {
      src = null;
    }
    if (!src) {
      setState("missing");
      return;
    }
    if (!audio.current) audio.current = new Audio();
    const el = audio.current;
    el.onended = () => setState("idle");
    el.onpause = () => setState((v) => (v === "playing" ? "idle" : v));
    el.onplaying = () => setState("playing");
    el.onerror = () => setState("missing");
    release();
    url.current = src;
    el.src = src;
    try {
      await el.play();
      setState("playing");
    } catch (e) {
      // Autoplay refused until the page has been interacted with.
      setState("idle");
    }
  };

  return { state, play, playing: state === "playing", reset: () => setState("idle") };
}

/*
 * A text's song (0.843): one long music file, played with a bar to drag
 * and ten seconds back or forward. New rather than a change to AudioPrompt,
 * which plays a word's few seconds at two speeds and has no use for a bar;
 * the two would only have grown each other's conditions.
 *
 * Nothing is fetched until the person presses play: a song is megabytes,
 * and a learner's phone gets it only when they ask for it. The loader is
 * passed in, as AudioPrompt's is, because a learner's device plays its own
 * copy and a teacher's screen the server's.
 */
export type SongPlayer = {
  state: "idle" | "loading" | "paused" | "playing" | "missing";
  /** Seconds, as it plays. */
  time: number;
  /** The song's length: the file's once loaded, the card's before. */
  secs: number;
  loaded: boolean;
  /** Play or pause; the first call fetches. */
  toggle: () => void;
  /** Clamped to the song; ignored until it is loaded. */
  seek: (t: number) => void;
  skip: (d: number) => void;
  /** Go to t and play from there, fetching first if need be (0.845). */
  playFrom: (t: number) => void;
  /** Play at this speed, 1 being as recorded (0.848). */
  setRate: (r: number) => void;
};

export function useSong(
  song: { clip: string; secs: number } | null,
  load: (clip: string) => Promise<string | null>,
  opts?: { from?: number },
): SongPlayer {
  const [state, setState] = useState<SongPlayer["state"]>("idle");
  const [time, setTime] = useState(0);
  const [length, setLength] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const audio = useRef<HTMLAudioElement | null>(null);
  const url = useRef("");
  /* Where the next fetch starts, when a line asked for it (0.845). */
  const startAt = useRef<number | null>(null);
  const rate = useRef(1);
  const clip = song ? song.clip : "";
  const from = opts && opts.from && opts.from > 0 ? opts.from : 0;
  const secs = length > 0 ? length : song ? song.secs : 0;

  const drop = () => {
    const el = audio.current;
    if (el) {
      el.pause();
      el.removeAttribute("src");
    }
    audio.current = null;
    if (url.current.startsWith("blob:")) URL.revokeObjectURL(url.current);
    url.current = "";
  };
  /* Another song, or leaving: stop, and start clean. */
  useEffect(() => {
    setState("idle");
    setTime(0);
    setLength(0);
    setLoaded(false);
    return drop;
  }, [clip]);

  const start = async () => {
    if (!clip) return;
    drop();
    setLoaded(false);
    setState("loading");
    let src: string | null = null;
    try {
      src = await load(clip);
    } catch (e) {
      src = null;
    }
    if (!src) {
      setState("missing");
      return;
    }
    const el = new Audio();
    audio.current = el;
    url.current = src;
    el.preload = "auto";
    el.playbackRate = rate.current;
    el.addEventListener("timeupdate", () => setTime(el.currentTime || 0));
    el.addEventListener("playing", () => setState("playing"));
    el.addEventListener("pause", () => setState((v) => (v === "missing" ? v : "paused")));
    el.addEventListener("ended", () => {
      setTime(el.currentTime || 0);
      setState("paused");
    });
    el.addEventListener("error", () => setState("missing"));
    const measure = () => {
      if (Number.isFinite(el.duration) && el.duration > 0) setLength(el.duration);
    };
    el.addEventListener("durationchange", measure);
    const first = startAt.current !== null ? startAt.current : from;
    startAt.current = null;
    el.addEventListener("loadedmetadata", () => {
      measure();
      if (first > 0) el.currentTime = first;
    });
    el.src = src;
    setLoaded(true);
    try {
      await el.play();
    } catch (e) {
      /* An iPhone refuses to start audio when the tap was long ago, and a
         big song takes a while to arrive. It is here now: the next tap
         plays at once, so nothing needs saying. */
      if (audio.current === el) setState("paused");
    }
  };

  const toggle = () => {
    const el = audio.current;
    if (state === "loading") return;
    if (!el || state === "missing" || state === "idle") {
      void start();
      return;
    }
    if (el.paused) {
      el.play().catch(() => setState("paused"));
    } else el.pause();
  };
  const seek = (t: number) => {
    const el = audio.current;
    if (!el || !loaded) return;
    const to = Math.max(0, Math.min(secs || 0, t));
    el.currentTime = to;
    setTime(to);
  };
  const playFrom = (t: number) => {
    const el = audio.current;
    if (state === "loading") return;
    if (!el || !loaded || state === "missing" || state === "idle") {
      startAt.current = Math.max(0, t);
      void start();
      return;
    }
    seek(t);
    if (el.paused) el.play().catch(() => setState("paused"));
  };
  const setRate = (r: number) => {
    rate.current = r > 0 ? r : 1;
    if (audio.current) audio.current.playbackRate = rate.current;
  };
  return { state, time, secs, loaded, toggle, seek, skip: (d: number) => seek(time + d), playFrom, setRate };
}


/*
 * A press on a player leaves the focus where it is (0.915), so the keyboard
 * on a phone stays up while a recording is listened to and the caret stays
 * where it was. The press still clicks. A slider is let through: cancelling
 * its press would stop it being dragged.
 */
const keepFocus = (e: React.MouseEvent) => {
  if ((e.target as HTMLElement).tagName !== "INPUT") e.preventDefault();
};

/* The player a text's song is heard through (0.843). Always left to right:
   it is a timeline, whatever language the text is in. */
export function SongBar({ player, name, controls, title, lead = false, "data-el": el }: {
  player: SongPlayer;
  name?: string;
  /* Buttons that take the place of the ten-second skips, for a timed
     song (0.845): play shares their row, and the bar has one of its own.
     Drawn by the caller, which names them. */
  controls?: React.ReactNode;
  /* Over the player, where the song is what the screen is for (0.845). */
  title?: React.ReactNode;
  /* The song is what the screen is for: a bigger play (0.845). */
  lead?: boolean;
  "data-el"?: string;
}) {
  const { state, time, secs, loaded } = player;
  const playing = state === "playing";
  const play = (
    <IconButton
      icon={playing ? "pause" : "play"}
      label={playing ? "Pause the song" : "Play the song"}
      className="at-songplay"
      onClick={player.toggle}
      disabled={state === "loading"}
    />
  );
  const bar = (
    <input
      type="range"
      className="at-songbar"
      min={0}
      max={Math.max(1, Math.round(secs))}
      step={1}
      value={Math.min(Math.round(time), Math.max(1, Math.round(secs)))}
      aria-label="Where the song is"
      aria-valuetext={`${clock(time)} of ${clock(secs)}`}
      disabled={!loaded}
      onChange={(e) => player.seek(Number(e.target.value))}
    />
  );
  return (
    <div className={`at-song${lead ? " lead" : ""}`} data-el={el} dir="ltr" onMouseDown={keepFocus}>
      {title}
      {controls ? (
        <>
          <div className="at-songrow">
            {play}
            {controls}
          </div>
          <div className="at-songrow">{bar}</div>
        </>
      ) : (
        <div className="at-songrow">
          {play}
          <Button variant="ghost" size="sm" className="at-songskip" aria-label="Back 10 seconds" disabled={!loaded}
            onClick={() => player.skip(-10)}>
            −10
          </Button>
          {bar}
          <Button variant="ghost" size="sm" className="at-songskip" aria-label="Forward 10 seconds" disabled={!loaded}
            onClick={() => player.skip(10)}>
            +10
          </Button>
        </div>
      )}
      <div className="at-songfoot">
        {name && !title ? <span className="at-songname">{name}</span> : null}
        <span className="at-songtime">{`${clock(time)} / ${clock(secs)}`}</span>
      </div>
      {state === "loading" ? (
        <p className="at-songnote" role="status">Getting the song…</p>
      ) : state === "missing" ? (
        <p className="at-songnote" role="status">The song couldn't be fetched. Try again when you're online.</p>
      ) : null}
    </div>
  );
}

/* A song as a card's page reads it: its name and length, and the server's
   copy to hear, fetched on the first press of play. */
const serverSong = async (hash: string) => {
  const r = await API.getClip(hash, true);
  const blob = r && r.data ? base64ToBlob(r.data) : null;
  return blob ? URL.createObjectURL(blob) : null;
};

export function ReadSong({ song, load = serverSong }: {
  song: { clip: string; name: string; secs: number };
  load?: (hash: string) => Promise<string | null>;
}) {
  const player = useSong(song, load);
  return (
    <>
      <ReadRow label="Song">{`${song.name} · ${clock(song.secs)}`}</ReadRow>
      <SongBar player={player} />
    </>
  );
}

const NO_PROMPT_RECS: any[] = [];
/* How long a recording may take to arrive before the player says it is
   loading. One already on the phone arrives within a frame or two, and
   saying so for that long was a flash (0.900). */
const SAY_LOADING_MS = 400;

/* A recording to listen to, at one speed or both — the player a practice
   question opens with, and a teacher's card being read. */
export function AudioPrompt({ recs, autoPlay, autoPlayIn = 0, lead = "regular", after, load, compact = false, said = "" }: {
  /** Where a recording's playable address comes from: this device's copy
      in a session, the server's on a teacher's card. */
  load?: (id: string) => Promise<string | null>;
  /** A card being read: the same Regular and Slow, at a button's size,
      for the end of a line rather than a row of their own. */
  compact?: boolean;
  /** How the recording is said, written on the first button of a compact
      one: the words are then what is pressed to hear them (0.917). */
  said?: string;
  recs?: any[];
  autoPlay?: boolean;
  /** How long to wait before it plays by itself, in milliseconds. */
  autoPlayIn?: number;
  lead?: "regular" | "slow";
  /**
   * Recordings to play straight after the one that was started.
   *
   * The one place two clips are ever joined: a time may be its hour and
   * its minutes said one after the other, because a teacher records the
   * words and not the nine hundred times a clock can show. Played in
   * order rather than stitched — the join is where a dialect lives, and a
   * stitched clip teaches the wrong sound.
   */
  after?: string[];
}) {
  const [idx, setIdx] = useState(0);
  /* idle | fetching | loading | playing | missing. Fetching looks like
     idle; it becomes loading once it has gone on long enough to say so. */
  const [state, setState] = useState("idle");
  const audioRef: React.MutableRefObject<HTMLAudioElement | null> = useRef(null);
  const urlRef = useRef("");
  /* Whether a clip is finishing so the next can start. Held apart from
     the state because the browser reports the gap between two clips as a
     pause, and a pause between them is not the player stopping. */
  const chaining = useRef(false);
  /* Which showing of the player this is, moved on when it goes: a clip
     still being fetched when the learner has gone on to the next question
     must not start over it. */
  const showing = useRef(0);
  const list = recs || NO_PROMPT_RECS;
  /* Which recordings this is showing, as one string, so the reset below
     fires when any of them changes and not only the first. */
  const signature = list.map((r) => r.id).concat(after || []).join("|");

  /*
   * At most one of each speed, and the ordinary one first.
   *
   * A card may hold several takes at either speed — a teacher recording
   * twice to get it right leaves both — and a question is not the place to
   * choose between them: what a learner wants here is this word, and this
   * word said slowly, not a numbered rank of the takes that exist. The rest
   * are still on the card, and the teacher's screen still lists them all.
   */
  const iReg = list.findIndex((r) => r.speed !== "slow");
  const iSlow = list.findIndex((r) => r.speed === "slow");
  const takes: { i: number, slow: boolean }[] = [];
  if (iReg >= 0) takes.push({ i: iReg, slow: false });
  if (iSlow >= 0) takes.push({ i: iSlow, slow: true });
  /* A card with nothing but slow recordings would otherwise show none. */
  if (!takes.length && list.length) takes.push({ i: 0, slow: false });
  /* A card being read shows every take, regular ones first. */
  if (compact) {
    takes.length = 0;
    list.forEach((r, i) => takes.push({ i, slow: r.speed === "slow" }));
    takes.sort((a, b) => Number(a.slow) - Number(b.slow) || a.i - b.i);
  }
  /* The one the card's progress asks for, if the card has it: a lead that
     is not there is not a lead, and the other one is then the whole
     offering rather than a quiet second choice. */
  const leadSlow = lead === "slow" && iSlow >= 0;
  /* The one being led with goes first. The pair is built ordinary-then-slow
     because that is the order they are recorded in; what is read left to
     right is which of them this question is about. */
  if (leadSlow) takes.reverse();
  const opens = takes.length ? takes[0].i : 0;

  const releaseUrl = () => {
    if (urlRef.current && urlRef.current.startsWith("blob:")) URL.revokeObjectURL(urlRef.current);
    urlRef.current = "";
  };

  /* Stop where it is. The button has said Pause since the icons went in and
     did not: pressing it called play again, which loaded the clip afresh
     and started it over — the one thing "pause" cannot mean. */
  const pause = () => {
    if (audioRef.current) audioRef.current.pause();
    setState("idle");
  };

  const play = useCallback(
    async (i: number) => {
      const rec = list[i];
      if (!rec) return;
      setState("fetching");
      const mine = showing.current;
      const slowly = window.setTimeout(() => {
        if (mine === showing.current) setState((v) => (v === "fetching" ? "loading" : v));
      }, SAY_LOADING_MS);
      let url: string | null;
      try {
        url = await (load || serverClipUrl)(rec.id);
      } finally {
        window.clearTimeout(slowly);
      }
      if (mine !== showing.current) return;
      if (!url) {
        setState("missing");
        return;
      }
      if (!audioRef.current) audioRef.current = new Audio();
      const el = audioRef.current;
      releaseUrl();
      urlRef.current = url;
      el.src = url;
      /* One clip, or a clip and then the rest of them. */
      const queue = (after || []).slice();
      el.onended = async () => {
        const next = queue.shift();
        if (!next) {
          chaining.current = false;
          setState("idle");
          return;
        }
        chaining.current = true;
        const nextUrl = await (load || serverClipUrl)(next);
        if (mine !== showing.current) return;
        if (!nextUrl) {
          chaining.current = false;
          setState("idle");
          return;
        }
        releaseUrl();
        urlRef.current = nextUrl;
        el.src = nextUrl;
        try {
          await el.play();
        } catch (e) {
          chaining.current = false;
          setState("idle");
        }
      };
      /* Paused by anything else — the other button taking the element, a
         headset, the phone's own controls — reads the same as pausing here.
         Only ever a step down from playing, so it cannot undo the state a
         moment before the clip starts. */
      el.onpause = () => {
        if (chaining.current) return;
        setState((v) => (v === "playing" ? "idle" : v));
      };
      /* A clip that cannot be decoded used to leave the button on "playing"
         for good; now it reads as missing, which is what it is. */
      el.onerror = () => {
        noteError("recording would not play (missing)");
        setState("missing");
      };
      try {
        await el.play();
        setState("playing");
      } catch (e) {
        // Browsers block autoplay until you've interacted with the page.
        setState("idle");
      }
    },
  /* The signature is the identity of the list, and the reason it
     exists: `list` is rebuilt on every render, so depending on it
     would rebuild the player between every keystroke. */
  // eslint-disable-next-line react-hooks/exhaustive-deps
    [signature]
  );

  useEffect(() => {
    setIdx(opens);
    setState("idle");
    /* The ordinary speed is what plays by itself: the slow one is a thing
       to reach for, not the question as it is asked. */
    const wait = autoPlay && autoPlayIn > 0 ? window.setTimeout(() => play(opens), autoPlayIn) : 0;
    if (autoPlay && !wait) play(opens);
    return () => {
      showing.current += 1;
      if (wait) window.clearTimeout(wait);
      if (audioRef.current) audioRef.current.pause();
      releaseUrl();
    };
  /* Same again: a new clip list with the same contents must not
     restart playback. autoPlay and play are read on purpose from the
     render that changed the signature. */
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signature]);

  if (!list.length && said) return <span className="at-vlat">{said}</span>;
  if (!list.length) return compact ? null : <Notice kind="warn">No recording for this form.</Notice>;

  /* Read (0.760, the owner's 12a and 13a): a button per take. Regular ones
     are numbered when there are several; a slow one says Slow, with its
     number when there are several slow ones, and has a dashed edge. */
  const nthOf = (i: number, slow: boolean) => {
    const same = takes.filter((x) => x.slow === slow);
    return same.length > 1 ? same.findIndex((x) => x.i === i) + 1 : 0;
  };

  return (
    <div className={`at-playrow${takes.length > 1 ? " twin" : ""}${compact ? " compact" : ""}`} onMouseDown={keepFocus}>
      {takes.map(({ i, slow }, nth) => {
        const mine = idx === i;
        /* The words stay on the button whatever becomes of the clip. */
        const words = compact && nth === 0 ? said : "";
        const gone = mine && state === "missing";
        return (
          <Pressable
            key={list[i].id}
            aria-label={words
              ? `Play ${words}${gone ? ", not on this device" : ""}`
              : compact
              ? `${slow ? "Slow" : "Regular"}${nthOf(i, slow) > 1 ? `, take ${nthOf(i, slow)}` : ""}`
              : undefined}
            className={`at-playbig${takes.length > 1 ? " twin" : ""}${
              takes.length > 1 && slow !== leadSlow ? " quiet" : ""
            }${compact && slow ? " slow" : ""}${words ? " said" : ""}${words && gone ? " gone" : ""}${compact && mine && state === "loading" ? " waiting" : ""}`}
            aria-busy={mine && state === "loading" ? true : undefined}
            onClick={() => {
              /* Pressing the one that is playing stops it; pressing the
                 other switches to it. */
              if (mine && state === "playing") {
                pause();
                return;
              }
              setIdx(i);
              play(i);
            }}
          >
            {/* The icon is the target on a phone, so it is sized like one
                rather than like a glyph sitting in the label's line — and
                it is what tells the two apart at a glance, the label being
                the thing you read second. */}
            <span className="dot">
              <Icon
                name={mine && state === "playing" ? "pause" : slow && !compact ? "slow" : "play"}
                /* Smaller on the one taking the narrower third of the row,
                   so what it holds is in proportion to the room it has. */
                size={compact ? 18 : takes.length > 1 && slow !== leadSlow ? 26 : 36}
              />
            </span>
            {/* A small one has no room for the word: it grew to twice its
                width and back. Its icon pulses instead. */}
            {words
              ? <span className="at-vlat">{words}</span>
              : mine && state === "loading" && !compact
              ? "Loading"
              : mine && state === "missing"
              ? "Not on this device"
              : compact
              ? [slow ? "Slow" : "", nthOf(i, slow) ? String(nthOf(i, slow)) : ""].filter(Boolean).join(" ")
              : slow
              ? "Slow"
              : takes.length > 1
              ? "Regular"
              : "Play"}
          </Pressable>
        );
      })}
    </div>
  );
}

/* The button that goes with it, so play/pause looks the same wherever
   a recording appears. */
export function PlayButton({ state, onClick, className = "", label = "Play" }: {
  state?: "idle" | "loading" | "playing" | "missing";
  onClick?: () => void;
  className?: string;
  label?: string;
}) {
  return (
    /* Pressable, so a recording plays on a locked card too. */
    <Pressable
      className={className || "at-clipplay"}
      onClick={onClick}
      disabled={state === "loading"}
      aria-label={state === "playing" ? "Pause" : label}
      title={state === "playing" ? "Pause" : label}
    >
      <Icon name={state === "playing" ? "pause" : "play"} />
    </Pressable>
  );
}

/* Clips may be plain ids or objects carrying their own label. */
/**
 * @param props  Read-only lists — a card's own recordings — pass no loader.
 */
export function ClipList({ clips, onChange, onName, onAgain, load }: {
  clips?: (string | { id: string, label?: string, named?: boolean })[];
  onChange?: (clips: (string | { id: string, label?: string })[]) => void;
  /** Puts a panel on each, for saying who is speaking on it (0.887). */
  onName?: (id: string) => void;
  /** And for making it again, in its place (0.912). */
  onAgain?: (id: string) => void;
  load?: (hash: string) => Promise<string | null>;
}) {
  const list = clips || [];
  if (!list.length) return null;
  return (
    <div className="at-cliplist">
      {list.map((clip, i) => {
        const id = typeof clip === "string" ? clip : clip.id;
        const label = typeof clip === "string" ? null : clip.label;
        return (
          <React.Fragment key={id}>
            <ClipRow
              hash={id}
              label={label}
              index={i}
              load={load}
              onName={onName ? () => onName(id) : undefined}
              onAgain={onAgain ? () => onAgain(id) : undefined}
              named={typeof clip !== "string" && !!clip.named}
              onRemove={
                onChange
                  ? () =>
                      onChange(
                        list.filter((c) => (typeof c === "string" ? c !== id : c.id !== id))
                      )
                  : undefined
              }
            />
            {/* Said beside the recording itself, in the editor and on the
                card's own screen alike — see setLostRecordings. */}
            {isLostRecording(id) && (
              <p className="at-hint at-lostclip">This recording is missing. Record it again.</p>
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
}

const PAGE_SIZE = 120;

/*
 * The two ways a card list can be drawn, which its view button switches
 * between: a grid of tiles, for browsing, and a table, for comparing.
 *
 * There were four until 0.714 — small and large grids, a line per card, and
 * the table. The owner's wish (1a) was one view for each job and nothing
 * twice: the large grid was the small one bigger, and the line was the
 * table's first two columns. What goes in the table is the list's to say —
 * see CardViews.
 */
export type ListView = "small" | "table";
const VIEWS: { id: ListView; name: string; icon: string }[] = [
  { id: "small", name: "Grid", icon: "viewSmall" },
  { id: "table", name: "Table", icon: "viewTable" },
];

/*
 * What a list draws a card as, in the table.
 *
 * `cells` are the table's, by the key of each of `columns`. `open` is what
 * pressing the row does — what pressing the tile does — and `actions` sit at
 * the end of it, as they sit on a tile.
 */
export interface CardRow {
  cells: Record<string, Node>;
  open?: () => void;
  actions?: Node;
  /** What the phone's list says under the meaning where `decks` is empty
      (0.733): "In no module", for a card; left out for a word set, whose
      line then holds only its badge. */
  noDecks?: string;
}
export interface CardViews<T> {
  /** Which list this is, for remembering the view it was left at. */
  key: string;
  columns: { key: string; label: string }[];
  row: (item: T) => CardRow;
}

/* Kept on the device rather than in the synced settings: how a teacher
   wants a list drawn is about this screen and these eyes, not about the
   material, and settings sync whole — a write here would hand this
   device's theme and keyboard to every other one. And kept per list: a
   table suits the whole collection and a grid suits one deck.

   A device left at a view that has gone opens at the one that took over
   its job (0.714): the large grid at the grid, the list at the table. */
const VIEW_KEY = "arabic-trainer-view:";
function loadView(list: string): ListView {
  try {
    const said = localStorage.getItem(VIEW_KEY + list);
    if (VIEWS.some((v) => v.id === said)) return said as ListView;
    return said === "list" ? "table" : "small";
  } catch (e) {
    return "small";
  }
}
function saveView(list: string, view: ListView) {
  try {
    localStorage.setItem(VIEW_KEY + list, view);
  } catch (e) {
    /* private browsing; it lasts as long as the app is open */
  }
}

/* What a card is, as the filter and the table say it: the three kinds a
   teacher picks between when making one. The same reading as shapeOf in
   the editor, which is where the kind is chosen. */
export type CardKind = "word" | "sentence" | "scene";
export const CARD_KINDS: { id: CardKind; label: string }[] = [
  { id: "word", label: "Word or phrase" },
  { id: "sentence", label: "Sentence" },
  { id: "scene", label: "Scene" },
];
export const cardKindOf = (card: Record<string, any> | null | undefined): CardKind =>
  isDialog(card as any) ? "scene" : isSentence(card as any) ? "sentence" : "word";
export const cardKindLabel = (card: Record<string, any>): string =>
  (CARD_KINDS.find((k) => k.id === cardKindOf(card)) || CARD_KINDS[0]).label;
/* And which of its kind: a word's part of speech, as its language names
   it, or whether a scene is a text or a conversation. A sentence has none. */
export const cardSubtypeLabel = (card: Record<string, any>, lang?: Lang | null): string => {
  const kind = cardKindOf(card);
  if (kind === "scene") return isText(card as any) ? "Text" : "Conversation";
  if (kind === "word") return categoryLabel(lang || null, card.category);
  return "";
};

/*
 * A card's word and its meaning, drawn for a line or a table cell.
 *
 * The same face the tile shows — a scene's first line, a figure's figure —
 * in the language's own script and direction. `meaning` falls back to the
 * romanisation where the card has no meaning written, so a line is never a
 * word beside nothing; `en` and `lat` are each alone, for the table's
 * columns of them.
 */
export function cardWords(card: Record<string, any>, lang?: Lang | null): { word: Node; short: Node; meaning: Node; en: Node; lat: Node } {
  const L = lang || LANGUAGES[DEFAULT_LANGUAGE];
  /* A scene is known by its first line, its meaning as much as its words. */
  const lead = firstOfEach(isDialog(card as any) ? linesOf(card as any)[0] : leadOf(card));
  const face = lead.ar || String(card.numeral || "");
  const said = asMeaning(card.name || lead.en);
  const style = { ...(L.fontStack ? { fontFamily: L.fontStack } : null), ...scriptVars(L) };
  /* And as the table's first column shows them (0.717): cut after twenty
     characters, the whole of them on hover. */
  const whole = shownAlternatives(face);
  const cut = clipped(whole);
  return {
    word: (
      <span className="ar" lang={L.id} dir={L.direction} style={style}>
        <Written text={face} />
      </span>
    ),
    short: (
      <span className="ar" lang={L.id} dir={L.direction} style={style} title={cut !== whole ? whole : undefined}>
        <Written text={cut} />
      </span>
    ),
    meaning: said ? <span dir="auto"><Written text={said} /></span> : lead.lat ? <span className="at-lat"><Written text={lead.lat} /></span> : null,
    en: said ? <span dir="auto"><Written text={said} /></span> : null,
    lat: lead.lat ? <Written text={lead.lat} /> : null,
  };
}

/*
 * A card's words cut to the first `n` characters, with "…" where some were
 * left off — for the table's first column, which would otherwise be as wide
 * as the longest sentence in the list (0.717, the owner's wish). Counted as
 * a reader counts them, a letter with its harakat being one, where the
 * browser can say so.
 */
export function clipped(text: string, n = 20): string {
  const Seg = (Intl as any).Segmenter;
  const chars: string[] = Seg
    ? Array.from(new Seg(undefined, { granularity: "grapheme" }).segment(text), (s: any) => s.segment)
    : Array.from(text);
  return chars.length > n ? chars.slice(0, n).join("").trimEnd() + "…" : text;
}

/*
 * What makes a row of a card list a thing to press, shared by the table
 * and the phone's list (0.733) so the two answer a tap, a key and a held
 * finger alike: pressing opens the card, or ticks it while selecting.
 */
function rowPress(selecting: boolean, picked: Set<string>, toggle: (id: string) => void) {
  const press = (id: string, row: CardRow) => (selecting ? toggle(id) : row.open && row.open());
  const keys = (id: string, row: CardRow) => (e: React.KeyboardEvent) => {
    if (e.target !== e.currentTarget || (e.key !== "Enter" && e.key !== " ")) return;
    e.preventDefault();
    press(id, row);
  };
  const tick = (on: boolean) =>
    selecting ? <span className={`at-ckbox pick${on ? " on" : ""}`} aria-hidden="true">{on ? "✓" : ""}</span> : null;
  const pressable = (id: string, row: CardRow) =>
    selecting || row.open
      ? {
          tabIndex: 0,
          onClick: () => press(id, row),
          onKeyDown: keys(id, row),
          ...(selecting ? { "aria-pressed": picked.has(id) } : null),
        }
      : {};
  return { press, keys, tick, pressable };
}

/*
 * Whether the screen is phone-narrow: under 640px wide (0.733). Where the
 * browser cannot say — the smoke walk's, which has no matchMedia — it is
 * not, so that walk keeps seeing the table it checks.
 */
export function useNarrow(): boolean {
  const query = "(max-width: 639px)";
  const [narrow, setNarrow] = useState(() => {
    if (typeof window === "undefined" || !window.matchMedia) return false;
    return window.matchMedia(query).matches;
  });
  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia(query);
    setNarrow(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setNarrow(e.matches);
    if (mq.addEventListener) mq.addEventListener("change", onChange);
    else if (mq.addListener) mq.addListener(onChange);
    return () => {
      if (mq.removeEventListener) mq.removeEventListener("change", onChange);
      else if (mq.removeListener) mq.removeListener(onChange);
    };
  }, []);
  return narrow;
}

/*
 * The table's view on a phone, as a list (0.733, the owner's choice): one
 * card a row, its meaning over a line of where it is, what kind when it is
 * not a plain word, and its badge; its word on the right. A table five
 * columns wide scrolled sideways on a phone and showed two of them.
 * Same props as CardTable, and the same press, tick and hold.
 */
function CardRows<T>({ views, page, itemKey, selecting, picked, toggle, hold, swallowed, headingAt }: {
  views: CardViews<T>;
  page: T[];
  itemKey: (item: T) => string;
  selecting: boolean;
  picked: Set<string>;
  toggle: (id: string) => void;
  hold: (id: string) => Record<string, any>;
  swallowed: (e: React.MouseEvent) => boolean;
  headingAt: (item: T, i: number) => { label: string; n: number } | null;
}) {
  const rows = page.map((it) => ({ id: itemKey(it), row: views.row(it) }));
  const { tick, pressable } = rowPress(selecting, picked, toggle);
  return (
    <div className="at-cardrows">
      {rows.map(({ id, row }, i) => {
        const head = headingAt(page[i], i);
        const on = picked.has(id);
        const kind = typeof row.cells.kind === "string" && row.cells.kind && row.cells.kind !== "Word or phrase" ? ` · ${row.cells.kind}` : "";
        const where = row.cells.decks || row.noDecks || null;
        return (
          <React.Fragment key={id}>
            {head && (
              <div className="at-grouprow" role="heading" aria-level={4}>
                {head.label} <span>{head.n}</span>
              </div>
            )}
            <div className={`at-cardrow${row.open || selecting ? " opens" : ""}${on ? " picked" : ""}`} data-card={id}
              {...hold(id)}
              onClickCapture={(e) => { swallowed(e); }}
              {...((selecting || row.open) ? { role: "button" } : null)}
              {...pressable(id, row)}>
              {tick(on)}
              <span className="at-cardrow-main">
                <span className="at-cardrow-meaning">{row.cells.meaning}</span>
                <span className="at-cardrow-sub">
                  {where}{where ? kind : kind.replace(/^ · /, "")}
                  {row.cells.status ? <span className="at-cardrow-status">{row.cells.status}</span> : null}
                </span>
              </span>
              <span className="at-cardrow-word">{row.cells.word}</span>
              {!selecting && row.actions ? (
                <span className="at-cardrow-acts" onClick={(e) => e.stopPropagation()}>{row.actions}</span>
              ) : null}
            </div>
          </React.Fragment>
        );
      })}
    </div>
  );
}

/*
 * A card list drawn as a table, for ItemList.
 *
 * A row does what its tile does: pressing it opens the card, and while
 * selecting it ticks the card instead. The run headings of a grouped list
 * are drawn here too, as a row across the table, so a deck's cards stay
 * sorted by where they stand whichever way they are drawn.
 *
 * The table scrolls sideways inside its own frame where it is wider than
 * the screen, rather than pushing the page wider with it.
 */
function CardTable<T>({ views, page, itemKey, selecting, picked, toggle, hold, swallowed, headingAt }: {
  views: CardViews<T>;
  page: T[];
  itemKey: (item: T) => string;
  selecting: boolean;
  picked: Set<string>;
  toggle: (id: string) => void;
  /** A finger held on a row starts selecting, as on a tile — ItemList's. */
  hold: (id: string) => Record<string, any>;
  /** Whether a click is the end of such a hold, and so not a press. */
  swallowed: (e: React.MouseEvent) => boolean;
  headingAt: (item: T, i: number) => { label: string; n: number } | null;
}) {
  const rows = page.map((it) => ({ id: itemKey(it), row: views.row(it) }));
  const { tick, pressable } = rowPress(selecting, picked, toggle);

  const acts = !selecting && rows.some((r) => r.row.actions);
  const span = views.columns.length + (selecting ? 1 : 0) + (acts ? 1 : 0);
  return (
    <div className="at-tablewrap">
      <table className="at-cardtable">
        <thead>
          <tr>
            {selecting ? <th aria-label="Selected" /> : null}
            {views.columns.map((c) => (
              <th key={c.key} scope="col">{c.label}</th>
            ))}
            {acts ? <th aria-label="Actions" /> : null}
          </tr>
        </thead>
        <tbody>
          {rows.map(({ id, row }, i) => {
            const head = headingAt(page[i], i);
            const on = picked.has(id);
            return (
              <React.Fragment key={id}>
                {head && (
                  <tr className="at-grouprow">
                    <th colSpan={span} scope="colgroup">
                      {head.label} <span>{head.n}</span>
                    </th>
                  </tr>
                )}
                <tr className={`${row.open || selecting ? "opens" : ""}${on ? " picked" : ""}`} data-card={id}
                  {...hold(id)}
                  onClickCapture={(e) => { swallowed(e); }}
                  {...pressable(id, row)}>
                  {selecting ? <td className="at-cardtable-tick">{tick(on)}</td> : null}
                  {views.columns.map((c) => (
                    <td key={c.key} className={`at-cardtable-${c.key}`}>{row.cells[c.key]}</td>
                  ))}
                  {acts ? (
                    <td className="at-cardtable-acts" onClick={(e) => e.stopPropagation()}>{row.actions}</td>
                  ) : null}
                </tr>
              </React.Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

/*
 * One group of a menu over a list: a label, and a way to set one thing.
 *
 * `quiet` is the value that counts as not narrowing, which is how the button
 * that opens the menu comes to carry a count. `custom` is for the one filter
 * a row of buttons cannot say — which decks a card is in, of every deck
 * there is — and is drawn under the label in place of them.
 */
export interface FilterGroup {
  key?: string;
  label?: string;
  value?: string;
  /** The value that counts as "not narrowing". */
  quiet?: string;
  onChange?: (value: string) => void;
  /** Segmented's own options. */
  options?: { value: string; label?: Node; note?: Node }[];
  /** Drawn instead of the buttons, where the choices are not a few. */
  custom?: Node;
  /** What this group's chip says under a list's bar while it is narrowing
      — "Without recordings". Its label, where this is left out. */
  chip?: string;
  /** This one group back to narrowing nothing: what its chip's cross does.
      Left out, the chip is drawn with no cross. */
  onReset?: () => void;
}

/* The groups with something to offer. A single option is not a choice, and a
   group nobody filled in is not a group. */
const liveGroups = (groups?: FilterGroup[]): FilterGroup[] =>
  (groups || []).filter((g) => g && (g.custom || (g.options && g.options.length > 1)));

/*
 * How many of a menu's settings are away from their default.
 *
 * The count on the button that opens it, so a list narrowed by something
 * out of sight is never a mystery, and the number of chips under a list's
 * bar. Exported because the button and the panel are two different places
 * — ItemList draws the first and FilterBar the second — and both have to
 * agree about what "narrowed" means.
 */
export function narrowing(groups?: FilterGroup[]): number {
  return liveGroups(groups).filter((g) => g.quiet !== undefined && g.value !== g.quiet).length;
}

/**
 * Chips to pick from (0.735, the owner's 2a and 3a). One of a few, or
 * several: rounded, in ordinary letters, wrapping as they need.
 *
 * One at a time (`onChange`): the option that means "none" (`quiet`) is not
 * drawn, because nothing lit already says it; pressing the lit chip goes
 * back to it. Several (`onToggle`): each chip on or off by itself.
 */
export function ChipPick({ options, value, quiet, onChange, chosen, onToggle, label, disabled }: {
  options: { value: string; label?: Node; note?: Node }[];
  /** One at a time: the value picked, and the value that means "none". */
  value?: string;
  quiet?: string;
  onChange?: (value: string) => void;
  /** Several at once: the values picked. */
  chosen?: string[];
  onToggle?: (value: string, wasOn: boolean) => void;
  /** Said to a screen reader for the group. */
  label: string;
  disabled?: boolean;
}) {
  const several = !onChange && !!onToggle;
  const shown = several || quiet === undefined ? options : options.filter((o) => o.value !== quiet);
  return (
    <div className="at-chippick" role="group" aria-label={label}>
      {shown.map((o) => {
        const on = several ? (chosen || []).includes(o.value) : o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            className={`at-chipopt${on ? " on" : ""}`}
            aria-pressed={on}
            disabled={disabled}
            onClick={() => {
              if (several) onToggle && onToggle(o.value, on);
              else if (!on) onChange && onChange(o.value);
              else if (quiet !== undefined) onChange && onChange(quiet);
            }}
          >
            {o.label ?? o.value}
            {o.note !== undefined && o.note !== null ? <span className="at-chipnote">{o.note}</span> : null}
          </button>
        );
      })}
    </div>
  );
}

/*
 * A set of pickers over a list: how to order it, or what to leave out.
 *
 * The pickers, not the button that opens them nor the panel they are in.
 * Since 0.728 ItemList puts them in the panel from the foot of the screen —
 * Filter's live, as they are ticked, and Sort's as a draft until Apply — so
 * the disclosure belongs to ItemList, which draws the button and is the
 * only thing that can know which panel is open.
 *
 * Built from ChipPick since 0.735: it was Segmented, with an "Any" option
 * lit green in every group, so a list narrowing nothing looked as busy as
 * one narrowed three ways.
 */
export function FilterBar({ groups, note, onClear }: {
  groups?: FilterGroup[];
  note?: Node;
  /**
   * Every group back to what narrows nothing, in one press. Offered only
   * while something is narrowing: a teacher three filters deep should not
   * have to find and undo each one to see the whole list again.
   */
  onClear?: () => void;
}) {
  const live = liveGroups(groups);
  if (!live.length) return null;

  return (
    <div className="at-filterbar">
      {onClear && narrowing(groups) > 0 ? (
        <div className="at-filterclear">
          <Button variant="ghost" size="sm" icon="close" onClick={onClear}>
            Clear all filters
          </Button>
        </div>
      ) : null}
      {live.map((g) => (
        <div className="at-filtergroup" key={g.key}>
          <span className="at-filterlabel">{g.label}</span>
          {/* Chips, every group full width (0.735, the owner's 2a and 3a):
              no "Any" to press, since nothing lit is what narrows nothing,
              so green says one thing — this is narrowing the list. */}
          {g.custom || (
            <ChipPick
              options={g.options || []}
              value={g.value}
              quiet={g.quiet}
              onChange={g.onChange || (() => {})}
              label={g.label || ""}
            />
          )}
        </div>
      ))}
      {note ? <span className="at-filternote">{note}</span> : null}
    </div>
  );
}

/*
 * One filter, narrow enough to live in the toolbar.
 *
 * FilterBar is the answer when a list wants several pickers at once; this is
 * the answer when it wants one and the choices are a list rather than a few
 * — every person who has made a deck, say, which Segmented would wrap into
 * four rows of buttons. It takes the width of an icon until it is pressed,
 * so it goes beside the search box rather than on a line of its own, and it
 * lights up while it is narrowing so a short list is never a mystery.
 *
 * Options are { value, label, note }, and `quiet` is the value that means
 * "everything" — usually the first one.
 */
export function FilterMenu({ icon = "filter", label, options, value, onChange, quiet = "" }: {
  icon?: string;
  label?: string;
  options?: { value: string, label?: Node, note?: Node }[];
  value?: string;
  onChange: (value: string) => void;
  quiet?: string;
}) {
  const [open, setOpen] = useState(false);
  const shut = useCallback(() => setOpen(false), []);

  if (!options || options.length < 2) return null;
  const on = value !== quiet;
  const chosen = options.find((o) => o.value === value);

  /* The choices open in the app's one panel (0.690, the owner's 2a): the
     sheet three dots open, a row each with the chosen one ticked — a long
     list of people scrolls there, where a list hanging from the button ran
     off a phone. */
  return (
    <div className="at-pickwrap" onClick={(e) => e.stopPropagation()}>
      <button
        type="button"
        className={`at-icon at-pickbtn${on ? " on" : ""}`}
        /* The label says what the filter does; the title also says where it
           has got to, because the lit button alone does not name the person
           the list has been narrowed to. */
        title={on && chosen ? `${label}: ${typeof chosen.label === "string" ? chosen.label : ""}` : label}
        aria-label={label}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-pressed={on}
        onClick={() => setOpen(true)}
      >
        <Icon name={icon} />
      </button>

      {open && (
        <PickSheet title={label || "Filter"} className="at-picksheet" onClose={shut}>
          <div className="at-sheetacts">
            {options.map((o) => (
              <SheetAction
                key={o.value}
                icon={o.value === quiet ? "group" : icon}
                label={o.label}
                note={o.note}
                on={o.value === value}
                onClick={() => {
                  setOpen(false);
                  onChange(o.value);
                }}
              />
            ))}
          </div>
        </PickSheet>
      )}
    </div>
  );
}

/*
 * Three dots that open the panel of what can be done with the thing they
 * sit on — a module's Export and Delete, a list's Import (0.689).
 *
 * The panel is the app's one context menu (0.690, the owner's wish): the
 * sheet a saved session's dots open on Focused training, up from the foot
 * of the screen on a phone and in the middle of a wide one, named for what
 * it acts on, a row per action. A thumb reaches it, and a tile at the foot
 * of the screen cannot cut it off, which a menu hanging from the dots did.
 *
 * Its clicks stop at it, so a tile it sits on does not open as well.
 * Items are { label, icon, danger, note, disabled, onClick }; anything
 * falsy is left out, so an action that only some things have is written in
 * place with `&&`.
 */
export type MoreItem = { label: string; icon: string; danger?: boolean; note?: string; disabled?: boolean; onClick: () => void };
export function MoreMenu({ label = "More", title, lede, items, ghost = true, bare = false }: {
  /** What the button is called, to a screen reader and on hover. */
  label?: string;
  /** The panel's heading: the thing it acts on. */
  title: string;
  /** A line under the heading, where one helps. */
  lede?: string;
  items: (MoreItem | null | false | undefined)[];
  ghost?: boolean;
  /** No outline round the button, the dots alone (0.720). */
  bare?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const shut = useCallback(() => setOpen(false), []);
  const live = items.filter(Boolean) as MoreItem[];
  if (!live.length) return null;
  return (
    <div className="at-morewrap" onClick={(e) => e.stopPropagation()}>
      <button
        type="button"
        className={`at-icon at-morebtn${ghost ? " ghost" : ""}${bare ? " bare" : ""}${open ? " on" : ""}`}
        title={label}
        aria-label={label}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen(true)}
      >
        <Icon name="more" />
      </button>
      {open && (
        <PickSheet title={title} lede={lede} className="at-moresheet" onClose={shut}>
          <div className="at-sheetacts">
            {live.map((it) => (
              <SheetAction
                key={it.label}
                icon={it.icon}
                label={it.label}
                note={it.note}
                danger={it.danger}
                disabled={it.disabled}
                onClick={() => {
                  setOpen(false);
                  it.onClick();
                }}
              />
            ))}
          </div>
        </PickSheet>
      )}
    </div>
  );
}

/* One thing to do in a panel of them (0.680): its icon in a round well,
   and its name, with a line under it where it cannot be done and why.
   Drawn like a row of "Where you are", the other panel of places to go.
   In the library since 0.690, where MoreMenu draws its rows with it, and
   so do the pickers that choose one of a few — a card's status, whose
   modules to show — where `on` marks the one chosen now with a tick. */
export function SheetAction({ icon, label, note, danger, disabled, on, onClick }: {
  icon: string;
  label: Node;
  note?: Node;
  danger?: boolean;
  disabled?: boolean;
  /** The choice that holds now, in a sheet of choices. */
  on?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      className={`at-sheetact${danger ? " danger" : ""}${on ? " on" : ""}`}
      disabled={disabled}
      aria-current={on ? "true" : undefined}
      onClick={onClick}
    >
      <span className="at-sheetactico" aria-hidden="true">
        <Icon name={icon} size={22} />
      </span>
      <span className="at-sheetacttext">
        <b>{label}</b>
        {note ? <i>{note}</i> : null}
      </span>
      {on ? (
        <span className="at-sheetacton" aria-hidden="true">
          <Icon name="check" size={20} />
        </span>
      ) : null}
    </button>
  );
}

/*
 * One way of ordering a list, as ItemList's Sort panel and the line under
 * its bar say it (0.728). `label` is its name in the panel ("Changed");
 * `down` and `up` are the two directions in the panel's words ("Newest
 * first", "Oldest first"); `saysDown` and `saysUp` are what the line over
 * the list says while it is in force ("Newest changes"). Four strings
 * rather than one, because "Most first" said nothing about a date and the
 * line has to read as a sentence on its own.
 */
export interface SortOption {
  value: string;
  label: string;
  down: string;
  up: string;
  saysDown: string;
  saysUp: string;
}
export interface ListSort {
  value: string;
  down: boolean;
  options: SortOption[];
  onApply: (value: string, down: boolean) => void;
}
export interface ListFilter {
  groups: FilterGroup[];
  onClear: () => void;
}
export interface BulkAction {
  label: string;
  danger?: boolean;
  icon?: string;
  onClick: (ids: string[]) => void;
}

/*
 * The Sort panel (0.728). It keeps its own draft of both choices and the
 * list behind it does not move until Apply: the owner chose the word Apply
 * and chose that it mean what it says. Shut any other way — its cross,
 * Escape, a tap outside — and the draft goes with it. Mounted only while
 * open, so each opening starts again from the order in force.
 */
function SortSheet({ sort, onClose }: { sort: ListSort; onClose: () => void }) {
  const [value, setValue] = useState(sort.value);
  const [down, setDown] = useState(sort.down);
  const opt = sort.options.find((o) => o.value === value) || sort.options[0];
  return (
    <PickSheet title="Sort" className="at-footsheet at-sortsheet" onClose={onClose}>
      {/* Rows with a mark for what to sort by, and one two-part switch
          under them for which way, in ordinary letters (0.735, the
          owner's 1a). Still a draft until Apply. */}
      <div className="at-sheetbody">
        <RadioGroup
          name="list-sort-by"
          label="Sort by"
          value={value}
          onChange={setValue}
          options={sort.options.map((o) => ({ value: o.value, label: o.label }))}
        />
        {opt ? (
          <div className="at-field at-sortorder">
            <span className="at-label">Order</span>
            {/* In the words of the one picked above, so they change as it
                does: "Newest first" is wrong about a count of forms. */}
            <Segmented
              size={null}
              label="Order"
              value={down ? "down" : "up"}
              onChange={(v) => setDown(v === "down")}
              options={[
                { value: "down", label: opt.down },
                { value: "up", label: opt.up },
              ]}
            />
          </div>
        ) : null}
      </div>
      <div className="at-sheetfoot">
        <Button
          variant="primary"
          wide
          onClick={() => {
            sort.onApply(value, down);
            onClose();
          }}
        >
          Apply
        </Button>
      </div>
    </PickSheet>
  );
}

/* How long a finger rests on a tile before the list starts selecting with
   it ticked, and how far it may wander meanwhile before it counts as a
   scroll instead. */
const HOLD_MS = 500;
const HOLD_SLOP = 10;

/* How long after the finger lifts its click can still arrive. */
const RELEASE_MS = 400;

/* Drops the one click that letting go of a hold makes, whatever it lands
   on. Over at that click, at the next press, or shortly after the finger
   lifts without one, so no later tap is lost. */
function swallowRelease(done: () => void) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const end = () => {
    clearTimeout(timer);
    window.removeEventListener("click", drop, true);
    window.removeEventListener("pointerdown", end, true);
    window.removeEventListener("pointerup", lifted, true);
    window.removeEventListener("pointercancel", lifted, true);
    done();
  };
  const drop = (e: Event) => {
    e.preventDefault();
    e.stopPropagation();
    end();
  };
  const lifted = () => {
    clearTimeout(timer);
    timer = setTimeout(end, RELEASE_MS);
  };
  window.addEventListener("click", drop, true);
  window.addEventListener("pointerdown", end, true);
  window.addEventListener("pointerup", lifted, true);
  window.addEventListener("pointercancel", lifted, true);
}

/*
 * A press held on something, as a phone's own lists read one: a tile that
 * starts a selection (0.728), a tab that opens a screen (0.857).
 *
 * The click that ends the hold is swallowed, or what was held would also
 * be tapped. Wherever it lands (0.877): a panel the hold opened can be under
 * the finger by the time it lifts, and its button would take the click. The phone's own menu for a held link or picture is kept off
 * while the hold is running and just after; the CSS keeps iOS's callout
 * off too. A mouse counts only where `mouse` says so.
 */
export function useHold<T>(onHold: (what: T) => void, { enabled = true, mouse = false }: { enabled?: boolean; mouse?: boolean } = {}) {
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const from = useRef<{ x: number; y: number } | null>(null);
  const held = useRef(false);
  const letGo = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    from.current = null;
  };
  useEffect(() => letGo, []);
  const holdProps = (what: T) => ({
    onPointerDown: (e: React.PointerEvent) => {
      /* A fresh press: whatever the last hold left to swallow has gone. */
      held.current = false;
      letGo();
      if (!enabled || (e.pointerType === "mouse" && (!mouse || e.button !== 0))) return;
      from.current = { x: e.clientX, y: e.clientY };
      timer.current = setTimeout(() => {
        timer.current = null;
        from.current = null;
        held.current = true;
        swallowRelease(() => { held.current = false; });
        onHold(what);
      }, HOLD_MS);
    },
    onPointerMove: (e: React.PointerEvent) => {
      const at = from.current;
      if (at && Math.hypot(e.clientX - at.x, e.clientY - at.y) > HOLD_SLOP) letGo();
    },
    onPointerUp: letGo,
    onPointerCancel: letGo,
    onPointerLeave: letGo,
    onContextMenu: (e: React.MouseEvent) => {
      if (timer.current || held.current) e.preventDefault();
    },
  });
  /* The click after a hold, which is not a tap on what was held. */
  const swallowed = (e: React.MouseEvent) => {
    if (!held.current) return false;
    held.current = false;
    e.preventDefault();
    e.stopPropagation();
    return true;
  };
  return { holdProps, swallowed };
}

/**
 * The standard list frame: one bar of controls, a quiet line under it, the
 * list, a slim bar at the foot while selecting, an empty state, and paging.
 *
 * The bar is one row since 0.728 (the owner's design): New, the search box,
 * Filter and three dots. It was two, with Sort, Filter, Select and the view
 * button as a row of icons under the search box, and Sort and Filter opened
 * by pushing the list down the page. What changed and why:
 *
 * - Sort and Filter open in the panel from the foot of the screen, the one
 *   every other menu in the app uses, so the list does not jump.
 * - Filters take effect as they are ticked, and the panel's button counts
 *   along. Sort waits for Apply, because a list reordering behind a panel
 *   while somebody is still choosing is a list they have lost their place in.
 * - The order and the view switch are in a line of small text under the
 *   bar, with the count. They are about reading the list, not about what is
 *   in it, and a row of boxes for them was the second row this replaced.
 * - While filtered, each filter in force is a chip on one sideways line, so
 *   a short list is never a mystery and one filter comes off in one press.
 * - Select is in the three dots — a phone has no room for a sixth icon —
 *   except where it would be alone there, where it is its own icon. A
 *   finger held on a tile starts selecting too.
 * - While selecting, the search box and Filter stay: narrowing to what is
 *   to be ticked is half of selecting. New and the dots give way to a close
 *   button.
 * - The tray of buttons at the foot is one Actions button opening a panel,
 *   which covered half a phone with seven buttons.
 *
 * Generic in the item, so `match`, `renderItem` and `itemKey` all see the
 * same thing the caller passed in `items` rather than an `any`.
 * `itemKey` defaults to reading `.id`. Items need not have one — the People
 * list is keyed by handle — but then the caller passes its own.
 */
export function ItemList<T>({
  noun,
  plural: nouns,
  tools,
  more,
  narrow,
  sort,
  filter,
  filters,
  total: wholeCount,
  items,
  itemKey = (it) => (it as any).id,
  match,
  groups,
  groupOf,
  size = "large",
  views,
  onNew,
  newOff,
  query: outsideQuery,
  renderItem,
  selected,
  onSelectedChange,
  bulkActions,
  empty,
  emptyPanel,
  busy,
}: {
  /** "course";
  "deck";
  "person";
  "card". */ noun: string;
  plural?: string;
  /** Worded buttons on a row of their own over the bar: the main thing a
      screen does with its list, such as "Copy all messages". */
  tools?: Node;
  /** What the three dots hold after Select — Import, on a list that has
      it (0.689). With nothing here and nothing to select, no dots. */
  more?: (MoreItem | null | false | undefined)[];
  /** Controls that narrow the list in a way of their own, at the end of
      the bar after Filter — a FilterMenu. */
  narrow?: Node;
  /** How the list is ordered, and how to order it otherwise: the line
      under the bar says the order, and pressing it opens the Sort panel.
      See SortOption. */
  sort?: ListSort;
  /** The list's filters, as FilterBar groups: the Filter button opens them
      in a panel, and each group narrowing is a chip under the bar. A
      group's `chip` is what its chip says and `onReset` takes it off. */
  filter?: ListFilter;
  /** Controls under the bar — Add existing cards, on a module's list. */ filters?: Node;
  /**
   * The search, typed somewhere else on the screen. Given, the list draws
   * no search box of its own and narrows by this instead — the Courses tab
   * searches from a button beside its heading.
   */
  query?: string;
  /** How many there are before the caller's own filters, for "5 of 12".
      Absent, the items given are all there are. */
  total?: number;
  items: T[];
  itemKey?: (item: T) => string;
  match?: (item: T, lowercasedQuery: string) => boolean;
  /**
   * Split the list into labelled runs, in the order given here.
   *
   * The list is sorted into that order before it is paged, so a run is
   * never half off the end of the page while the one after it is on it —
   * which is why the order matters: put the run somebody needs to see
   * first, not the biggest one. A heading naming the whole list says
   * nothing, so where only one run turns out to have anything in it the
   * headings are left off and the list is drawn as any other.
   *
   * `groupOf` says which run an item belongs to; anything answering with
   * a key not listed falls to the end.
   */
  groups?: { key: string; label: string }[];
  groupOf?: (item: T) => string;
  size?: "large" | "small";
  /** The view switch and what the table view shows; absent draws the
      tiles as they are. See CardViews. */
  views?: CardViews<T>;
  onNew?: () => void;
  /** Where nothing new can go in — a locked deck — New is drawn dimmed,
      and pressing it calls this to say why rather than doing nothing. */
  newOff?: () => void;
  renderItem: (item: T, state: { selecting: boolean; selected: boolean }) => Node;
  selected?: Set<string>;
  onSelectedChange?: (chosen: Set<string>) => void;
  /** What can be done to the ticked ones, each a row of the Actions panel
      with its own icon; `danger` ones go last. */
  bulkActions?: BulkAction[];
  empty?: Node;
  /** Drawn instead of the list's own controls when there is nothing in it
      at all — a Nudge, holding the way to make the first one. The bar
      stands aside for it. */
  emptyPanel?: Node;
  busy?: boolean;
}) {
  const [ownQuery, setQuery] = useState("");
  const outside = outsideQuery !== undefined;
  const query = outside ? outsideQuery : ownQuery;
  const [selecting, setSelecting] = useState(false);
  const bare = !!emptyPanel && !items.length;
  /* How many tiles are on the page. A long list is shown a page at a time:
     every tile rendered at once is what made a big course slow to open. */
  const [limit, setLimit] = useState(PAGE_SIZE);
  /* Which panel is up: Sort, Filter or the bulk Actions. One at a time,
     and "" for none — two panels at once is two answers to one question. */
  const [sheet, setSheet] = useState<"" | "sort" | "filter" | "actions">("");
  const shut = useCallback(() => setSheet(""), []);
  /* How the list is drawn. Read from the device at the first render, so
     the view this list was last left at is the view it opens at. */
  const viewKey = views ? views.key : "";
  const [view, setView] = useState<ListView>(() => (viewKey ? loadView(viewKey) : "small"));

  /* match is nearly always an inline arrow, so depending on it directly
     would throw the filtered list away on every render of the parent. */
  const matchRef = useRef(match);
  matchRef.current = match;
  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    const m = matchRef.current;
    if (!q || !m) return items;
    return items.filter((it) => m(it, q));
  }, [items, query]);

  /* Grouped, if the caller asked for it: the runs in the order they were
     given, and each run in the order the list already had. Sorted before
     paging so "show more" fills a run at a time rather than scattering
     one. Held by ref like `match` above, because both are inline arrows
     at nearly every call site and depending on them directly would throw
     the work away on every render of the parent. */
  const groupRef = useRef(groupOf);
  groupRef.current = groupOf;
  const runs = (groups || []).map((g) => g.key).join("|");
  const ordered = useMemo(() => {
    const of = groupRef.current;
    if (!runs || !of) return shown;
    const rank = new Map(runs.split("|").map((key, i) => [key, i]));
    const at = (it: T) => {
      const r = rank.get(of(it));
      return r === undefined ? rank.size : r;
    };
    return shown
      .map((it, i) => ({ it, i }))
      .sort((a, b) => at(a.it) - at(b.it) || a.i - b.i)
      .map((x) => x.it);
  }, [shown, runs]);

  /* How many are in each run, over the whole list rather than the page: a
     heading that said "3" when there were forty behind a "show more"
     would be a count of the wrong thing. Only the runs with anything in
     them, and only where there is more than one — otherwise the heading
     names the list itself and is left off. */
  const counted = useMemo(() => {
    const of = groupRef.current;
    if (!runs || !of) return null;
    const n: Map<string, number> = new Map();
    for (const it of ordered) n.set(of(it), (n.get(of(it)) || 0) + 1);
    return n.size > 1 ? n : null;
  }, [ordered, runs]);

  useEffect(() => {
    setLimit(PAGE_SIZE);
  }, [query]);
  const page = ordered.length > limit ? ordered.slice(0, limit) : ordered;

  /* A selection belongs to one go at selecting. The set itself is kept by
     the screen, which outlives this list — leave for another tab and come
     back, and the list is drawn afresh out of select mode while the screen
     still holds what was ticked. So outside select mode nothing is picked,
     and entering it starts from nothing. */
  const picked: Set<string> = (selecting && selected) || new Set();
  /* Nothing to select means no toggle: an empty list should not offer a mode
     that cannot do anything. */
  const canSelect = !!(onSelectedChange && bulkActions && bulkActions.length && items.length);

  /* What the view switch says. The view it is at, and the one it goes to
     next — an icon that cycles owes the reader both, and "View: List" alone
     leaves a person pressing it to find out. */
  const viewAt = views ? Math.max(0, VIEWS.findIndex((v) => v.id === view)) : 0;
  const at = VIEWS[viewAt];
  const then = VIEWS[(viewAt + 1) % VIEWS.length];
  /* On a phone the table is drawn as a list (0.733), and called one. */
  const narrowScreen = useNarrow();
  const nameOf = (v: { id: ListView; name: string }) => (narrowScreen && v.id === "table" ? "List" : v.name);
  const viewLabel = `View: ${nameOf(at)} — press for ${nameOf(then).toLowerCase()}`;
  const TableOrRows = narrowScreen ? CardRows : CardTable;
  const drawn: ListView = views ? at.id : "small";

  const startSelecting = () => {
    if (onSelectedChange) onSelectedChange(new Set());
    setSelecting(true);
  };

  const stopSelecting = () => {
    setSelecting(false);
    setSheet("");
    if (onSelectedChange) onSelectedChange(new Set());
  };

  const toggle = (id: string) => {
    if (!onSelectedChange) return;
    const next = new Set(picked);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    onSelectedChange(next);
  };

  const allShown = shown.length > 0 && shown.every((it) => picked.has(itemKey(it)));

  /*
   * A finger held on a tile starts selecting, with that tile ticked (0.728)
   * — what a phone's own lists do, and the one way in that does not need
   * the three dots. Touch and pen only: a mouse has the dots in reach and
   * a held mouse button is somebody selecting text.
   */
  const { holdProps, swallowed } = useHold<string>((id) => {
    if (onSelectedChange) onSelectedChange(new Set([id]));
    setSelecting(true);
  }, { enabled: canSelect && !selecting });

  /*
   * Room at the end of the list for the bar that floats over it.
   *
   * The bar is fixed to the foot of the window, so it is out of the flow
   * and the list runs on underneath — which left the last card or two
   * behind it, exactly where somebody selecting things is looking. The
   * shell's own standing room at the bottom (108px) used to be enough and
   * was not once the bar held a tray of buttons; on a phone it also
   * carries the home indicator's inset.
   *
   * Measured rather than written down. How tall the bar is depends on how
   * wide the window is, the type size and that inset, so a number here
   * would be one setting away from covering the last card again.
   */
  const [trayH, setTrayH] = useState(0);
  const watching = useRef<ResizeObserver | null>(null);
  const trayRef = useCallback((node: HTMLDivElement | null) => {
    if (watching.current) {
      watching.current.disconnect();
      watching.current = null;
    }
    if (!node) {
      setTrayH(0);
      return;
    }
    setTrayH(node.offsetHeight);
    /* jsdom has no ResizeObserver, and the smoke harness renders there.
       The first measurement above is what matters; a window nobody is
       resizing never needs the second. */
    if (typeof ResizeObserver === "undefined") return;
    watching.current = new ResizeObserver(() => setTrayH(node.offsetHeight));
    watching.current.observe(node);
  }, []);

  const many = nouns || `${noun}s`;
  const named = (n: number) => `${n} ${n === 1 ? noun : many}`;
  const whole = wholeCount === undefined ? items.length : wholeCount;
  const liveFilters = filter ? liveGroups(filter.groups) : [];
  const filtering = filter ? narrowing(filter.groups) : 0;
  const sortAt = sort ? sort.options.find((o) => o.value === sort.value) || sort.options[0] : null;
  const sortSays = sortAt && sort ? (sort.down ? sortAt.saysDown : sortAt.saysUp) : "";

  const searchBox = (
    <SearchBox
      className="at-search"
      /* Cards are searched by typing the language they are written in,
         so the box has to lay itself out by what is in it. */
      dir="auto"
      placeholder={`Search ${many}`}
      value={query}
      onChange={setQuery}
    />
  );

  /* The bar's parts, each only where it applies. */
  const withNew = !!(onNew || newOff) && !bare && !selecting;
  /* Kept while a filter has emptied the list, so what was typed and the
     way back out are both still there: "0 of 14", Clear and the chips. */
  const any = items.length > 0 || whole > 0;
  /* No match, no box: a search that cannot narrow anything is a bar with
     nothing in it. Teaching's Home leaves it out under six courses (0.733). */
  const box = any && !outside && !!match;
  const filterBtn = liveFilters.length > 0 && !bare;
  /* The dots: Select first, where there is anything to select, then the
     list's own. Select alone is its own icon rather than dots opening onto
     one row. */
  const dotItems = [canSelect ? { label: "Select", icon: "select", onClick: startSelecting } : null]
    .concat((more || []).filter(Boolean) as MoreItem[])
    .filter(Boolean) as MoreItem[];
  const loneSelect = dotItems.length === 1 && canSelect;
  /* Kept over an empty list's panel too (0.740): the panel holds the ways
     to make the first one, and the list's own items — Restore from a
     backup file — stay behind the dots. Select needs items, so it is not
     among them then. */
  const dots = !selecting && dotItems.length > 0;
  const closeBtn = selecting && canSelect;
  const barHolds = withNew || box || filterBtn || !!narrow || dots || closeBtn;

  /* The line under the bar: only where it has something to say beyond a
     count, so a plain list such as People does not gain one. */
  const narrowed = shown.length !== whole;
  const line = !bare && any && (!!sort || !!views || narrowed || (selecting && canSelect));

  const actions = [...(bulkActions || []).filter((a) => !a.danger), ...(bulkActions || []).filter((a) => a.danger)];

  return (
    <div
      className="at-listwrap"
      style={trayH ? ({ "--bulk-h": `${trayH}px` } as React.CSSProperties) : undefined}
    >
      {/* The screen's own worded button, on a row of its own: "Manage this
          module's cards" is a sentence, and squeezed in beside the search
          box it would leave the box no room. */}
      {tools ? <div className="at-toolbar at-toolsrow">{tools}</div> : null}

      {barHolds ? (
        <div className={`at-toolbar at-listbar${selecting ? " selecting" : ""}`}>
          {closeBtn ? (
            <button
              type="button"
              className="at-icon ghost at-donebtn"
              title="Done selecting"
              aria-label="Done selecting"
              onClick={stopSelecting}
            >
              <Icon name="close" />
            </button>
          ) : null}
          {withNew ? (
            /* + alone on a phone, "+ New card" where there is room: the
               words are hidden by the stylesheet, not left out, so the name
               is the same to a screen reader at every width. */
            <button
              type="button"
              className={`at-btn primary at-newbtn${newOff ? " off" : ""}`}
              aria-disabled={newOff ? true : undefined}
              aria-label={`New ${noun}`}
              title={`New ${noun}`}
              onClick={newOff || onNew}
            >
              <Icon name="add" />
              <span className="at-btnword">New {noun}</span>
            </button>
          ) : null}
          {box ? searchBox : <span className="at-toolbarfill" />}
          {filterBtn ? (
            <button
              type="button"
              className={`at-icon ghost at-filterbtn${filtering ? " on" : ""}${sheet === "filter" ? " open" : ""}`}
              title={filtering ? `Filter (${filtering} on)` : "Filter"}
              aria-label="Filter"
              aria-haspopup="dialog"
              aria-expanded={sheet === "filter"}
              onClick={() => setSheet("filter")}
            >
              <Icon name="filter" />
              <span className="at-btnword">Filter</span>
              {filtering ? <span className="at-filtercount">{filtering}</span> : null}
            </button>
          ) : null}
          {narrow}
          {dots && loneSelect ? (
            <button
              type="button"
              className="at-icon ghost at-selectbtn"
              title="Select"
              aria-label="Select"
              onClick={startSelecting}
            >
              <Icon name="select" />
            </button>
          ) : dots ? (
            <MoreMenu label={`More for these ${many}`} title={many.replace(/^./, (c) => c.toUpperCase())} items={dotItems} />
          ) : null}
        </div>
      ) : null}

      {line ? (
        <div className="at-listline">
          {selecting && canSelect ? (
            <>
              <span className="at-listcount">{picked.size} selected</span>
              {shown.length > 0 ? (
                <button
                  type="button"
                  className="at-linebtn at-lineend"
                  onClick={() =>
                    onSelectedChange && onSelectedChange(allShown ? new Set() : new Set(shown.map((it) => itemKey(it))))
                  }
                >
                  {allShown ? "Select none" : `Select all ${shown.length}`}
                </button>
              ) : null}
            </>
          ) : (
            <>
              <span className="at-listcount">{narrowed ? `${shown.length} of ${whole}` : named(whole)}</span>
              {filter && filtering > 0 ? (
                <button type="button" className="at-linebtn at-lineclear" onClick={filter.onClear}>
                  Clear
                </button>
              ) : null}
              {sort && sortAt ? (
                <button
                  type="button"
                  className="at-linebtn at-sortbtn at-lineend"
                  aria-label={`Sort: ${sortSays}`}
                  aria-haspopup="dialog"
                  onClick={() => setSheet("sort")}
                >
                  {sortSays}
                  <Icon name="chevronDown" size={16} />
                </button>
              ) : null}
              {views ? (
                <button
                  type="button"
                  className={`at-linebtn at-viewbtn${sort ? "" : " at-lineend"}`}
                  title={viewLabel}
                  aria-label={viewLabel}
                  onClick={() => {
                    setView(then.id);
                    saveView(viewKey, then.id);
                  }}
                >
                  <Icon name={narrowScreen && at.id === "table" ? "viewList" : at.icon} />
                </button>
              ) : null}
            </>
          )}
        </div>
      ) : null}

      {/* Each filter in force, as a chip that takes it off. One line that
          scrolls sideways rather than wrapping: three filters wrapping onto
          three lines would push the list down by as much as the panel they
          replaced. */}
      {filter && filtering > 0 && !bare ? (
        <div className="at-filterchips" role="list" aria-label="Filters in force">
          {liveFilters
            .filter((g) => g.quiet !== undefined && g.value !== g.quiet)
            .map((g) => {
              const says = g.chip || g.label || "";
              return g.onReset ? (
                <button
                  type="button"
                  role="listitem"
                  key={g.key || says}
                  className="at-filterchip"
                  aria-label={`Remove filter: ${says}`}
                  onClick={g.onReset}
                >
                  <span>{says}</span>
                  <Icon name="close" size={14} />
                </button>
              ) : (
                <span role="listitem" key={g.key || says} className="at-filterchip">
                  <span>{says}</span>
                </span>
              );
            })}
        </div>
      ) : null}

      {filters}

      {/* Nothing to draw, no table: its heading row with no rows under
          it read as a table with something missing, above the empty
          panel or the "nothing matches" line. */}
      {views && drawn === "table" ? (
        page.length === 0 ? null : <TableOrRows
          views={views}
          page={page}
          itemKey={itemKey}
          selecting={selecting}
          picked={picked}
          toggle={toggle}
          hold={holdProps}
          swallowed={swallowed}
          headingAt={(it, i) => {
            const of = groupRef.current;
            const run = counted && of ? of(it) : null;
            if (run === null || !of || (i > 0 && of(page[i - 1]) === run)) return null;
            const named = (groups || []).find((g) => g.key === run);
            return { label: named ? named.label : run, n: (counted && counted.get(run)) || 0 };
          }}
        />
      ) : (
      <div className={size === "small" ? "at-cardgrid" : "at-decklist2"}>
        {page.map((it, i) => {
          const id = itemKey(it);
          const on = picked.has(id);
          const of = groupRef.current;
          /* The run this one is in, and whether it is the first of it —
             which is where the heading goes. Read off the page rather
             than kept in a variable across the map, so this stays a
             function of the list it is drawing. */
          const run = counted && of ? of(it) : null;
          const opens = run !== null && of && (i === 0 || of(page[i - 1]) !== run);
          const tile = (
            <div
              className={`at-tilewrap${selecting ? " selecting" : ""}${on ? " picked" : ""}`}
              key={id}
              {...holdProps(id)}
              onClickCapture={(e) => {
                if (swallowed(e) || !selecting) return;
                e.preventDefault();
                e.stopPropagation();
                toggle(id);
              }}
            >
              {selecting && (
                <button
                  className={`at-ckbox pick${on ? " on" : ""}`}
                  aria-label={on ? "Deselect" : "Select"}
                  onClick={() => toggle(id)}
                >
                  {on ? "✓" : ""}
                </button>
              )}
              {renderItem(it, { selecting, selected: on })}
            </div>
          );
          if (!opens) return tile;
          const named = (groups || []).find((g) => g.key === run);
          return (
            <React.Fragment key={`run-${run}`}>
              <p className="at-grouphead">
                {named ? named.label : run}
                <span>{(counted && counted.get(run as string)) || 0}</span>
              </p>
              {tile}
            </React.Fragment>
          );
        })}
      </div>
      )}

      {shown.length > page.length && (
        <div className="at-row at-mt3">
          <button className="at-btn ghost sm" onClick={() => setLimit((n) => n + PAGE_SIZE)}>
            Show more — {shown.length - page.length} remaining
          </button>
        </div>
      )}

      {bare && !busy && emptyPanel}
      {!shown.length && !busy && !bare && (
        <p className="at-hint">
          {query ? `No ${many} match "${query}".` : empty}
        </p>
      )}

      {/* The slim bar at the foot while anything is ticked: how many, and
          one button for what can be done to them (0.728). It was a tray of
          every action as a button, seven of them on the Cards tab, which
          covered half a phone's screen over the very cards being chosen. */}
      {selecting && picked.size > 0 && (
        <div className="at-bulkfloat" ref={trayRef}>
          <span className="at-bulkcount">{picked.size} selected</span>
          <Button variant="primary" size="sm" className="at-bulkgo" onClick={() => setSheet("actions")}>
            Actions
          </Button>
        </div>
      )}

      {sheet === "sort" && sort ? <SortSheet sort={sort} onClose={shut} /> : null}

      {/* Filters take hold as they are ticked, as they did under the bar,
          and the button counts what is left; it only closes the panel. */}
      {sheet === "filter" && filter ? (
        /* One line saying what a chip does (0.738, the owner's 1a and 5a). */
        <PickSheet title="Filter" lede="Tap to show only matching cards." className="at-footsheet at-filtersheet" onClose={shut}>
          <div className="at-sheetbody">
            <FilterBar groups={filter.groups} onClear={filter.onClear} />
          </div>
          <div className="at-sheetfoot">
            <Button variant="primary" wide onClick={shut}>
              {`Show ${named(shown.length)}`}
            </Button>
          </div>
        </PickSheet>
      ) : null}

      {sheet === "actions" && selecting && picked.size > 0 ? (
        <PickSheet title={`${picked.size} selected`} className="at-actionsheet" onClose={shut}>
          <div className="at-sheetacts">
            {actions.map((a) => (
              <SheetAction
                key={a.label}
                icon={a.icon || "folder"}
                label={a.label}
                danger={a.danger}
                disabled={busy}
                onClick={() => {
                  const ids = [...picked];
                  setSheet("");
                  a.onClick(ids);
                }}
              />
            ))}
          </div>
        </PickSheet>
      ) : null}
    </div>
  );
}

/* ------------------------------------------------------------------
   A card, read only

   Used on both sides: a teacher checking their material, a student looking
   at a card between sessions.

   **Everything a saved card holds is on this screen.** Not the fields
   somebody thought worth showing when they wrote it, which is what this was
   until 0.192 and why it had fallen nine features behind the editor: a
   teacher could not see what kind of word a card was, what it was called
   between braces, which blanks it left, which of its forms were asked
   about, or which cell of a verb's table any of them sat in.

   The rule it is kept by, and the lists that keep it, are in
   `src/card-facts.ts` — the saved card is the contract between the two
   screens, so a read-out that says everything a card can hold cannot fall
   behind an editor whose every feature ends in a card being saved. What is
   here is the drawing of that: a panel per group of facts, in the order the
   editor asks for them, and one panel at the foot for whatever the lists do
   not describe yet, which is what keeps the promise true before anybody
   notices.
   ------------------------------------------------------------------ */

/** A labelled row: the name of the thing on the left, what it says on the
    right. Nothing at all where there is nothing to say. */
function ReadRow({ label, children }: { label?: Node; children?: Node }) {
  if (children === null || children === undefined || children === false || children === "") {
    return null;
  }
  return (
    <div className="at-readrow">
      <span className="at-readlabel">{label}</span>
      <span className="at-readvalue">{children}</span>
    </div>
  );
}

/**
 * The grammar a form or one of its accepted answers says about itself,
 * spelled out in full.
 *
 * Full labels rather than the short forms a tile wears: a read-out has the
 * room, and "sg. m." is shorthand for somewhere that has not. Read off what
 * the card holds rather than off the axes the pack asks about today, so a
 * value on a card whose axis has since been retired is still shown — it is
 * on the card, and this screen's whole job is to say so.
 */
function ReadGrammar({ of, lang, skipPerCard = false }: {
  of: Record<string, any>;
  lang: Lang;
  /** Left out where the axis is a fact about the card, which is said once
      above rather than under every form. */
  skipPerCard?: boolean;
}) {
  const said = dimsSaid(of, lang).filter((dim) => !(skipPerCard && dim.perCard));
  const lex = lexicalKeys().filter((key) => String(of[key] || "").trim());
  if (!said.length && !lex.length) return null;
  return (
    <>
      {said.map((dim) => (
        <ReadRow key={dim.field} label={dim.label}>
          {dimText(dim, of[dim.field])}
        </ReadRow>
      ))}
      {lex.map((key) => (
        <ReadRow key={key} label={lexicalLabel(lang, key)}>
          {String(of[key]).trim()}
        </ReadRow>
      ))}
    </>
  );
}

/** One form's words: every accepted answer with the transliteration and the
    grammar that belong to *it*, then what the form means. Blanks are drawn
    as the pills every other screen draws them as, never as braces. */
function ReadSaid({ form, lang }: { form: Record<string, any>; lang: Lang }) {
  const answers = answersOf(form, answerFields());
  return (
    <>
      {answers.map((answer, n) => (
        <div className="at-readanswer" key={n}>
          <p
            className="at-readword"
            lang={lang.id}
            dir={lang.direction}
            style={{ fontFamily: lang.fontStack, direction: lang.direction, ...scriptVars(lang) }}
          >
            <Written text={answer.text} />
          </p>
          {answer.lat ? <p className="at-readlat"><Written text={answer.lat} /></p> : null}
          {/* Beside the answer it is about rather than under the card:
              two accepted answers may be a masculine and a feminine, and a
              single label over the pair describes one of them. */}
          <ReadGrammar of={answer} lang={lang} skipPerCard />
        </div>
      ))}
      {form.en ? (
        <p className="at-readmeaning">
          <Written text={asMeaning(form.en)} />
        </p>
      ) : null}
    </>
  );
}

/** How a form sounds, at each speed it was recorded at. */
function ReadSound({ form }: { form: Record<string, any> }) {
  const clips = voicedClips(form);
  if (!clips.length) return null;
  return (
    <>
      <p className="at-eyebrow at-mt4">Recordings</p>
      <p className="at-hint">
        How it sounds, at each speed it was recorded at. Cards with a
        recording can be practiced by ear.
      </p>
      <ClipList clips={clips} />
    </>
  );
}

/**
 * What is recorded on a form and never asked in an exercise.
 *
 * Only what the answers above have not already said. A form's axes are
 * written flat on it *and* onto each of its accepted answers, so a card with
 * one spelling would otherwise print its gender twice on one screen — once
 * beside the word and once here — and a reader would be left looking for the
 * difference between them.
 */
function ReadReference({ form, lang }: {
  form: Record<string, any>;
  lang: Lang;
}) {
  const answers = answersOf(form, answerFields());
  const already = new Set<string>();
  for (const answer of answers) {
    for (const dim of dimsSaid(answer as Record<string, any>, lang)) already.add(dim.field);
    for (const key of lexicalKeys()) if (String((answer as Record<string, any>)[key] || "").trim()) already.add(key);
  }
  const dims = dimsSaid(form, lang).filter((dim) => !dim.perCard && !already.has(dim.field));
  const lex = lexicalKeys().filter((key) => String(form[key] || "").trim() && !already.has(key));
  const many = String(form.enMany || "").trim();
  if (!dims.length && !lex.length && !many) return null;
  return (
    <>
      <p className="at-eyebrow at-mt4">Reference</p>
      <p className="at-hint">Recorded on the card, but never asked in an exercise.</p>
      {dims.map((dim) => (
        <ReadRow key={dim.field} label={dim.label}>
          {dimText(dim, form[dim.field])}
        </ReadRow>
      ))}
      {lex.map((key) => (
        <ReadRow key={key} label={lexicalLabel(lang, key)}>
          {String(form[key]).trim()}
        </ReadRow>
      ))}
      {many ? <ReadRow label="English for more than one">{many}</ReadRow> : null}
    </>
  );
}

/** Whether a form is dealt as a question, and whether it is lent to other
    cards' sentences — the two ticks the editor puts under it. */
function ReadAsked({ form }: { form: Record<string, any> }) {
  return <p className="at-hint at-mt3">{askLine(form)}</p>;
}

/** One form of a card: its words, its sound, what is asked of it, and
    whatever the language records about it. */
/* The teacher's note, named for whoever is reading it (0.780, the owner's
   36a): the teacher wrote it for students, and a student reads it as
   theirs from their teacher. */
const noteHeading = (reader: Reader) => (reader === "student" ? "Your teacher's note" : "Your note for students");

function ReadForm({ form, lang, title, what, reader }: {
  form: Record<string, any>;
  lang: Lang;
  title: string;
  what: string;
  reader: Reader;
}) {
  return (
    <section className="at-panel">
      <p className="at-eyebrow">{title}</p>
      {what ? <p className="at-hint">{what}</p> : null}
      <ReadSaid form={form} lang={lang} />
      <ReadSound form={form} />
      {reader === "teacher" ? <ReadAsked form={form} /> : null}
      {form.note ? <ReadRow label={noteHeading(reader)}>{String(form.note)}</ReadRow> : null}
      {reader === "student" ? null : <ReadReference form={form} lang={lang} />}
    </section>
  );
}

/**
 * One of the tables a card lays its forms out in.
 *
 * Down the page and gathered under the row each cell sits on, which is how
 * the editor draws the same table and for the same reason: a grid of eight
 * columns is how a grammar book prints one and is unusable on a phone. The
 * heading names the table, and names the form it hangs off where a card
 * carries one per form — the pronouns on the end of a word.
 *
 * Until 0.192 these were listed as "other form 3", with nothing saying
 * which tense or which person any of them was.
 */
function ReadTable({ group, lang, reader }: {
  group: TableGroup;
  lang: Lang;
  reader: Reader;
}) {
  const word = group.of && group.owner ? String(group.owner.ar || group.owner.en || "") : "";
  /* A verb's *I* typed twice is read out as the one *I* it is, called
     plain "I" — see foldJoined. A form's own table joins nothing. */
  const cells = group.of ? group.cells : foldJoined(group.cells, group.spec).forms;
  const persons = group.of ? personsOf(group.spec) : personsFor({ subs: cells }, group.spec);
  /* Called by the name it goes by in its own row: Hebrew's past *I* is
     plain "I", its present *I* is "I (m)" beside "I (f)" — see personAt.
     The copies are gone from `cells`, so the table has no hole where one
     was. */
  const personOf = (cell: Record<string, any>) =>
    group.of
      ? persons.find((p) => p.id === colOf(cell))
      : personAt({ subs: cells }, group.spec, rowOf(cell), colOf(cell)) || persons.find((p) => p.id === colOf(cell));
  let row = "";
  return (
    <section className="at-panel">
      <p className="at-eyebrow">{tableTitle(group.spec)}{word ? ` — ${word}` : ""}</p>
      {/* Where the language offers the practices of a tense, the tense is
          what is learnt, and each question is about one person of it — see
          tense-skills.ts. Elsewhere a cell is learnt on its own. */}
      <p className="at-hint">
        {!group.of && (group.spec.practices || []).length
          ? "Each tense is learnt as one thing, with its own progress. Every question about it is about one person, and a person who keeps going wrong comes up more often."
          : "Every cell is a form of the word in its own right: its own recordings, its own progress, and asked as its own question."}
      </p>
      {cells.map((cell, i) => {
        const on = rowOf(cell);
        const opens = on !== row;
        row = on;
        const tense = tensesOf(group.spec).find((t) => t.id === on);
        const rowName = tense ? tense.label : on;
        /* A one-row table is named by its own name — "attached pronouns" —
           and a heading repeating it says nothing twice. */
        const heads = opens && rowName !== tableTitle(group.spec);
        const person = personOf(cell);
        return (
          <React.Fragment key={String(cell.id || i)}>
            {heads ? <p className="at-eyebrow at-mt3">{rowName}</p> : null}
            <div className="at-readcell">
              <span className="at-readlabel">
                {(person && person.label) || cellTitle(group.spec, cell)}
              </span>
              <span className="at-readvalue">
                <ReadSaid form={cell} lang={lang} />
                <ReadSound form={cell} />
                {reader === "teacher" ? <ReadAsked form={cell} /> : null}
                <ReadGrammar of={cell} lang={lang} skipPerCard />
              </span>
            </div>
          </React.Fragment>
        );
      })}
    </section>
  );
}

/**
 * The blanks a card leaves, what will go in them, and what it is met as.
 *
 * The three questions a frame raises, in the order a teacher asks them:
 * which holes are in it, whether the right vocabulary is behind each, and
 * whether every sentence it comes out as says something. The words and the
 * sentences need the rest of the collection to work out, so they appear
 * where the reader has it — a student's screen has the blanks and not the
 * pool, and says the first of the three.
 */
function ReadBlanks({ card, lang, cards }: {
  card: Record<string, any>;
  lang: Lang;
  cards?: Record<string, any>[];
}) {
  const [open, setOpen] = useState(false);
  const holes = blanksOn(card);
  const lead = leadOf(card);
  const fillers = useMemo(
    () => (cards && holes.length ? fillersOn(card, cards, lang) : null),
    [cards, holes.length, card, lang],
  );
  /* The examples are of the card's own words, so they are drawn for a card
     that leaves its holes there — a sentence. A conversation leaves them in
     its turns, and one example of each turn is not an example of the card. */
  const mine = slotsOf(lead);
  /* And counted over those same holes, so the number on the fold is the
     number of sentences behind it. */
  const combos = fillers ? combosOf(mine, fillers) : 0;
  const asked = useMemo(
    () => (fillers && open ? examplesOf(card, lead, cards || [], lang) : []),
    [fillers, open, card, lead, cards, lang],
  );
  if (!holes.length) return null;
  return (
    <section className="at-panel">
      <p className="at-eyebrow">Blanks in this card</p>
      <p className="at-hint">
        A hole in the card's own words, filled with a different word every
        time it is asked. What stands in it is every card that says it fills
        a blank of that name.
      </p>
      {holes.map((slot) => {
        const words = (fillers && fillers[slot]) || [];
        /* And which tenses this blank asks its verbs for, where the
           sentence has narrowed it to some — the one thing about a blank
           that is the teacher's answer rather than a fact read off the
           card's own words. Silent where it admits every tense, which is
           what a blank nobody has narrowed means. */
        const only = rowsLine(lang, slotRows(lead, slot));
        /* And which blank it agrees with, where the teacher linked it. */
        const link = slotLinks(lead)[slot] || "";
        return (
          <ReadRow key={slot} label={<span className="at-slot">{blankName(slot)}</span>}>
            <>
            {only ? <p className="at-hint">{`${slot} · ${only}`}</p> : null}
            {link ? <p className="at-hint">{`${blankName(slot)} · ${linkSaid(slot, link)}`}</p> : null}
            {!fillers ? null : words.length ? (
              <ul className="at-filllist">
                {words.slice(0, FILLS_SHOWN).map((value, i) => (
                  <li key={`${value.id || value.ar}-${i}`}>
                    <b lang={lang.id} dir={lang.direction} style={{ fontFamily: lang.fontStack, ...scriptVars(lang) }}>
                      {value.ar}
                    </b>
                    {value.lat ? <em>{value.lat}</em> : null}
                    {value.en ? <i>{asMeaning(value.en)}</i> : null}
                  </li>
                ))}
                {words.length > FILLS_SHOWN ? (
                  <li>
                    <i>and {words.length - FILLS_SHOWN} more</i>
                  </li>
                ) : null}
              </ul>
            ) : (
              "Nothing fills it yet"
            )}
            </>
          </ReadRow>
        );
      })}
      {/* And the card as a student actually meets it. Folded, because a
          frame the whole collection fills is met as hundreds of sentences
          and a section that opened on them would put the rest of the card
          below them; the heading says how many, which is the answer wanted
          oftener than the sentences. */}
      {fillers && mine.length ? (
        <>
          <button
            type="button"
            className="at-groupline at-groupfold at-mt3"
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
          >
            <span>Sentences students will see</span>
            <span className="at-groupcount">
              {combos ? plural(combos, "example") : "none yet"}
            </span>
            <Icon name={open ? "chevronUp" : "chevronDown"} size={24} />
          </button>
          {open ? (
            asked.length ? (
              <>
                <ol className="at-asked">
                  {asked.map((line, i) => (
                    <li className="at-askedline" key={i}>
                      <span className="at-askedsays">
                        <AskedScript line={line} lang={lang} />
                        <AskedMeanings en={line.en} />
                      </span>
                    </li>
                  ))}
                </ol>
                {combos > EXAMPLES_CEILING ? (
                  <p className="at-hint">
                    The first {plural(asked.length, "example")} of{" "}
                    {plural(combos, "example")}, which is as many as one screen
                    will draw. The rest are this card with other words in it.
                  </p>
                ) : null}
              </>
            ) : (
              <p className="at-hint">
                None yet. A blank in this card has no word behind it, so there
                is nothing to stand in it and no filled sentence to show.
              </p>
            )
          ) : null}
        </>
      ) : null}
    </section>
  );
}

/* How many of the words behind one blank a read-out lists before it starts
   counting instead. Past what a teacher reads down and short of what turns
   a card into a word list. */
const FILLS_SHOWN = 24;

/**
 * The names this card answers to: the ID the teacher gave it, and the
 * groups it is in.
 *
 * The other half of how a blank is filled — a group is a set of words a
 * sentence will take any of, and an ID is the one word it asks for — so
 * both are in one panel, which is where the editor puts them.
 */
function ReadNames({ card, lang, cards }: {
  card: Record<string, any>;
  lang: Lang;
  cards?: Record<string, any>[];
}) {
  const own = cardRef(card);
  const wrote = fillNames(card);
  /* The tags a card wears anyway: the kind of word it says it is, and
     `{{word}}` where it is one. Nobody ticks them, and a list of the blanks
     this card fills that left them out would be a list without the
     commonest two in it. */
  const anyway = fillsOf(card, kindOf(card, lang)).filter((name) => name !== own && !wrote.includes(name));
  const behind = (name: string): number =>
    (cards || []).filter((c) => fillsOf(c, kindOf(c, lang)).includes(name)).length;
  if (!own && !wrote.length && !anyway.length) return null;
  return (
    <section className="at-panel">
      <p className="at-eyebrow">What other cards call it</p>
      <p className="at-hint">
        A sentence borrows a word by name. Its card ID asks for it and no
        other; a group names a set of words a sentence will
        take any of.
      </p>
      <ReadRow label="Card ID">
        {own ? <span className="at-slot">{own}</span> : null}
      </ReadRow>
      <ReadRow label="Blanks this card can fill">
        {wrote.length || anyway.length ? (
          <span className="at-flags">
            {wrote.concat(anyway).map((name) => (
              <span className="at-flag" key={name}>
                {name}
                {cards ? ` · ${behind(name)}` : ""}
              </span>
            ))}
          </span>
        ) : null}
      </ReadRow>
    </section>
  );
}

/**
 * Whatever is on the card that `card-facts.ts` does not describe yet.
 *
 * Plain on purpose: it reads as a thing nobody has got round to naming,
 * which is exactly what it is, and in the meantime the teacher can see it.
 * The alternative is the one this screen spent years being — a field added
 * to a card and invisible to everybody who was not reading the source.
 *
 * The teacher's screen only. A student's card is an item on their device
 * and carries their own progress, which has a screen of its own.
 */
function ReadUnnamed({ card }: { card: Record<string, any> }) {
  const extra = unnamedOn(card);
  if (!extra.length) return null;
  return (
    <section className="at-panel">
      <p className="at-eyebrow">Also on this card</p>
      <p className="at-hint">
        Fields nothing has been written about yet, exactly as they are
        stored. A row that reads like this one is a row somebody still has to
        name — and it is here rather than nowhere, because a card says
        everything it holds.
      </p>
      {extra.map((one, i) => (
        <ReadRow key={`${one.where}.${one.key}-${i}`} label={one.key}>
          <span className="at-readraw">
            {one.at ? `${one.at} — ` : ""}
            {typeof one.value === "string" ? one.value : JSON.stringify(one.value)}
          </span>
        </ReadRow>
      ))}
    </section>
  );
}

/**
 * The card is described by what this reads rather than as a `Card`,
 * because both sides pass one: the teacher a card as the server holds it,
 * the learner an item as this device holds it. Neither is the other, and
 * the fields below are the ones they agree on.
 *
 * `reader` is the one difference between the two. A teacher needs to know
 * which decks carry a card, what it is called between braces and which of
 * its forms are lent out, because all of that is theirs to get right. A
 * student is holding the card; being told which shelf it came off answers a
 * question they did not ask, so their screen is the card itself. Nothing is
 * a student's alone — see Reader in card-facts.ts.
 *
 * @param props  Only a deck's id and title are read, to name where the card
 *   lives. `cards` is the rest of the collection, where the reader has it:
 *   what is behind a blank is a fact about the collection and not about this
 *   card.
 */
export function CardReadout({ card, lang, modules, cards, reader = "teacher" }: {
  card: Record<string, any> & { subs?: Record<string, any>[], decks?: string[] };
  lang?: Lang;
  modules: { id: string, title?: string }[];
  cards?: Record<string, any>[];
  reader?: Reader;
}) {
  const L = lang || LANGUAGES[DEFAULT_LANGUAGE];
  const teacher = reader === "teacher";
  /* The student's own card page (0.704): no "What it is", no line about
     what is asked, no Reference. See Reader in card-facts.ts. */
  const student = reader === "student";
  const forms: Record<string, any>[] = formsOf(card);
  const tables = tablesOn(card, L);
  /* The forms that are not cells of a table: a cell is a form like any
     other and is drawn under the table it sits in, which is what says
     which tense and which person it is. */
  const loose = forms.filter((f) => !isTableCell(f, L) && !isTenseForm(f));
  /* A word for a kind beside the word for one: its forms are told apart by
     name — One, Two, Several — rather than as other forms. */
  const ofKind = holdsKind(card);
  const titles = (card.decks || [])
    .map((id: string) => modules.find((d) => d.id === id))
    .map((d) => d && d.title)
    .filter(Boolean);

  /* A conversation reads as one: who spoke, what they said, what it meant.
     The card above it is built around a word and its other spellings,
     which is the wrong shape for four people taking turns — and this is
     the same picture the student sees in a session, drawn from the same
     classes, so the two cannot drift apart. */
  const speakers = (card.speakers || []).filter(Boolean);
  const nameOf = (who: number) => speakers[who] || speakers[0] || `Speaker ${who + 1}`;

  const whereItLives = (
    <section className="at-panel">
      <p className="at-eyebrow">Where it lives</p>
      <p className="at-hint">
        A card is seen through its modules. One in no module reaches nobody.
      </p>
      <ReadRow label="Language">{L.name}</ReadRow>
      <ReadRow label="Modules this card belongs to">
        {titles.length ? (
          <span className="at-flags">
            {titles.map((t) => (
              <span className="at-flag audio" key={t}>
                {t}
              </span>
            ))}
          </span>
        ) : (
          IN_NO_MODULE
        )}
      </ReadRow>
      {/* What the card is for, where it is not simply a card. A value
          reaches students with every deck whose phrases have a hole of
          its name, whatever deck it is filed in — which is the one case
          where "in no deck" above is not the whole story. */}
      {fillNames(card).length ? <ReadRow label="Fills">{fillNames(card).join(" · ")}</ReadRow> : null}
      {card.drill === false ? <ReadRow label="Whether students are asked this card">{NOT_DRILLED}</ReadRow> : null}
    </section>
  );

  if (isDialog(card)) {
    return (
      <div className="at-readout">
        <section className="at-panel">
          <p className="at-eyebrow">{isText(card) ? "The text" : "The scene"}</p>
          <p className="at-hint">
            {card.note ||
              (isText(card)
                ? "A text. Each sentence is practised in its own right, and the whole text is read through once they all are."
                : "A conversation. Each line is practised in its own right.")}
          </p>
          {/* Its name, which is where a conversation keeps the words a word
              card keeps in its own script: the card is the scene, and the
              scene is what it is called. */}
          <ReadRow label="Called">{asMeaning(leadOf(card).en)}</ReadRow>
          {/* A text's song (0.843): what it is, and a player to hear it by. */}
          {/* Called by the text's name, not the file's (0.845, the owner's 11a). */}
          {isText(card) && songOf(card) ? (
            <ReadSong song={{ ...(songOf(card) as { clip: string; name: string; secs: number }), name: asMeaning(String(leadOf(card).en || "")).trim() || (songOf(card) as { name: string }).name }} />
          ) : null}
          {/* Two people, one down each side — which is how a conversation
              is read everywhere else, and the difference between scanning
              a scene and parsing it. Three or four stay a list: there is
              no third side of a page. */}
          <div className={`at-scene at-mt3${isTwoSided(card) ? " sided" : ""}`}>
            {linesOf(card).map((line, i) => (
              <div
                className={`at-sceneline${sideOf(card, line.who || 0) === null ? "" : ` side${sideOf(card, line.who || 0)}`}`}
                key={line.id || i}
              >
                {isText(card) ? null : (
                  <span className={`at-speaker s${(line.who || 0) % 4}`}>{nameOf(line.who || 0)}</span>
                )}
                <div className="at-scenesaid">
                  <p className="at-arabic phrase" lang={L.id} dir={L.direction}
                    style={{ fontFamily: L.fontStack, direction: L.direction, ...scriptVars(L) }}>
                    <Written text={line.ar} />
                  </p>
                  {line.en ? <p className="at-scenemeaning"><Written text={asMeaning(line.en)} /></p> : null}
                  {line.lat ? <p className="at-scenemeaning"><Written text={line.lat} /></p> : null}
                  {clipsOf(line).length ? <ClipList clips={voicedClips(line)} /> : null}
                  {teacher ? <ReadAsked form={line as Record<string, any>} /> : null}
                  {/* The words hidden in the whole text with holes (0.841),
                      and when each line is sung (0.844): the teacher's to
                      see, not a student's, for whom the first gives the
                      exercise's answers away (0.845). */}
                  {isText(card) && !student ? (
                    <ReadRow label="Hidden in the text with holes">
                      {holesOf(card).filter((g) => g.line === i).map((g) => g.word).join(" · ")}
                    </ReadRow>
                  ) : null}
                  {/* When it is sung in the text's song (0.844). */}
                  {isText(card) && !student && Array.isArray((line as { at?: unknown }).at) ? (
                    <ReadRow label="Sung at">
                      {((line as { at?: number[] }).at || []).map((n) => clock(n)).join(" · ")}
                    </ReadRow>
                  ) : null}
                  {/* A chorus written once (0.847): how many times it comes. */}
                  {isText(card) && Number.isInteger((line as { times?: unknown }).times) && ((line as { times?: number }).times as number) > 1 ? (
                    <ReadRow label="Sung or said">{`${(line as { times?: number }).times} times`}</ReadRow>
                  ) : null}
                  <ReadTaught
                    of={line as Record<string, any>}
                    cards={cards}
                    label={isText(card) ? "Words this sentence teaches" : "Words this turn teaches"}
                  />
                  <ReadGrammar of={line as Record<string, any>} lang={L} />
                </div>
              </div>
            ))}
          </div>
        </section>

        {isText(card) ? null : (
        <section className="at-panel">
          <p className="at-eyebrow">Who the student plays</p>
          <p className="at-hint">
            {namedPart(card) === null
              ? `${NO_PART}. The question picks a part and takes them in turn, so a scene met twice has been held up from both ends.`
              : `${nameOf(namedPart(card) as number)} — their turns are the ones they produce when the whole scene is asked. Everything else is said to them.`}
          </p>
          <ReadRow label="People in this conversation">
            {speakers.length ? speakers.join(" · ") : null}
          </ReadRow>
        </section>
        )}

        <ReadBlanks card={card} lang={L} cards={cards} />

        {teacher ? whereItLives : null}
        {teacher ? <ReadUnnamed card={card} /> : null}
      </div>
    );
  }

  return (
    <div className="at-readout">
      {/* What the teacher said the card is, which decides what it is
          offered and which blanks it fills without anybody ticking one.
          First, because it is the first question the editor asks — before
          the editor opens, in the case of the three shapes. */}
      {student ? null : <ReadKind card={card} lang={L} />}

      {loose.map((f, i) => (
        <React.Fragment key={String(f.id || i)}>
          <ReadForm
            form={f}
            lang={L}
            reader={reader}
            title={i === 0 ? "The card" : (ofKind && cap(askLabel(f, card, L))) || `Other form ${i}`}
            what={
              i === 0
                ? student ? "" : "What a student is asked, and what counts as the answer."
                : `${ofKind ? "Another form of the word." : "Another way the same thing is said."} It is practiced on its own.`
            }
          />
          {/* The tables hanging off this form, directly under it: a card's
              own table under its word, and the pronouns a form takes under
              that form. */}
          {tables
            .filter((t) => t.of === (i === 0 ? "" : String(f.id || "")))
            .map((t) => <ReadTable key={`${t.of}-${tableTitle(t.spec)}`} group={t} lang={L} reader={reader} />)}
        </React.Fragment>
      ))}

      {/* And any table whose form is no longer on the card, which is a cell
          hanging off nothing. Drawn rather than dropped: it is on the card,
          and a teacher who can see it can fix it. */}
      {tables
        .filter((t) => t.of && !loose.some((f) => String(f.id || "") === t.of))
        .map((t) => <ReadTable key={`orphan-${t.of}`} group={t} lang={L} reader={reader} />)}

      <ReadExamples card={card} lang={L} />

      <ReadTenseExamples card={card} lang={L} cards={cards} />

      <ReadBlanks card={card} lang={L} cards={cards} />

      <ReadTaught of={card} cards={cards} label="Words this teaches" panel />

      {teacher ? <ReadNames card={card} lang={L} cards={cards} /> : null}

      {/* The note used to be a row of the panel below, which meant dropping
          that panel for the student would have dropped the note with it —
          and the note is the one thing in there written for them to read.
          It stands on its own now, so each screen keeps what it needs. */}
      {card.note ? (
        <section className="at-panel">
          <p className="at-eyebrow">{noteHeading(reader)}</p>
          <p className="at-hint">{card.note}</p>
        </section>
      ) : null}

      {teacher ? whereItLives : null}
      {teacher ? <ReadUnnamed card={card} /> : null}
    </div>
  );
}

/**
 * What the card says it is: the kind of word, whether it is a sentence,
 * what it is listed as, what it is worth as a number, and the axes that are
 * facts about the word rather than about one of its spellings.
 *
 * One panel, because it is one question asked in parts, and the editor asks
 * it in one block before anything else.
 */
function ReadKind({ card, lang }: { card: Record<string, any>; lang: Lang }) {
  const kind = categoryLabel(lang, card.category);
  const worth = card.value === undefined || card.value === null || card.value === ""
    ? ""
    : String(card.value);
  const lead = leadOf(card) as Record<string, any>;
  const perCard = dimsSaid(lead, lang).filter((dim) => dim.perCard);
  const name = String(card.name || "").trim();
  /* The number a card out of a number system stands for, as its language
     writes it in figures — the thing a learner meets on a price tag. */
  const numeral = String(card.numeral || "").trim();
  if (!kind && !worth && !numeral && !name && !perCard.length && !isSentence(card)) return null;
  return (
    <section className="at-panel">
      <p className="at-eyebrow">What it is</p>
      <p className="at-hint">
        What the teacher says this card is. It decides which table the card
        is laid out in, which grammar it is asked about, and which blanks it
        fills without anybody ticking one.
      </p>
      <ReadRow label="What kind of word this is">{kind}</ReadRow>
      {isSentence(card) ? <ReadRow label="Shape">{A_SENTENCE}</ReadRow> : null}
      {card.saidTo ? <ReadRow label="Said to">{saidToPerson(String(card.saidTo))}</ReadRow> : null}
      <ReadRow label="Name it is listed under">{name ? <Written text={name} /> : null}</ReadRow>
      <ReadRow label="Value">{worth}</ReadRow>
      <ReadRow label={lang.numeralsLabel ? `Written in ${lang.numeralsLabel}` : "Written in figures"}>
        {numeral ? (
          <span lang={lang.id} dir="ltr">
            {numeral}
          </span>
        ) : null}
      </ReadRow>
      {/* And, on one of the ten figures themselves, what a learner will
          hear them called — in Arabic, "Indian numerals". */}
      {numeral && /^numeral\.\d$/.test(String((card.source && card.source.slot) || "")) && lang.numeralsNote ? (
        <ReadRow label="Good to know">{lang.numeralsNote}</ReadRow>
      ) : null}
      {perCard.map((dim) => (
        <ReadRow key={dim.field} label={dim.label}>
          {dimText(dim, lead[dim.field])}
        </ReadRow>
      ))}
    </section>
  );
}

/**
 * The examples a verb's subjunctive is practised in — see VerbExample —
 * as they were written, gap and English words and all: that is the
 * teacher's own wording, and what each person's question is made from.
 */
function ReadExamples({ card, lang }: { card: Record<string, any>; lang: Lang }) {
  const examples: Record<string, any>[] = Array.isArray(card.examples) ? card.examples : [];
  const written = examples.filter((ex) => ex && (String(ex.ar || "").trim() || String(ex.en || "").trim()));
  if (!written.length) return null;
  return (
    <section className="at-panel" data-el="readout-examples">
      <p className="at-eyebrow">Sentences the subjunctive is practised in</p>
      <p className="at-hint">
        The subjunctive is practised only inside these, once for every person written in the table.
      </p>
      {written.map((ex, i) => (
        <ReadRow key={i} label={`Example ${i + 1}`}>
          <span lang={lang.id} dir={lang.direction}>{String(ex.ar || "").trim()}</span>
          {" — "}
          {String(ex.en || "").trim()}
        </ReadRow>
      ))}
    </section>
  );
}

/**
 * The examples a verb's other tenses are practised in (0.872), each as it
 * reads for the person it was written for: the pronoun and the form are the
 * app's to write, so the pattern itself would be nobody's wording.
 */
function ReadTenseExamples({ card, lang, cards }: { card: Record<string, any>; lang: Lang; cards?: Record<string, any>[] }) {
  const spec = skillTableOf(lang);
  const written = tenseExamplesOf(card);
  const pronouns = useMemo(() => pronounWordsOf((cards || []).filter((c) => c && (!c.lang || c.lang === lang.id))), [cards, lang.id]);
  if (!spec || !written.length) return null;
  return (
    <>
      {tensesOf(spec).map((tense) => {
        const mine = written.filter((ex) => ex.row === tense.id);
        if (!mine.length) return null;
        const cells = rowCells(card, tense.id, spec);
        return (
          <section className="at-panel" data-el="readout-tense-examples" key={tense.id}>
            <p className="at-eyebrow">Sentences the {tense.label} is practised in</p>
            {mine.map((ex, i) => {
              const said = tenseSentence(ex, cells, spec, pronouns);
              return (
                <ReadRow key={i} label={`Example ${i + 1}`}>
                  <span lang={lang.id} dir={lang.direction}>{said.ar}</span>
                  {" — "}
                  {said.en}
                </ReadRow>
              );
            })}
          </section>
        );
      })}
    </>
  );
}

/**
 * The word cards a phrase, a sentence or one turn of a conversation says it
 * teaches — each practised inside it as well as on its own.
 *
 * The words, not the ids: nobody can read an id. Where the reader has no
 * collection to look them up in there is nothing truthful to print but how
 * many there are, which is what a student's screen gets.
 */
function ReadTaught({ of, cards, label, panel = false }: {
  of: Record<string, any>;
  cards?: Record<string, any>[];
  label: string;
  /** A panel of its own, as it is on a card; a line, as it is in a turn. */
  panel?: boolean;
}) {
  const ids: string[] = ((of && of.uses) || []).map((x: unknown) => String(x || "")).filter(Boolean);
  if (!ids.length) return null;
  const words = cards
    ? ids
        .map((id: string) => (cards || []).find((c: Record<string, any>) => String(c.id) === id))
        .map((c) => (c ? shownAlternatives(wordOf(c).ar) || shownAlternatives(leadOf(c).en) || String(c.name || "") : ""))
        .filter(Boolean)
    : [];
  /* A card's accepted answers are kept apart by the dot, so the cards
     themselves are kept apart by something else: a comma on a line, a line
     each in a panel. */
  if (!panel) {
    return (
      <p className="at-hint">
        {label}: {words.length ? words.join(", ") : `${ids.length}`}
      </p>
    );
  }
  return (
    <section className="at-panel">
      <p className="at-eyebrow">{label}</p>
      <p className="at-hint">
        Each of these is practised inside this card as well as on its own,
        which is how a word is met in more than one place without anything
        being invented.
      </p>
      {words.length
        ? words.map((w, i) => <p className="at-readvalue" key={i}>{w}</p>)
        : <p className="at-readvalue">{ids.length}</p>}
    </section>
  );
}

/* ------------------------------------------------------------------
   Ticking things

   The same rows wherever a set is chosen from: decks on a card, courses
   on a deck, cards into a deck. A real checkbox, so it behaves like one
   for a keyboard and a screen reader.
   ------------------------------------------------------------------ */

export function CheckList({ options, chosen, onToggle, empty }: {
  /* `disabled` shows a choice that cannot be made — a locked deck — rather
     than leaving it off, so its absence is not a puzzle. */
  options: { id: string, title?: Node, note?: Node, disabled?: boolean }[];
  chosen?: string[];
  onToggle?: (id: string, wasOn: boolean) => void;
  empty?: Node;
}) {
  if (!options.length) {
    return empty ? (
      <p className="at-hint">
        {empty}
      </p>
    ) : null;
  }
  return (
    <div className="at-ticklist">
      {options.map((o) => {
        const on = (chosen || []).includes(o.id);
        return (
          <label className={`at-tickrow${o.disabled ? " off" : ""}`} key={o.id}>
            <input
              type="checkbox"
              checked={on}
              disabled={o.disabled}
              onChange={() => !o.disabled && onToggle && onToggle(o.id, on)}
            />
            <span className="at-tickbody">
              <b>{o.title}</b>
              {o.note ? <i>{o.note}</i> : null}
            </span>
          </label>
        );
      })}
    </div>
  );
}

/* ------------------------------------------------------------------
   A screen

   Every full-screen view in the app — editors, settings, pickers, the
   guide — is this one shell: back at the left, a title, at most one action
   at the right, a scrolling body. It sits above the app chrome so nothing
   else competes for attention. Dialogs are the same shell too: a dialog is
   a small screen, not a different kind of thing, and on a phone a sheet
   that the keyboard can push off the bottom is worse than a screen.
   ------------------------------------------------------------------ */

/*
 * Where something that floats above the whole app belongs in the document.
 *
 * The colour tokens live on the app root, not on :root, so a portal into
 * document.body renders on a themeless background — dark text on dark, or
 * nothing at all. Everything that escapes its parent goes into `.at`
 * instead.
 *
 * Looked up after mounting rather than during the first render: on that
 * first pass the app root is not in the document yet, and looking too early
 * silently falls back to the body, which is exactly the case that loses the
 * theme. Until it is found the caller renders where it was written, which
 * looks the same.
 */
function useAppHost() {
  const [host, setHost] = useState<Element | null>(null);
  useEffect(() => {
    setHost(document.querySelector(".at") || document.body);
  }, []);
  return host;
}

/*
 * Anything that has to sit over the whole app rather than inside whatever
 * drew it.
 *
 * A confirmation and a screen each portal themselves for the same reason —
 * a z-index is only compared against siblings, so a thing raised from
 * inside a space frame competes from inside that frame's layer and loses
 * to anything portalled. A sheet raised from inside the card editor has
 * exactly that problem, and copying the four lines a third time is how the
 * three would come to disagree about where the app's root is.
 *
 * Nothing until the host is found, which is one render: there is no root
 * to portal into before the first effect runs.
 */
export function Overlay({ children }: { children?: Node }) {
  const host = useAppHost();
  return host ? createPortal(children, host) : null;
}

/* --- TopBanner ----------------------------------------------------
   The few things that must not be missed — work saved on this device and
   not yet sent is the first — said in a solid band across the very top of
   the window, above the wordmark, the space selector and the corner menu.
   A Notice inside a tab is read by somebody looking at that tab; this is
   for what is true of the app however far down the page they are.

   The band lives in one place, BannerHost, which the app draws once at its
   root; whoever has something to say portals a TopBanner into it, so two
   at once stack rather than overlap. The host measures itself into
   --banner-h on the document, and everything pinned to the top of the
   window — the chrome, a screen, the page itself — moves down by that
   much, so the band covers nothing. With nothing in it the host is empty,
   --banner-h is 0, and the layout is exactly what it was without it. */
export function BannerHost() {
  const ref: React.MutableRefObject<HTMLDivElement | null> = useRef(null);
  useEffect(() => {
    const el = ref.current;
    const root = document.documentElement;
    if (!el) return undefined;
    const measure = () => root.style.setProperty("--banner-h", `${el.offsetHeight}px`);
    measure();
    if (typeof ResizeObserver === "undefined") return undefined;
    const watch = new ResizeObserver(measure);
    watch.observe(el);
    return () => {
      watch.disconnect();
      root.style.removeProperty("--banner-h");
    };
  }, []);
  return <div className="at-banners" ref={ref} />;
}

/* `actions`, where there are any, are a button or two at the end of the
   band: a message that needs doing something about, like reloading for a
   new version, carries its buttons with it. */
export function TopBanner({ kind = "warn", actions, oneLine, children }: {
  kind?: "warn" | "error";
  actions?: Node;
  /** The words and the actions on one line, the words cut short (0.574). */
  oneLine?: boolean;
  children?: Node;
}) {
  const [host, setHost] = useState<Element | null>(null);
  useEffect(() => {
    setHost(document.querySelector(".at-banners"));
  }, []);
  if (!children || !host) return null;
  return createPortal(
    <div className={`at-banner ${kind}${oneLine ? " oneline" : ""}`} role={kind === "error" ? "alert" : "status"}>
      <span className="what">{children}</span>
      {actions ? <span className="at-banneracts">{actions}</span> : null}
    </div>,
    host,
  );
}

/* ==================================================================
   The snackbar
   ==================================================================

   A sentence that appears, is read, and goes: a save confirmed, a change
   quietly refused, a setting that will expire. It is the app's answer to
   "did that work?", and it exists so that answer is not a page reload.

   Three rules it is built around:

   - It never asks for anything. Nothing here needs a tap, nothing here
     blocks, and losing it costs nothing — which is why it is allowed to
     vanish on a timer. Anything that must be acknowledged is a
     ConfirmModal, and anything that must persist is a Notice.
   - One at a time. A second message replaces the first rather than
     stacking, because two floating pills in a corner are read as one
     block of noise and neither gets read.
   - It is announced. `role="status"` means a screen reader hears the save
     confirmed too, rather than a sighted-only reassurance.

   The trainer already had a private version of this — a `notice` string, a
   timer ref and a `flash()` — while the teaching and admin screens had no
   way to say "saved" at all. This is that mechanism, moved somewhere both
   can reach.
*/

const SNACK_DWELL_MS = 4000;

export function Snackbar({ message, kind = "info", onDismiss, undo }: {
  message?: Node;
  kind?: string;
  onDismiss?: () => void;
  /** A way back from what the message reports — Remove's Undo. */
  undo?: () => void;
}) {
  const host = useAppHost();

  const view = (
    <div className={`at-snack ${kind}`} role="status" aria-live="polite">
      <span className="msg">{message}</span>
      {undo && (
        <button className="at-snackundo" onClick={() => { undo(); if (onDismiss) onDismiss(); }}>
          Undo
        </button>
      )}
      {onDismiss && (
        <button className="at-snackx" onClick={onDismiss} aria-label="Dismiss">
          <Icon name="close" size={16} />
        </button>
      )}
    </div>
  );

  if (typeof document === "undefined" || !host) return view;
  return createPortal(view, host);
}

/*
 * The state behind it, for the one component that hosts the snackbar.
 *
 * Returns the node as well as the opener so the host has nothing to
 * assemble: render `node` once, near the end of the tree, and call `show`
 * from anywhere.
 */
export function useSnackbarState({ dwell = SNACK_DWELL_MS }: { dwell?: number } = {}) {
  const [snack, setSnack] = useState<{ id: number; message: string; kind: string; undo?: () => void } | null>(null);
  const timer: React.MutableRefObject<ReturnType<typeof setTimeout> | null> = useRef(null);
  /* Numbered so that a second message remounts the pill rather than
     swapping the text inside the old one: without it the entrance is played
     once and every later message arrives silently, in place. */
  const seq = useRef(0);

  const dismiss = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    setSnack(null);
  }, []);

  const show = useCallback(
    (message: unknown, kind = "info", undo?: () => void) => {
      const text = String(message == null ? "" : message).trim();
      /* An empty message would show an empty pill, which reads as a bug. */
      if (!text) return;
      if (timer.current) clearTimeout(timer.current);
      seq.current += 1;
      setSnack({ id: seq.current, message: text, kind, undo });
      timer.current = setTimeout(() => {
        timer.current = null;
        setSnack(null);
      }, dwell);
    },
    [dwell]
  );

  /* A message raised by the last thing a screen did before unmounting would
     otherwise leave its timer running against a gone component. */
  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  return {
    show,
    dismiss,
    current: snack,
    node: snack ? (
      <Snackbar key={snack.id} message={snack.message} kind={snack.kind} undo={snack.undo} onDismiss={dismiss} />
    ) : null,
  };
}

/*
 * And the way everything below the host reaches it. The saves that most
 * want to confirm themselves — a card, a deck, a course — happen several
 * components down from where the pill is rendered, and threading a
 * callback through all of them would put a prop on every screen for the
 * sake of one line each.
 *
 * Outside a provider `show` is a no-op rather than a crash: the gallery
 * renders these components with nothing hosting them, and a notification
 * that goes nowhere is not worth taking a screen down for.
 */
const noSnackbar: (message: string, kind?: string, undo?: () => void) => void = () => {};
const SnackbarContext = React.createContext(noSnackbar);

export function SnackbarProvider({ show, children }: {
  show?: (message: string, kind?: string, undo?: () => void) => void;
  children?: Node;
}) {
  return <SnackbarContext.Provider value={show || noSnackbar}>{children}</SnackbarContext.Provider>;
}

/*
 * A screen's one way to do something that may fail: busy while it runs,
 * the error where the screen shows it, and a word when it worked (0.580).
 * Admin, Teaching and Super admin's Spaces each had their own copy, which
 * differed in three small ways — kept as options here:
 *
 *   refresh      run after it worked, before anything is said
 *   snackErrors  say a failure aloud as well as on the screen
 *   quietDone    say "done" plainly rather than as good news
 *   before       run first (Teaching clears its locked-deck tally)
 *   instead      what to say in place of "done", when there is something
 *                more important (a locked deck kept a change from landing)
 *
 * `run` answers what the work returned, or undefined if it failed.
 */
export function useRun({ refresh, snackErrors = false, quietDone = false, before, instead }: {
  refresh?: () => unknown;
  snackErrors?: boolean;
  quietDone?: boolean;
  before?: () => void;
  instead?: () => string | null;
} = {}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const snack = useSnackbar();
  const { caught, ok } = useReach();
  /* Said at the foot of the app however deep the screen it was started
     from — see WorkingNote. */
  useWorking(busy);
  const opts = useRef({ refresh, snackErrors, quietDone, before, instead });
  opts.current = { refresh, snackErrors, quietDone, before, instead };
  const run = useCallback(async (fn: () => Promise<any>, done?: string | ((out: any) => string)): Promise<any> => {
    const o = opts.current;
    setBusy(true);
    if (o.before) o.before();
    /* Whether the work itself went through. If only the reading-again
       after it failed, Retry must read again, not do the work twice. */
    let did = false;
    try {
      const out = await fn();
      did = true;
      ok();
      if (o.refresh) await o.refresh();
      setError("");
      const warn = o.instead ? o.instead() : null;
      if (warn) snack(warn, "warn");
      else if (done) snack(typeof done === "function" ? done(out) : done, o.quietDone ? undefined : "good");
      return out;
    } catch (e) {
      /* Out of reach: said by the snackbar, whose Retry does this again
         (0.636), rather than under the screen. */
      const again = did
        ? async () => {
            const r = opts.current.refresh;
            try {
              if (r) await r();
              ok();
            } catch (e2) {
              caught(e2, again);
            }
          }
        : () => runRef.current(fn, done);
      if (caught(e, again)) {
        setError("");
        return undefined;
      }
      const said = API.explain(e);
      setError(said);
      if (o.snackErrors) snack(said, "warn");
      return undefined;
    } finally {
      setBusy(false);
    }
  }, [snack, caught, ok]);
  const runRef = useRef(run);
  runRef.current = run;
  const clearError = useCallback(() => setError(""), []);
  return { run, busy, setBusy, error, setError, clearError };
}

/**
 * A stored picture, by its hash: its data URL once it has arrived, and
 * whether it could not be had. One fetch per picture per session, shared
 * by every screen — see pictures.ts. An empty hash asks for nothing.
 */
export function usePicture(hash: string) {
  const [got, setGot] = useState<{ hash: string; src: string; lost: boolean }>({ hash: "", src: "", lost: false });
  useEffect(() => {
    if (!hash) return undefined;
    let live = true;
    pictureData(hash).then(
      (src) => live && setGot({ hash, src, lost: false }),
      () => live && setGot({ hash, src: "", lost: true }),
    );
    return () => {
      live = false;
    };
  }, [hash]);
  return got.hash === hash ? { src: got.src, lost: got.lost } : { src: "", lost: false };
}

export function useSnackbar() {
  return React.useContext(SnackbarContext) || noSnackbar;
}

/*
 * Copying to the clipboard, said aloud (0.784). Every Copy in the app goes
 * through here so that every one confirms itself the same way: a snackbar
 * saying what was copied, or, where the browser refuses the clipboard
 * (a page not on https, a locked-down browser), one saying so — rather
 * than a button that was pressed and seemed to do nothing.
 *
 * Answers whether the copy went through, for a screen that has its own
 * fallback when it did not (Reports puts the text on screen to select).
 * `quietFailure` leaves the refusal to that fallback.
 */
export const COPY_REFUSED = "This browser wouldn't let the app copy that. Select it and copy it by hand.";

export function useCopy() {
  const snack = useSnackbar();
  return useCallback(
    async (text: string, said = "Copied", { quietFailure = false }: { quietFailure?: boolean } = {}): Promise<boolean> => {
      try {
        if (typeof navigator === "undefined" || !navigator.clipboard) throw new Error("no-clipboard");
        await navigator.clipboard.writeText(text);
        snack(said, "good");
        return true;
      } catch {
        if (!quietFailure) snack(COPY_REFUSED, "warn");
        return false;
      }
    },
    [snack],
  );
}

/* ==================================================================
   Can't reach the server (0.636)
   ==================================================================

   One large snackbar, with Retry, wherever the server could not be
   reached — see reach.ts for why it is one and not thirty. Unlike the
   snackbar above it asks for something, so it does not go on a timer: it
   stays until Retry works, the connection comes back and that works, or
   it is closed.

   A screen takes part through useReach:

     const reach = useReach();
     try { await API.thing(); reach.ok(); }
     catch (e) { if (!reach.caught(e, () => doThing())) setError(API.explain(e)); }

   `caught` answers whether the snackbar took the failure. If it did, the
   screen says nothing of its own beyond, for a list that could not load,
   a short line where the list would be. The failure is held while the
   screen is open and let go when it closes, so Retry never resends a form
   nobody can see any more.
*/

/**
 * Hold a failure while this is mounted and `retry` is given; let it go
 * when either stops. For a failure found in one place and shown in
 * another: the trainer finds that the courses could not load, and the
 * Courses screen, while it is open, is what holds it.
 */
export function useReachHold(retry: (() => unknown) | null | undefined, { detail, auto = true }: { detail?: string; auto?: boolean } = {}) {
  const latest = useRef(retry);
  latest.current = retry;
  const said = useRef({ detail, auto });
  said.current = { detail, auto };
  const on = !!retry;
  /* A layout effect, so a retry that worked lets go in the same commit
     that shows it worked — before "Still can't reach the server" could be
     said about it. */
  useLayoutEffect(() => {
    if (!on) return undefined;
    const id = holdReach({
      retry: () => (latest.current ? latest.current() : undefined),
      detail: said.current.detail,
      auto: said.current.auto,
    });
    return () => releaseReach(id);
  }, [on]);
}

export function useReach({ detail, auto = true }: { detail?: string; auto?: boolean } = {}) {
  /* How many times it has failed in a row; nought is not waiting. Counted
     so that pressing the same button into the same wall shows the
     snackbar again after it was closed. */
  const [failed, setFailed] = useState(0);
  const retryRef = useRef<() => unknown>(() => {});
  const on = failed > 0;
  /* Stable, so holding it does not start again on every render. */
  const [retry] = useState(() => () => retryRef.current());
  useReachHold(on ? retry : null, { detail, auto });
  useEffect(() => {
    if (failed > 1) showReach();
  }, [failed]);
  const caught = useCallback((e: unknown, again: () => unknown): boolean => {
    if (!isUnreachable(e)) {
      setFailed(0);
      return false;
    }
    retryRef.current = again;
    setFailed((n) => n + 1);
    return true;
  }, []);
  const ok = useCallback(() => setFailed(0), []);
  /* The same object every render, so a callback that names it in its
     dependencies is not made again each time. */
  return useMemo(() => ({ caught, ok }), [caught, ok]);
}

/** The bar itself, drawn from what it is told: the gallery shows it still. */
export function ReachBar({ again = false, retrying = false, detail = "", title = "", onRetry, onDismiss, still = false }: {
  again?: boolean;
  retrying?: boolean;
  detail?: string;
  /** In place of "Can't reach the server": "Sync failed" (0.655). */
  title?: string;
  onRetry?: () => void;
  onDismiss?: () => void;
  /** In the page rather than floating over it: the gallery. */
  still?: boolean;
}) {
  return (
    <div className={`at-reachbar${still ? " still" : ""}`} role="alert">
      <Icon name="cloud-off" size={22} />
      <span className="msg">
        <strong>{title || (again ? "Still no connection" : "No connection")}</strong>
        {detail ? <span className="detail">{detail}</span> : null}
      </span>
      <button className="at-reachretry" onClick={onRetry} disabled={retrying}>
        {retrying ? "Retrying…" : "Retry"}
      </button>
      {onDismiss && (
        <button className="at-snackx" onClick={onDismiss} aria-label="Dismiss">
          <Icon name="close" size={16} />
        </button>
      )}
    </div>
  );
}

/*
 * The one place the bar is drawn: beside the app, in main.tsx, so it is the
 * same bar on the sign-in page as everywhere else. Put inside the app's
 * root for its theme, and found again each time it changes, because the
 * sign-in page and the app are different roots.
 */
export const BACK_ONLINE = "You're back online!";

export function ReachSnackbar() {
  const [s, setS] = useState<ReachState>(reachState);
  useEffect(() => watchReach(setS), []);
  useEffect(() => {
    if (typeof document === "undefined") return undefined;
    document.documentElement.classList.toggle("at-reaching", s.shown);
    return () => document.documentElement.classList.remove("at-reaching");
  }, [s.shown]);
  /* After "No connection", the word that it is over (0.799): the ordinary
     green snackbar, for as long as any other, in the bar's place. Drawn
     here rather than by the app's own snackbar so that it is said on the
     sign-in page too. Numbered like the app's, so saying it again plays
     its entrance again. */
  const [backShown, setBackShown] = useState(0);
  /* Only a new one: not one said before this was drawn. */
  const backSeen = useRef(s.back);
  useEffect(() => {
    if (s.back <= backSeen.current) return undefined;
    backSeen.current = s.back;
    setBackShown(s.back);
    const t = setTimeout(() => setBackShown(0), SNACK_DWELL_MS);
    return () => clearTimeout(t);
  }, [s.back]);
  const backing = !!backShown && !s.shown;
  /* Anything the app says at the same moment — "Saved", from the retry
     that just worked — goes above it rather than on top of it. */
  useEffect(() => {
    if (typeof document === "undefined") return undefined;
    document.documentElement.classList.toggle("at-backing", backing);
    return () => document.documentElement.classList.remove("at-backing");
  }, [backing]);
  if (backing) {
    const msg = (
      <div key={backShown} className="at-snack good at-back" role="status" aria-live="polite">
        <span className="msg">{BACK_ONLINE}</span>
        <button className="at-snackx" onClick={() => setBackShown(0)} aria-label="Dismiss">
          <Icon name="close" size={16} />
        </button>
      </div>
    );
    if (typeof document === "undefined") return msg;
    return createPortal(msg, document.querySelector(".at") || document.body);
  }
  if (!s.shown) return null;
  const view = (
    <ReachBar
      again={s.again}
      retrying={s.retrying}
      detail={s.detail}
      title={s.title}
      onRetry={() => void retryReach()}
      onDismiss={dismissReach}
    />
  );
  if (typeof document === "undefined") return view;
  return createPortal(view, document.querySelector(".at") || document.body);
}

/* How many screens are open. A screen opened from inside a space is nested in
   an element that is already positioned, so it cannot out-layer the app chrome
   with z-index alone — the nesting caps it. Rather than fight that, the chrome
   is hidden for as long as any screen is up. Counted, because a screen can
   open another one. */
/* Every open screen, oldest first. Only the last one answers Escape, so a
   screen opened on top of another doesn't take both down with one key. */
const SCREEN_STACK: any[] = [];

/* Open confirmations. A modal is above every screen by construction, so
   while one is up Escape belongs to it and a screen must not also answer —
   otherwise one key cancels the question and walks out of the screen that
   asked it. Counted rather than flagged for the same reason the screens are:
   a confirmation can be raised from inside another one. */
let MODALS_OPEN = 0;
export function modalIsOpen() {
  return MODALS_OPEN > 0;
}

/*
 * Held by anything laid over a screen that answers Escape itself — a
 * picture opened large on a card being read (0.760) — so the screen under
 * it does not answer the same key and close as well. As a confirmation
 * holds it, see ConfirmModal.
 */
export function useModalHold() {
  useEffect(() => {
    MODALS_OPEN++;
    return () => {
      MODALS_OPEN = Math.max(0, MODALS_OPEN - 1);
    };
  }, []);
}

/*
 * The page under anything that covers it stays where it is.
 *
 * A screen, a confirmation or a sheet is laid over the page rather than
 * replacing it, so the page is still there underneath — and still
 * scrollable. A card opened from a long list showed a scroll bar as long
 * as the list, and the wheel walked the hidden list up and down while the
 * card sat still. Every layer that covers the page holds this while it is
 * up; the page is locked while any of them is.
 *
 * Counted, because they stack: a confirmation over a screen. Each used to
 * save and restore the body's overflow itself, and two closing out of
 * order restored each other's saved value.
 */
let PAGE_LOCKS = 0;
export function usePageLock(on = true) {
  useEffect(() => {
    if (!on || typeof document === "undefined") return undefined;
    PAGE_LOCKS++;
    document.documentElement.classList.add("at-pagelocked");
    return () => {
      PAGE_LOCKS = Math.max(0, PAGE_LOCKS - 1);
      if (!PAGE_LOCKS) document.documentElement.classList.remove("at-pagelocked");
    };
  }, [on]);
}

/*
 * A menu that hangs off a button and stays on the screen.
 *
 * Which way a menu should open was decided in the stylesheet, one menu at
 * a time, from where its button sat — and a button moves: the card's
 * status went from the start of a line to the end of the card's top line,
 * and its menu, still told to open rightward, opened off the side of the
 * phone. This measures instead. Drawn where the stylesheet puts it, then
 * moved back in by however far it crosses either side of the window, and
 * cut to the room left below it, scrolling inside, if it runs off the
 * foot.
 *
 * Every menu that drops from a button is one of these — the filters, a
 * card's status, the corner menu, the space selector — with its look and
 * its side left to its own class.
 */
const POPOVER_GUTTER = 8;
export function Popover({ className = "", children, onClose, ...rest }: {
  className?: string;
  children?: Node;
  /** Called on any click once it is open, its own included — a menu is
      left by choosing from it or by tapping anywhere else (0.580: five
      screens wrote this listener out by hand). */
  onClose?: () => void;
} & Record<string, any>) {
  const ref: React.MutableRefObject<HTMLDivElement | null> = useRef(null);
  const closing = useRef(onClose);
  closing.current = onClose;
  /* An open menu is shut by a back swipe, as by a tap elsewhere (0.766). */
  useBack(onClose);
  useEffect(() => {
    if (!closing.current) return undefined;
    const close = () => {
      if (closing.current) closing.current();
    };
    window.addEventListener("click", close);
    return () => window.removeEventListener("click", close);
  }, []);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || typeof window === "undefined") return undefined;
    const fit = () => {
      el.style.translate = "";
      el.style.maxHeight = "";
      const r = el.getBoundingClientRect();
      if (!r.width && !r.height) return;
      const wide = document.documentElement.clientWidth || window.innerWidth;
      const tall = window.innerHeight;
      let dx = 0;
      if (r.right > wide - POPOVER_GUTTER) dx = wide - POPOVER_GUTTER - r.right;
      if (r.left + dx < POPOVER_GUTTER) dx = POPOVER_GUTTER - r.left;
      if (dx) el.style.translate = `${Math.round(dx)}px 0`;
      if (r.bottom > tall - POPOVER_GUTTER) {
        el.style.maxHeight = `${Math.max(120, Math.floor(tall - POPOVER_GUTTER - r.top))}px`;
        el.style.overflowY = "auto";
      }
      /* A menu that opens upward, off the bar at the foot of the window,
         runs out of room at the top instead. */
      if (r.top < POPOVER_GUTTER) {
        el.style.maxHeight = `${Math.max(120, Math.floor(r.bottom - POPOVER_GUTTER))}px`;
        el.style.overflowY = "auto";
      }
    };
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, []);
  return (
    <div ref={ref} className={`at-popover${className ? " " + className : ""}`} {...rest}>
      {children}
    </div>
  );
}

/*
 * The class hides the app chrome, and it used to come off only when the
 * stack emptied. That made one entry outliving its component permanent: the
 * chrome stayed hidden for the rest of the session and only a reload
 * brought it back, which is a poor trade for a counter that is only ever an
 * approximation of what is on screen.
 *
 * The document is the thing that actually knows. A screen React has taken
 * down is no longer connected, so any entry whose element has gone is
 * dropped before the class is set — a stale one corrects itself the next
 * time any screen opens or closes, instead of wedging the app.
 *
 * A screen that is merely hidden — Suspense does this while a chunk
 * loads — stays connected, so it still counts, which is right: it is
 * coming back.
 */
/*
 * The element is read from the screen's ref each time, never kept from when
 * it opened (0.763). A screen draws once where it was written and then
 * again at the app's root, so the element seen at opening is gone a moment
 * later; kept, it made every open screen look stale here. The first Escape
 * then dropped the screen from the stack and did nothing, and the chrome
 * came back over a screen still open.
 */
const elOf = (entry: any): Element | null => (entry && entry.ref ? entry.ref.current : null);
function reconcileScreens() {
  for (let i = SCREEN_STACK.length - 1; i >= 0; i--) {
    const el = elOf(SCREEN_STACK[i]);
    if (el && !el.isConnected) SCREEN_STACK.splice(i, 1);
  }
  document.body.classList.toggle("at-screening", SCREEN_STACK.length > 0);
  shutBehind();
}

/*
 * What is under the open screen is out of reach while it is open (0.763).
 *
 * A screen covers the whole window, but the page under it was still there
 * for the keyboard and a screen reader: Tab walked into it and a screen
 * reader read it as if it were on top. So while a screen is open, the page
 * (.at-wrap), the bar at the foot (.at-dock) and any screen beneath it are
 * made inert. Only those: the banner, the message at the foot, a
 * confirmation and a sheet all sit above a screen and must stay live — a
 * message's Undo is pressed with a screen open.
 */
const SHUT: Set<Element> = new Set();
function shutBehind() {
  const topEl = SCREEN_STACK.length ? elOf(SCREEN_STACK[SCREEN_STACK.length - 1]) : null;
  const root = topEl && topEl.isConnected ? topEl.parentElement : null;
  const want: Set<Element> = new Set();
  if (topEl && root) {
    for (const child of Array.from(root.children)) {
      if (child === topEl || child.contains(topEl)) continue;
      if (child.matches(".at-wrap, .at-dock, .at-screen")) want.add(child);
    }
  }
  for (const el of Array.from(SHUT)) {
    if (want.has(el)) continue;
    el.removeAttribute("inert");
    SHUT.delete(el);
  }
  for (const el of want) {
    if (SHUT.has(el) || el.hasAttribute("inert")) continue;
    el.setAttribute("inert", "");
    SHUT.add(el);
  }
}

/*
 * Back to the top, whatever is doing the scrolling.
 *
 * The page itself, not the window: window.scrollTo is the canonical call
 * but jsdom answers it with an error on the virtual console, and the
 * smoke run treats console errors as failures. Assigning scrollTop is the
 * same thing, works in every browser, and is silent where there is no
 * layout to scroll. document.scrollingElement is <html> in the standards
 * mode every browser is in here; the fallback is for a document that has
 * none, which is a document with nothing to scroll anyway.
 */
export function scrollToTop() {
  const el = typeof document === "undefined" ? null : document.scrollingElement || document.documentElement;
  if (el) el.scrollTop = 0;
}

/*
 * Somewhere new starts at the top.
 *
 * Opening a tab is arriving somewhere, not staying where you were: a list
 * read halfway down and then a tab away used to hand you the next screen
 * already scrolled into its middle, past whatever it opens with. Keyed on
 * whatever identifies the place — a tab name, a space and tab together —
 * so it fires on arrival and not on every render.
 *
 * Not keyed on a screen opening or closing. A screen covers the page
 * rather than replacing it, so the page underneath does not move, and
 * closing one hands it back exactly as it was left — which is what going
 * back should do.
 *
 * That only holds for the page. In the teaching and admin spaces an open
 * screen returns early instead of rendering the frame, so the frame
 * unmounts and comes back new, and a list read halfway down is at the top
 * again on the way back. Untouched here: it is older than this and worth
 * fixing on its own terms, by keeping the frame mounted.
 */
export function useScrollTop(key: unknown) {
  useEffect(() => {
    scrollToTop();
  }, [key]);
}

/**
 * @param props  `rise` is for a screen opened to do one small thing and leave
 *   again — it comes up from the foot of the window rather than appearing,
 *   which says it is a step to the side of what is underneath rather than
 *   somewhere new.
 */
/**
 * The button floating in a screen's bottom right corner — Edit on a card
 * or deck being read, Save on one being written. Named while the screen
 * opens and while it is scrolled up; its icon alone while scrolled down,
 * out of the way of what is being read.
 *
 * `off` draws it grey and still takes the tap, so the screen can say why
 * nothing happened: a grey button that says nothing leaves a teacher
 * guessing.
 */
/* A floating button. Most screens have one; the card editor has two —
   Save as draft beside Save and publish (0.740) — and the first of a pair
   is the quieter (`second`), so the corner keeps the main button. `busyLabel` is
   what it reads while its own request is out. */
export type ScreenFab = { icon: string; label: string; onClick: () => void; off?: boolean; busy?: boolean; busyLabel?: string; second?: boolean };

export function Screen({ title, onBack, action, actionBelow, children, footer, backLabel = "Back", backIcon = "back", rise, className = "", fab, scrollKey }: {
  title?: Node;
  /** What, changing, means somewhere new and starts at the top. The title
      by default; a screen whose title changes as it goes from reading to
      editing and back passes something steadier, so Edit and Save leave
      you where you were. */
  scrollKey?: unknown;
  onBack?: () => void;
  action?: Node;
  /** Put the action on a line of its own under the title, where there is
      more than one button and a long title — a card's screen, whose title
      is the card's words. Beside the title, three buttons squeezed it to a
      word a line on a phone. */
  actionBelow?: boolean;
  children?: Node;
  footer?: Node;
  backLabel?: string;
  rise?: boolean;
  /** A name for what this screen is, where it lays its contents out its own
      way — `cardform` is the card editor, whose sections run the full width
      of the sheet. The stylesheet is where that layout lives; this is only
      how a screen says which one it is. */
  /** The way out's icon. A cross where leaving is cancelling — a deck
      being edited — rather than going back. */
  backIcon?: string;
  className?: string;
  fab?: ScreenFab | ScreenFab[] | null;
}) {
  /* The screen's own element, so the stack can be checked against the
     document rather than trusted. See reconcileScreens. */
  const elRef: React.MutableRefObject<HTMLDivElement | null> = useRef(null);
  const self: React.MutableRefObject<{ ref: React.MutableRefObject<HTMLDivElement | null> }> = useRef({ ref: elRef });
  const host = useAppHost();
  /* Each screen opened is a step a report can tell (0.838): its name only,
     and "a screen" where the title is the card's own words. */
  const stepName = typeof title === "string" ? title : "a screen";
  useEffect(() => {
    noteStep(stepName);
  }, [stepName]);
  /* What had the focus when the screen was asked for — the button that
     opened it, usually. Read while drawing, before anything inside the
     screen can take the focus, and given it back when the screen closes
     (0.763). */
  const opener: React.MutableRefObject<Element | null> = useRef(typeof document === "undefined" ? null : document.activeElement);
  /* It covers the page, so the page under it holds still. */
  usePageLock();

  /* A screen scrolls inside itself, so the page-level reset does not reach
     it — and one screen replacing another at the same place in the tree
     keeps the same DOM node, scroll position included. Opening a card from
     the bottom of a deck used to drop you into the middle of the card.
     Keyed on the title because that is what a screen has instead of an
     id; renaming the thing you are looking at scrolls you up, which is
     rare and cheap next to arriving halfway down every time. */
  const bodyRef: React.MutableRefObject<HTMLDivElement | null> = useRef(null);
  const placeKey = scrollKey === undefined ? title : scrollKey;
  useEffect(() => {
    if (bodyRef.current) bodyRef.current.scrollTop = 0;
  }, [placeKey]);
  /* Whether the floating button wears its name: yes at the top and while
     scrolling up, no while scrolling down. A few pixels either way are
     ignored, so a finger resting on the glass does not flicker it. */
  const [fabNamed, setFabNamed] = useState(true);
  const fabs = !fab ? [] : Array.isArray(fab) ? fab : [fab];
  const lastTop = useRef(0);
  const onBodyScroll = () => {
    const el = bodyRef.current;
    if (!el) return;
    const top = el.scrollTop;
    if (top <= 4) setFabNamed(true);
    else if (top > lastTop.current + 6) setFabNamed(false);
    else if (top < lastTop.current - 6) setFabNamed(true);
    if (Math.abs(top - lastTop.current) > 6 || top <= 4) lastTop.current = top;
  };

  useEffect(() => {
    const me = self.current;
    const from = opener.current;
    SCREEN_STACK.push(me);
    reconcileScreens();
    return () => {
      const i = SCREEN_STACK.indexOf(me);
      if (i >= 0) SCREEN_STACK.splice(i, 1);
      reconcileScreens();
      /* Back to what opened it, once the page is live again — unless the
         focus has already gone somewhere on purpose, or what opened it has
         gone too (a list's last item, decided). */
      const now = document.activeElement;
      if (from && from instanceof HTMLElement && from.isConnected && (!now || now === document.body)) from.focus();
    };
  }, []);

  /* Once it is in its place at the app's root: counted again, so the page
     under it is shut off from where it really is, and given the focus, so
     the keyboard and a screen reader start inside it rather than on the
     page behind (0.763). Not where something inside it has already taken
     the focus — a search box that opens ready to type in. */
  useEffect(() => {
    if (!host) return;
    reconcileScreens();
    const el = elRef.current;
    if (el && !el.contains(document.activeElement)) el.focus({ preventScroll: true });
  }, [host]);

  /* The handler reads the latest onBack through a ref, so it is registered
     once rather than on every render of the parent. */
  const onBackRef = useRef(onBack);
  onBackRef.current = onBack;
  /* The phone's back swipe does what Back does (0.766). */
  useBack(onBack);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (modalIsOpen()) return;
      /* Same reason as the class: a stale entry on top would otherwise
         swallow Escape for every screen underneath it. */
      reconcileScreens();
      if (SCREEN_STACK[SCREEN_STACK.length - 1] !== self.current) return;
      if (onBackRef.current) onBackRef.current();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  /* Rendered at the app root rather than where it was written.
     
     A space is a positioned, layered element, so a screen opened inside one
     was trapped in that layer and the corner menu floated over it however
     high its z-index went. Portalling escapes that.
     
     The root, not the body: every colour, font and size in the app is a CSS
     variable declared on .at, and those are inherited, not global. A screen
     mounted on the body sits outside that scope, so var(--bg) resolves to
     nothing and the page shows straight through it. .at declares no position
     and no z-index of its own, so it is not a stacking context — mounting
     inside it escapes the space's layer while staying in the theme. */
  const view = (
    <div className={`at-screen over${rise ? " rise" : ""}${fab ? " hasfab" : ""}${className ? " " + className : ""}`} ref={elRef} role="dialog" aria-modal="true" tabIndex={-1} aria-label={typeof title === "string" ? title : undefined}>
      <div className={`at-screenhead${actionBelow ? " below" : ""}`}>
        {onBack ? (
          <button className="at-back" onClick={onBack} aria-label={backLabel} title={backIcon === "back" ? undefined : backLabel}>
            <Icon name={backIcon} />
          </button>
        ) : (
          <span className="at-back" aria-hidden="true" style={{ visibility: "hidden" }} />
        )}
        <h2>{title}</h2>
        {/* The action sits hard right, away from the title, so back and save
            are at opposite ends and neither is hit by accident. */}
        <span className="at-screenaction">{action}</span>
      </div>
      <div className="at-screenbody" ref={bodyRef} onScroll={fab ? onBodyScroll : undefined}>
        <div className="at-screeninner">
          {children}
          {footer ? <div className="at-screenfoot">{footer}</div> : null}
        </div>
      </div>
      {fabs.length ? (
        <div className="at-fabrow">
          {fabs.map((one) => (
            <button
              key={one.label}
              type="button"
              className={`at-fab${fabNamed ? " named" : ""}${one.second ? " second" : ""}${one.off || one.busy ? " off" : ""}`}
              aria-label={one.busy ? one.busyLabel || "Saving…" : one.label}
              aria-disabled={one.off || one.busy ? "true" : undefined}
              onClick={() => { if (!one.busy) one.onClick(); }}
            >
              <Icon name={one.icon} />
              <span className="at-fablabel">{one.busy ? one.busyLabel || "Saving…" : one.label}</span>
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );

  if (typeof document === "undefined" || !host) return view;
  return createPortal(view, host);
}

/* Choosing one language: a radio list, one row per option, the same
   wherever a language is asked for. */
/*
 * One of a few, as a list of rows rather than a track of segments.
 *
 * Segmented is the right control while the options are short and of a
 * kind — two or three words that fit side by side. It is the wrong one the
 * moment an option needs a line explaining what it is, which is what a
 * choice between shapes of card needs: the label names it and the note
 * says what it gets you.
 *
 * Built from the tick rows the rest of the app uses, with `type="radio"`
 * doing the exclusivity, so a group of these reads as the same furniture
 * as a group of ticks and needs no styling of its own.
 */
export function RadioGroup<T extends string>({ options, value, onChange, label, name, quiet, lede }: {
  options: { value: T; label: Node; note?: Node }[];
  value?: T | null;
  onChange: (value: T) => void;
  label: string;
  /** What makes the group exclusive to the browser. Unique on the screen. */
  name: string;
  /**
   * Whether something on screen already names this group.
   *
   * The label is two things at once: the question above the rows, and what
   * a screen reader says before reading them. Inside a menu hung off a
   * button that is already labelled, the first is the question asked
   * twice; the second still has to be said. So `quiet` drops the visible
   * one and keeps the other.
   */
  quiet?: boolean;
  /** What the question means, between its name and the rows — the way
      Field's `lede` explains a box before it is answered. */
  lede?: Node;
}) {
  return (
    <div className="at-field" role="radiogroup" aria-label={label}>
      {!quiet && <label className="at-label">{label}</label>}
      {lede ? <p className="at-fieldlede">{lede}</p> : null}
      <div className="at-ticklist">
        {options.map((o) => (
          <label className="at-tickrow" key={String(o.value)}>
            <input
              type="radio"
              name={name}
              checked={value === o.value}
              onChange={() => onChange(o.value)}
            />
            <span className="at-tickbody">
              <b>{o.label}</b>
              {o.note ? <i>{o.note}</i> : null}
            </span>
          </label>
        ))}
      </div>
    </div>
  );
}

/**
 * On or off, as one sliding switch (0.735, the owner's 7a). It replaced an
 * OFF / ON pair on a course's Exercises tab, the only place that pair was
 * used: two words for one fact read as two things to choose between.
 */
export function Switch({ on, onChange, label, disabled }: {
  on: boolean;
  onChange: (on: boolean) => void;
  label: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      className={`at-switch${on ? " on" : ""}`}
      disabled={disabled}
      onClick={() => onChange(!on)}
    >
      <span />
    </button>
  );
}

/**
 * One of a few, as tiles with a picture (0.738, the owner's 2b): the New
 * module panel's look — a picture, a name, a line saying what it does —
 * with a tick on the chosen one. For a choice that changes something at
 * once, where each option is worth reading before it is tapped.
 */
export function TileChoice<T extends string>({ options, value, onChange, label, disabled }: {
  options: { value: T; label: Node; note?: Node; icon: string }[];
  value?: T | null;
  onChange: (value: T) => void;
  /** Said to a screen reader for the group. */
  label: string;
  disabled?: boolean;
}) {
  return (
    <div className="at-tilechoices" role="radiogroup" aria-label={label}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={on}
            className={`at-tilechoice${on ? " on" : ""}`}
            disabled={disabled}
            onClick={() => onChange(o.value)}
          >
            <span className="at-tilechoiceico" aria-hidden="true">
              <Icon name={o.icon} size={22} />
            </span>
            <span className="at-tilechoicetext">
              <b>{o.label}</b>
              {o.note ? <i>{o.note}</i> : null}
            </span>
            {on ? (
              <span className="at-tilechoicetick" aria-hidden="true">
                <Icon name="check" size={22} />
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}

/* The languages, through the one above. Two radio groups written out side
   by side is how they came to disagree about their own markup. */
export function LanguageRadio({ languages, value, onChange, label = "Language", name = "lang", lede }: {
  languages: Record<string, { id: LangId, name: string, basicOnly?: boolean }>;
  value?: LangId;
  onChange: (id: LangId) => void;
  label?: string;
  name?: string;
  /** What the choice is for, under its name — see RadioGroup. */
  lede?: Node;
}) {
  return (
    <RadioGroup
      label={label}
      lede={lede}
      name={name}
      value={value}
      onChange={onChange}
      options={Object.values(languages).map((L) => ({ value: L.id, label: L.name, ...(L.basicOnly ? { note: "Words, phrases and plain sentences, for now." } : null) }))}
    />
  );
}

/* One shape for asking "are you sure".
 *
 * Callers describe the consequence; this decides how hard to ask, using the
 * rule in confirmStrength. Fifteen call sites used to pass six different
 * shapes and each host had to know them all.
 */
/* What askConfirm() came to: a ConfirmModal's props, plus what to do when
   it is confirmed. Named because the screens hold one in state. */
export type Confirmation = ReturnType<typeof askConfirm>;

export function askConfirm({
  title,
  body,
  verb,
  name,
  permanent,
  affectsOthers,
  action,
  then,
}: {
  title?: Node;
  body?: Node;
  verb?: string;
  name?: string;
  permanent?: boolean;
  affectsOthers?: boolean;
  action: () => any;
  then?: (result: any) => void;
}) {
  return {
    title,
    body,
    confirmLabel: verb || "Yes, do it",
    ...confirmStrength({ permanent, affectsOthers, name }),
    action,
    then,
  };
}

export function ConfirmModal({
  title,
  body,
  confirmLabel,
  confirmWord,
  altLabel,
  onAlt,
  busy,
  danger = true,
  onCancel,
  onConfirm,
}: {
  title?: Node;
  body?: Node;
  confirmLabel?: string;
  /** Makes the person type a word before the button enables — for the things that cannot be undone. */ confirmWord?: string;
  /**
   * A second answer, beside the first.
   *
   * Most questions here have one — do it, or don't — and a second button
   * would be a third thing to read. A few have two real answers, though,
   * and a rename is the one this was added for: change the name
   * everywhere it is written, or change it only here. Neither of those is
   * cancelling and neither is the safe default, so both are said in words
   * and the way out is still Cancel.
   */
  altLabel?: string;
  onAlt?: () => void;
  busy?: boolean;
  danger?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const [typed, setTyped] = useState("");
  const host = useAppHost();
  /* Case and stray spaces aren't the point — the point is that you had to
     type the name rather than tap through. */
  const ready =
    !confirmWord || typed.trim().toLowerCase() === String(confirmWord).trim().toLowerCase();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onCancel();
    window.addEventListener("keydown", onKey);
    MODALS_OPEN++;
    return () => {
      window.removeEventListener("keydown", onKey);
      MODALS_OPEN = Math.max(0, MODALS_OPEN - 1);
    };
  }, [onCancel]);
  /* A back swipe is Cancel, as Escape is (0.766). */
  useBack(onCancel);
  usePageLock();

  /* Rendered at the app root, for the same reason a Screen is.

     A confirmation is the most important thing on the page when it is up:
     nothing else may be tapped until it is answered. `--z-modal` says so,
     but a z-index is only compared against siblings. A question asked from
     inside a space frame — "restore this backup?" — was competing from
     inside that frame's layer, and a screen opened over the frame (a
     portalled sibling, higher) covered it completely: the modal only
     appeared once the screen above it was closed, by which point the
     question had lost its subject.

     Portalling puts the modal in the same context as those screens, where
     400 beats 300 and the top layer is the one that asked. */
  const view = (
    <div className="at-modalback" onClick={onCancel}>
      <div
        className={`at-modal${danger ? " danger" : ""}`}
        role="dialog"
        aria-modal="true"
        aria-label={typeof title === "string" ? title : undefined}
        onClick={(e) => e.stopPropagation()}
      >
        <h3 className="at-modaltitle">{title}</h3>
        <div className="at-modalbody">{body}</div>

        {confirmWord && (
          <div className="at-field" style={{ marginTop: 14, marginBottom: 0 }}>
            <label className="at-label">
              Type <strong>{confirmWord}</strong> to confirm
            </label>
            <input
              className="at-input"
              value={typed}
              autoFocus
              placeholder={confirmWord}
              onChange={(e) => setTyped(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); if (ready && !busy) onConfirm(); } }}
            />
          </div>
        )}

        <div className="at-row at-mt5">
          <button className="at-btn ghost" onClick={onCancel} disabled={busy}>
            Cancel
          </button>
          {altLabel && onAlt && (
            <button className="at-btn" disabled={!ready || busy} onClick={onAlt}>
              {altLabel}
            </button>
          )}
          <button
            className={`at-btn ${danger ? "danger" : "primary"}`}
            disabled={!ready || busy}
            onClick={onConfirm}
          >
            {busy ? "Working…" : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );

  if (typeof document === "undefined" || !host) return view;
  return createPortal(view, host);
}

/* A wait worth mentioning.

   Most waits are not. Switching space, opening a tab, saving a card: on a
   working connection these come back inside a couple of hundred
   milliseconds, and a "Working…" that appears and vanishes inside that is
   read as a flicker, not as an answer — the eye catches the movement and
   nothing else. So a wait says nothing until it has lasted long enough to
   be a wait, and the quick ones pass in silence.

   Half a second is the usual figure for this and it holds here: long
   enough that a healthy round trip never reaches it, short enough that
   somebody who has started to wonder is told before they wonder twice. */
/*
 * "Working…", said once for the whole app.
 *
 * It was said by a space's frame alone, so a screen opened from a space —
 * a course, a deck, Manage cards — showed nothing at all while a save it
 * had started was in flight: the frame that would have said so was not on
 * screen. Now whatever is busy says so here (useWorking), and the one
 * WorkingNote at the foot of the app speaks for all of them, wherever the
 * person happens to be.
 */
const workingNow = new Set<object>();
const workingWatchers = new Set<() => void>();
function workingChanged() {
  for (const w of [...workingWatchers]) w();
}

/** Counts this component as working while `busy` holds. */
export function useWorking(busy: boolean | undefined) {
  const me = useRef({});
  useEffect(() => {
    if (!busy) return undefined;
    const token = me.current;
    workingNow.add(token);
    workingChanged();
    return () => {
      workingNow.delete(token);
      workingChanged();
    };
  }, [busy]);
}

/* The note itself, rendered once, near the end of the app's tree. Only
   after half a second, as before, so a quick save doesn't flash it. */
export function WorkingNote() {
  const [busy, setBusy] = useState(workingNow.size > 0);
  useEffect(() => {
    const watch = () => setBusy(workingNow.size > 0);
    workingWatchers.add(watch);
    watch();
    return () => {
      workingWatchers.delete(watch);
    };
  }, []);
  const slow = useSlowWait(busy);
  if (!slow) return null;
  return (
    <p className="at-working" role="status">
      Working…
    </p>
  );
}

export function useSlowWait(waiting: boolean | undefined, ms: number = 500) {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    if (!waiting) {
      setSlow(false);
      return undefined;
    }
    const timer = setTimeout(() => setSlow(true), ms);
    return () => clearTimeout(timer);
  }, [waiting, ms]);
  return slow;
}

/* --- what each space holds, and who fetches it ---------------------

   Teaching and Admin are unmounted the moment you leave them, so what they
   were showing is kept here rather than in the components: coming back puts
   the screen up at once and the check for what has changed runs behind it.

   It is also where "Sync now" leaves what it fetches. Pressing sync means
   "bring what I have up to date", and that has to include the spaces the
   person is not looking at — which have no component to ask. So the fetching
   lives here, in one function per space, used both by the space itself and by
   sync; a space that is on screen is handed the result and takes it.

   Held against the handle it was fetched for, so the next person to sign in on
   this device is shown nothing of the last one's, and what was kept for them
   is dropped the moment a different handle asks. */
/* The two spaces that are fetched on somebody's behalf and kept. */
type SpaceName = "admin" | "teach";

/*
 * What each space last had on screen.
 *
 * Held in memory *and* on the device. In memory alone it was emptied by
 * every reload, so a teacher who opened the app without a connection —
 * and teaching is the space a teacher opens into — was shown an empty
 * screen and an error, with no sign that the app knew perfectly well what
 * their courses were an hour ago.
 *
 * Keyed by handle on the way in and out, so signing in as somebody else
 * never shows them the last person's material; and by the space acted in
 * (0.582), so one space's Admin or Teaching never stands in for another's.
 * A space not yet known is shown nothing rather than the wrong one.
 */
type SpaceCopy = { handle: string; org: string; shown: any };
const spaceHeld: Record<string, SpaceCopy | null> = { admin: null, teach: null };

/* Trying a space (0.574) keeps its Teaching and Admin apart, and drops
   them on leaving. */
const SPACE_TRIAL = API.trialSuffix(API.tryingSpace());
const SPACE_KEY = (space: SpaceName) => `arabic-trainer:space:${space}${SPACE_TRIAL}`;

/* What was last written for each space and person, so an identical
   delivery is not serialised into storage again (0.580, audit finding 17). */
const lastKept = new Map<string, string>();
/** For tests: forget what was last written. */
export const forgetKeptSpaces = () => lastKept.clear();
function rememberOnDevice(space: SpaceName, handle: string, shown: any) {
  try {
    /* One slot per space, so the person and the space acted in are part
       of what is compared. */
    const org = API.currentOrg();
    const text = JSON.stringify([handle, org, shown]);
    /* And only while the slot is still there: leaving a trial clears it. */
    if (lastKept.get(space) === text && localStorage.getItem(SPACE_KEY(space)) !== null) return;
    lastKept.delete(space);
    localStorage.setItem(SPACE_KEY(space), JSON.stringify({ handle, org, shown, at: Date.now() }));
    lastKept.set(space, text);
  } catch (e) {
    /* Storage full, blocked, or the space is simply too big to keep. The
       app works exactly as it did before this existed. */
  }
}

function recallFromDevice(space: SpaceName, handle: string) {
  try {
    const raw = localStorage.getItem(SPACE_KEY(space));
    const held = raw ? JSON.parse(raw) : null;
    if (held && held.handle === handle && (held.org || "") === API.currentOrg() && held.shown) return held.shown;
  } catch (e) {
    /* Nothing readable. */
  }
  return null;
}
type SpaceWatcher = (space: SpaceName, handle: string, org: string, shown: any) => void;
const spaceWatchers = new Set<SpaceWatcher>();

/* Quietly: the space itself, keeping the slot level with what it is
   showing. Nothing to tell anyone, since the teller is the only one
   showing it. */
export function rememberSpace(space: SpaceName, handle: string, shown: any) {
  const org = API.currentOrg();
  /* Still waiting to learn the space: nothing fetched can arrive here
     then, so this is only a guard. */
  if (org === "" && API.actingSpace() === null) return;
  spaceHeld[space] = { handle, org, shown };
  rememberOnDevice(space, handle, shown);
}

/* Out loud: a fetch made on somebody else's behalf, which whoever is on
   screen should take. */
function deliverSpace(space: SpaceName, handle: string, shown: any) {
  rememberSpace(space, handle, shown);
  const org = API.currentOrg();
  for (const watcher of [...spaceWatchers]) watcher(space, handle, org, shown);
}

export function recallSpace(space: SpaceName, handle: string) {
  const held = spaceHeld[space];
  if (held && held.handle === handle && held.org === API.currentOrg()) return held.shown;
  if (held) spaceHeld[space] = null;
  /* Nothing in memory: this is a fresh launch, which is exactly when the
     copy on the device is worth having. Taken into memory as well, so the
     rest of the session reads it without going back to storage. */
  const stored = recallFromDevice(space, handle);
  if (stored) spaceHeld[space] = { handle, org: API.currentOrg(), shown: stored };
  return stored;
}

/* A space on screen taking contents fetched for it elsewhere. The callback
   is held in a ref so that a space does not have to memoise it to avoid
   resubscribing on every render. */
export function useFreshSpace(space: SpaceName, handle: string, adopt: (shown: any) => void) {
  const latest = useRef(adopt);
  latest.current = adopt;
  useEffect(() => {
    const watcher: SpaceWatcher = (which, whose, org, shown) => {
      if (which === space && whose === handle && org === API.currentOrg()) latest.current(shown);
    };
    spaceWatchers.add(watcher);
    return () => {
      spaceWatchers.delete(watcher);
    };
  }, [space, handle]);
}

/* The administrator's whole view of the site, in one request. */
/*
 * An answer for a space other than the one acting now is dropped (0.582,
 * 3a). The space acted in is fixed for the life of the page once known, and
 * a request waits until it is, so this cannot happen; it is the guard that
 * keeps it from mattering if it ever does. A space unknown when the
 * request left is no mismatch: the request waited for it.
 */
const movedSince = (at: string | null) => at !== null && at !== API.currentOrg();

export async function pullAdmin(handle: string): Promise<import("./types.ts").AdminOverview> {
  const at = API.actingSpace();
  let data = await API.adminOverview();
  if (movedSince(at)) {
    return recallSpace("admin", handle) || { users: [], courses: [], decks: [], flags: [] };
  }
  /* Nothing moved since the last ask (0.580): what is held stands. If
     nothing is held after all, ask again for the whole of it. */
  if (data && data.unchanged) {
    const held = recallSpace("admin", handle);
    if (held) return held;
    API.forgetEtags();
    data = await API.adminOverview();
  }
  deliverSpace("admin", handle, data);
  return data;
}

/*
 * Recordings a card names that the server does not hold.
 *
 * Told by the server with the teacher's cards (see clipsMissing there) and
 * kept here for the screens that show it — the card list's pill and
 * filter, the deck list's count, the editor beside the recording itself —
 * which are scattered across two files and are not all handed the
 * teaching space's state. TeachSpace sets it as it renders.
 */
let LOST_RECORDINGS: Set<string> = new Set();
export function setLostRecordings(ids: Iterable<string>) {
  LOST_RECORDINGS = new Set(ids);
  /* And into the one list of what the server lacks, so trying a card here
     does not ask for a recording the server has just said it lacks
     (0.580) — see pictures.ts. */
  const at = Date.now();
  for (const id of LOST_RECORDINGS) MISSING_CLIPS.set(id, at);
}
export const isLostRecording = (hash: string) => LOST_RECORDINGS.has(hash);
/** Every recording a card names: its forms', their answers', its lines'. */
export function recordingsOfCard(card: any): string[] {
  const of = (x: any) => [...((x && x.clips) || []), ...((x && x.slowClips) || [])];
  return [
    ...formsOf(card).flatMap((f: any) => [...of(f), ...wordClipsIn(f), ...(Array.isArray(f.answers) ? f.answers.flatMap(of) : [])]),
    ...((card && card.lines) || []).flatMap(of),
  ].filter((h) => typeof h === "string");
}
/** Whether any of them is missing from the server. */
export const cardLostRecordings = (card: any): number =>
  LOST_RECORDINGS.size ? new Set(recordingsOfCard(card).filter(isLostRecording)).size : 0;

/* What a teacher has: the courses they teach, their decks, their cards.
   One failing call shouldn't blank the screen, so what arrives is taken
   and what didn't is reported — and what was already held stands in for
   the part that failed. */
export async function pullTeaching(handle: string) {
  const at = API.actingSpace();
  let [c, d, k] = await Promise.allSettled([API.myCourses(), API.myModules(), API.myCards()]);
  if (movedSince(at)) {
    const kept = recallSpace("teach", handle);
    return kept
      ? { ...kept, failed: null }
      : { courses: [], decks: [], cards: [], missingClips: [], failed: null };
  }
  const same = (r: PromiseSettledResult<any>) => r.status === "fulfilled" && !!(r.value && r.value.unchanged);
  const held = recallSpace("teach", handle);
  /* An "unchanged" answer is only as good as what is held (0.580). With
     nothing held, ask again for the whole of it. */
  if (!held && [c, d, k].some(same)) {
    API.forgetEtags();
    [c, d, k] = await Promise.allSettled([API.myCourses(), API.myModules(), API.myCards()]);
  }
  /* Nothing moved: the space stands as it is, and nobody is told. */
  if (held && same(c) && same(d) && same(k)) return { ...held, failed: null };
  const before = held || { courses: [], decks: [], cards: [] };
  const fresh = (r: PromiseSettledResult<any>) => r.status === "fulfilled" && !same(r);
  const value = (r: PromiseSettledResult<any>) => (r as PromiseFulfilledResult<any>).value;
  const shown = {
    courses: fresh(c)
      ? (value(c).courses || []).filter((x: { role: string }) => x.role === "teacher")
      : before.courses,
    decks: fresh(d) ? value(d).decks || [] : before.decks,
    cards: fresh(k) ? value(k).cards || [] : before.cards,
    /* Which of those cards' recordings the server does not hold. */
    missingClips: fresh(k) ? value(k).missingClips || [] : before.missingClips || [],
    /* And who speaks here, with which accent (0.912). */
    voices: readVoices(fresh(k) ? value(k).voices : before.voices),
  };
  setVoicesHere(shown.voices);
  deliverSpace("teach", handle, shown);
  const failed = [c, d, k].find((r) => r.status === "rejected");
  return { ...shown, failed: failed ? failed.reason : null };
}

/* Course membership is changed by other people on other devices, so a screen
   that fetched once at mount goes quietly stale — a deleted course sits there
   until the app is reloaded. Re-fetch whenever this window comes back to the
   foreground, and occasionally while it stays there.

   Three things it does not do, each of which it used to.

   It does not ask while there is no connection. Offline, every one of
   these was a request that could only fail, forty-five seconds apart, for
   as long as the app was open — and the connection coming back is an
   event, so there is no need to poll for it.

   It does not keep asking at the same rate when the answers keep failing.
   A server that is down stays down for longer than forty-five seconds, and
   the wait doubles up to a ceiling until one succeeds. A refresh says it
   failed by answering false or by throwing; anything else counts as having
   worked, so a caller that reports nothing is treated as it always was.

   And it asks straight away when the connection returns, which is the
   moment its answer is most likely to have changed. */
const REFRESH_CEILING_MS = 10 * 60 * 1000;

export function useLiveRefresh(
  refresh: () => void | boolean | Promise<void | boolean>,
  everyMs: number = 45000,
) {
  /* Held in a ref so that a caller which rebuilds its callback every
     render does not restart the backoff along with it. */
  const latest = useRef(refresh);
  latest.current = refresh;

  useEffect(() => {
    if (!refresh) return undefined;
    let alive = true;
    let missed = 0;
    let timer: ReturnType<typeof setTimeout> | null = null;

    const soon = () => {
      if (timer) clearTimeout(timer);
      if (!alive) return;
      const wait = Math.min(everyMs * Math.pow(2, missed), REFRESH_CEILING_MS);
      timer = setTimeout(() => void again(), wait);
    };

    const again = async () => {
      if (!alive) return;
      /* Nobody is looking, or there is nothing to ask. Either way the next
         focus or the connection returning will bring us straight back. */
      if (document.hidden || isOffline()) return soon();
      let ok = true;
      try {
        ok = (await latest.current()) !== false;
      } catch (e) {
        ok = false;
      }
      if (!alive) return;
      missed = ok ? 0 : missed + 1;
      soon();
    };

    const onWake = () => void again();
    window.addEventListener("focus", onWake);
    document.addEventListener("visibilitychange", onWake);
    /* Back online: ask now, and from a clean slate — whatever was failing
       a moment ago was most likely the connection that has just returned. */
    const unwatch = watchNet((off) => {
      if (off) return;
      missed = 0;
      void again();
    });
    soon();

    return () => {
      alive = false;
      if (timer) clearTimeout(timer);
      window.removeEventListener("focus", onWake);
      document.removeEventListener("visibilitychange", onWake);
      unwatch();
    };
  }, [refresh, everyMs]);
}

/*
 * Whether the app is offline, for a component that shows it.
 *
 * The plain function in net.ts is what the module-level helpers read; this
 * is the same fact as state, so a screen re-renders when it changes.
 */
export function useOffline(): boolean {
  const [off, setOff] = useState(isOffline);
  useEffect(() => watchNet(setOff), []);
  return off;
}

const MODE_LABEL: Record<string, string> = { learn: "Learning", teach: "Teaching", admin: "Admin" };

export function ModeSelector({ mode, modes, onChange }: {
  mode: string;
  modes: string[];
  onChange: (mode: string) => void;
}) {
  const [open, setOpen] = useState(false);


  if (modes.length < 2) return null;

  return (
    <div className="at-mode" onClick={(e) => e.stopPropagation()}>
      <button className="at-modebtn" onClick={() => setOpen((v) => !v)}>
        {MODE_LABEL[mode]}
        <span className={`at-modecaret${open ? " up" : ""}`}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
            <path d="M6 9.5l6 6 6-6" />
          </svg>
        </span>
      </button>
      {open && (
        <Popover className="at-modemenu" onClose={() => setOpen(false)}>
          {modes.map((m) => (
            <button
              key={m}
              className={`at-modeitem${m === mode ? " on" : ""}`}
              onClick={() => {
                onChange(m);
                setOpen(false);
              }}
            >
              {MODE_LABEL[m]}
              {m === mode && <span>✓</span>}
            </button>
          ))}
        </Popover>
      )}
    </div>
  );
}

/* A local id derived from the server's, so progress survives a refresh. */
export const localIdFor: (cardId: string) => string = (cardId) => `srv${cardId}`;

/* The recordings on one form, as the trainer holds them: the ordinary ones
   first and unnamed, the slow ones after and named, so a card that has both
   plays the real one by default and offers the slow one beside it. */
function recsOf(form: { clips?: string[]; slowClips?: string[] }) {
  return clipsOf(form).map((c) => ({
    id: c.id,
    label: c.speed === "slow" ? c.label : "",
    /* What the player sorts on. A recording the learner made themselves
       carries no speed, which reads as the ordinary one — which is what it
       is. */
    speed: c.speed,
    mime: "",
    size: 0,
    dur: 0,
  }));
}

/* Turn what the server holds into what the trainer expects. */
/* One card's accepted answers, in the shape a card stores them: no index,
   because an index is a fact about a list rather than about an answer. */
const keptAnswers = (form: Record<string, any>) =>
  answersOf(form, answerFields()).map(({ at: _at, ...answer }) => storedAnswer(answer));

export function cardToItem(card: Card, moduleTitle: string, courseId: string, moduleId: string, freshStates: () => Record<string, ExerciseState>): Item {
  /*
   * What a sub-form is called on this device.
   *
   * Off the name the teacher's card carries, where it has one, and off its
   * place in the list where it does not — which is every form written
   * before sub-forms had names, and is why the tilde is there: `-f~a3k9`
   * can never collide with `-f2`, so a card's forms keep the ids they had
   * until the teacher next saves it.
   */
  const formId = (name: string, i: number) => {
    /* The word another one took the front from keeps the card's own id —
       see progressName. */
    const kept = progressName(name, false);
    return name && !kept ? localIdFor(card.id) : `${localIdFor(card.id)}-f${kept ? `~${kept}` : i}`;
  };
  const frontId = (name: string) => {
    const own = progressName(name, true);
    return own ? formId(own, -1) : localIdFor(card.id);
  };
  /*
   * One form, whichever of them it is.
   *
   * Written once and used for the card's own word as well as for its
   * alternates, which is the whole of what the one list bought: a field
   * that belongs to a form — where it sits in a table, whether it is asked
   * about, what its answers are grammatically — is carried here, once,
   * rather than here and again on the card.
   */
  const formOf = (f: Record<string, any>, id: string) => ({
    id,
    ar: f.ar || "",
    lat: f.lat || "",
    en: f.en || "",
    ...(f.enMany ? { enMany: String(f.enMany) } : null),
    ...dimValues(f),
    /*
     * Where it sits, if it sits in a table.
     *
     * These did not come across at all until 0.131, which meant a verb's
     * table reached a student as a heap of alternate forms: no row opened
     * before another, the word a dictionary lists was drilled twice over,
     * and no sentence ever agreed with what filled it. Everything that
     * reads a table reads these three fields — see src/verbs.ts — so
     * everything that reads a table read nothing.
     *
     * `of` is a form's name on the teacher's card and is translated into
     * this device's, so a cell points at the form beside it rather than at
     * a name from another machine.
     */
    ...(f.row ? { row: String(f.row) } : null),
    ...(f.col ? { col: String(f.col) } : null),
    ...(f.of ? { of: formId(String(f.of), -1) } : null),
    /* And whether the teacher asks about it at all — a table written out
       for a student to read rather than to be drilled on. Carried only
       where it is off, so an ordinary form gains nothing; absent means
       asked, here as everywhere. */
    ...(f.ask === false ? { ask: false } : null),
    /* And whether it may be lent to a card with a blank in it. Carried
       only where the teacher has answered it, because absent means
       whatever `ask` says — see isLent in variables.ts. */
    ...(typeof f.lend === "boolean" ? { lend: f.lend } : null),
    /* Which tenses a sentence's blanks ask their verbs in, where the
       teacher narrowed any. Never carried until 0.246, so a student's
       device filled "Yesterday {{name}} {{verb}}" with every tense the
       teacher had unticked. The teacher's review list is built from what
       the teacher narrowed, so the two have to agree. */
    ...(f.tenses && typeof f.tenses === "object" ? { tenses: f.tenses } : null),
    /* And which blank each of its blanks agrees with, where the teacher
       linked any — see slotLinks. The review list reads it, so the device
       has to as well. */
    ...(f.agrees && typeof f.agrees === "object" ? { agrees: f.agrees } : null),
    /* What each accepted answer is, grammatically. Read rather than copied,
       so a card the server has not been asked to save since the change —
       one set of values flat on the form — arrives with each of its answers
       carrying them, which is what they meant when there was one set. */
    answers: keptAnswers(f),
    note: "",
    /* Which language this is in, carried onto every form rather than onto
       the card alone: a form is what an exercise is about, and what marks
       an answer has to be the language the words are in — not whichever
       language the app happens to be set to, which for somebody studying
       two is right half the time. */
    lang: card.lang,
    /* A pair of people says its two words one after the other, once both
       are recorded (0.964): `recSeq` is the order, and the takes are all
       named in `recs`, which is what a device fetches and keeps. */
    ...(() => {
      const seq = pairSeq(f);
      return seq ? { recs: recsOf({ clips: [...new Set(seq.flat())] }), recSeq: seq } : { recs: recsOf(f) };
    })(),
    /* Who is speaking on each recording, where the teacher said (0.629). */
    ...(f.voices && typeof f.voices === "object" ? { voices: { ...f.voices } } : null),
    /* Its pictures, by hash — carried so that an exercise can show them.
       Absent on a form with none. */
    ...(Array.isArray(f.images) && f.images.length ? { images: f.images.slice() } : null),
    created: Date.now(),
    updated: Date.now(),
    s: freshStates(),
  });

  /* The card's own word first, then its alternates — one list, and the
     card's own word answers to the card's own id, which is what every
     question about it has always carried. Except where it took the front
     from a word learners already had: see progressName. */
  const named = formsOf(card).map((f, i) => ({
    f,
    id: i === 0 ? frontId(String(f.id || "")) : formId(String(f.id || ""), i - 1),
  }));
  /* And a verb's *I* typed twice, as the one *I* it is — see foldJoined.
     Named before the copy goes, so a form after it keeps the name it had;
     and each cell that stays says which copy it stands for, so the fold
     can keep whichever of the two the learner had got further with. */
  const verb = verbOf(LANGUAGES[card.lang]);
  const lead = named[0];
  const joined = foldJoined(named.slice(1).map(({ f, id }) => ({ ...f, at: id })), verb);
  const localOf = (name: string) => (joined.forms.find((c) => String(c.id || "") === name) || {}).at || "";
  const copies: Record<string, string[]> = {};
  for (const [copy, kept] of Object.entries(joined.into)) {
    const was = named.slice(1).find(({ f }) => String(f.id || "") === copy);
    const to = localOf(kept);
    if (was && to) (copies[to] = copies[to] || []).push(was.id);
  }
  const forms = (lead ? [lead] : [])
    .concat(joined.forms.map(({ at, ...f }) => ({ f, id: String(at) })))
    .map(({ f, id }) => ({
      ...formOf(f, id),
      ...(copies[id] ? { joinedFrom: copies[id] } : null),
      /* The card's description and its English, on its own word, where it
         is asked: a word or phrase with one form (0.697). Kept off a card
         with more, which the editor says is not asked. */
      ...(id === localIdFor(card.id) && descriptionAsked(card as any) ? storedDescription(f) : null),
    }));

  /* A conversation's turns, which are forms with a speaker on them. Named
     the way the other forms are, so a line keeps its progress across a
     refresh; the words a line uses are card ids on the server and item
     ids here, the same translation the card's own `uses` gets. */
  const lines = (card.lines || []).map((ln, i) => ({
    /* Named the way a form is: off the name the teacher's turn carries
       where it has one, and off its place where it does not — which is
       every turn written before they had names. */
    id: `${localIdFor(card.id)}-l${ln.id ? `~${ln.id}` : i}`,
    who: Number(ln.who) || 0,
    ar: ln.ar || "",
    lat: ln.lat || "",
    en: ln.en || "",
    uses: (ln.uses || []).map(localIdFor),
    /* Which member of the scene's cast each blank plays, and which forms
       each blank takes: both read when the scene is filled whole — see
       cast.ts. Absent on a turn that says nothing, which is most. */
    ...(ln.roles ? { roles: ln.roles } : null),
    ...(ln.tenses ? { tenses: ln.tenses } : null),
    /* And whose name a name in it is (0.965). */
    ...(ln.agrees ? { agrees: ln.agrees } : null),
    /* And, on a turn picked from a sentence card, which one and the review
       that sentence carries — the review this turn answers to, handed
       over by the server because the sentence need not be on the device. */
    ...(ln.from ? { from: ln.from } : null),
    ...(ln.from && ln.review ? { review: ln.review } : null),
    /* The words a text's teacher chose to hide in the whole text with
       holes (0.841) — see holesOf. */
    ...(Array.isArray(ln.holes) && ln.holes.length ? { holes: ln.holes.slice() } : null),
    /* When it is sung, on a text with a song (0.844) — see song.ts. */
    ...(card.sceneKind === "text" && songOf(card) && cleanMarks(ln.at).length ? { at: cleanMarks(ln.at) } : null),
    lang: card.lang,
    recs: recsOf(ln),
    /* And who is speaking on each, as on a form (0.887). */
    ...(ln.voices && typeof ln.voices === "object" ? { voices: { ...ln.voices } } : null),
    created: Date.now(),
    updated: Date.now(),
    s: freshStates(),
  }));

  return {
    id: localIdFor(card.id),
    /* Every course card used to arrive labelled a word, whatever it held.
       That made the practice filter useless on course material, told the
       session builder that any two cards were more alike than they are, and
       set full sentences in the single-word type size — and it is why the
       app cannot yet see that one of these phrases contains one of these
       words. Asked of the language, which owns the rule. */
    /* A card with turns on it is a conversation, whatever its own fields
       would otherwise have been guessed as: the kind follows what the card
       holds. Asked through kindOf, which is the one answer to "what is
       this card" that every screen reads. */
    kind: kindOf({ ...card, lines }, LANGUAGES[card.lang]),
    forms,
    ...(lines.length
      ? {
          lines,
          speakers: (card.speakers || []).filter(Boolean),
          /* A text or a conversation — see sceneKindOf. */
          ...(card.sceneKind === "text" ? { sceneKind: "text" as const } : null),
          /* A text's song (0.843), as the card stores it. */
          ...(card.sceneKind === "text" && songOf(card) ? { song: songStored(songOf(card)) } : null),
          /* Which part the student takes, or null where the teacher left it
             open — in which case the question picks one, and picks the
             other next time. */
          you: namedPart(card),
        }
      : null),
    /* See the forms above: the card says what language it is in, and the
       device keeps it. */
    lang: card.lang,
    /* The word cards this one teaches by containing them, as the teacher
       confirmed them. Server card ids; the index that turns them into
       questions maps them to local ids. */
    uses: (card.uses || []).map(localIdFor),
    note: card.note || "",
    /* A value card and an ordinary one differ in exactly these two fields:
       which variable it stands in for, and whether it is practised in its
       own right. Carried rather than derived, because both are the
       teacher's decision and neither can be read off the words. */
    ...(fillNames(card).length ? { fills: fillNames(card) } : null),
    /* And the ID the teacher gave it, which is the other name a blank can
       ask for: a sentence writing {{colour-red}} wants this card and no
       other, so a device that dropped it would meet that sentence with a
       hole nothing fills. Left off where the card has none, like the two
       above. */
    ...(cardRef(card) ? { ref: cardRef(card) } : null),
    /* And whether it is a sentence, which decides whether it may be
       dropped into somebody else's hole. Carried because a sentence with
       no blank in it yet cannot be told from a phrase by looking at it,
       and a device that had to guess would lend it out — see isSentence,
       and fillsOf, which is where the guess used to be made. Left off
       where the teacher has not said, which reads as it always did. */
    ...(typeof card.sentence === "boolean" ? { sentence: card.sentence } : null),
    ...(card.drill === false ? { drill: false } : null),
    /* And which of the sentences it makes a teacher has read and approved,
       where it has been reviewed: a card that carries this is asked only
       in those — see review.ts. The fingerprints, and nothing about who or
       when, which is the teacher's business. Left off a card never
       reviewed, which is asked as it always was. */
    ...(reviewOf(card)
      ? {
          review: {
            ok: (reviewOf(card)!.ok || []).slice(),
            ...(reviewOf(card)!.no && reviewOf(card)!.no!.length ? { no: reviewOf(card)!.no!.slice() } : null),
          },
        }
      : null),
    /* And what the teacher calls it, where its own words do not name it —
       a verb saved as the form a dictionary lists. Carried for the same
       reason those two are: it is the teacher's words and nothing here
       could work it out. Left off where there is none, so an ordinary card
       does not start carrying an empty one. */
    ...(card.name ? { name: String(card.name) } : null),
    /* And what the teacher says it is — a noun, a verb, a name. Carried
       for the same reason the name is: it is the teacher's answer and
       nothing here could work it out. Left off where nobody has said. */
    ...(card.category ? { category: String(card.category) } : null),
    /* And which verb column it is, where it is a pronoun: what a sentence's
       verb reads to take that column. */
    ...(card.person ? { person: String(card.person) } : null),
    /* One of the words the endings are practised on (0.851). */
    ...(card.withEndings === true ? { withEndings: true } : null),
    /* And what it reads as with *to be*, where the teacher wrote it: what
       the `{{pronoun-is}}` and `{{is-pronoun}}` blanks put in the English. */
    ...(card.enIs ? { enIs: String(card.enIs) } : null),
    ...(card.enAsk ? { enAsk: String(card.enAsk) } : null),
    /* And which meaning it is, where the teacher wrote a clue: what a
       question puts under a prompt another card shares — see clueFor. */
    ...(card.clue ? { clue: String(card.clue) } : null),
    /* And who a sentence is said to, where the teacher said. */
    ...(card.saidTo ? { saidTo: String(card.saidTo) } : null),
    /* And whether its English keeps the capitals it was typed with: what
       a sentence leaves alone when the card stands in it — see keepsCase.
       No as well as yes, so the one-time tick here does not undo it. */
    ...(typeof card.capitals === "boolean" ? { capitals: card.capitals } : null),
    /* And the card it was split out of, as this device names cards: what
       starts it where the original stood — see foldCourses. */
    ...(card.splitFrom ? { splitFrom: localIdFor(String(card.splitFrom)) } : null),
    /* And what number it is worth, where it is a number. Carried for the
       same reason the three above are — it is the teacher's answer and
       nothing here could read it off the word — and it is what everything
       that builds forty-seven out of forty and seven finds its parts by.
       Left off where there is none, which is every card that is not a
       number and every number card written before they were built. */
    ...(typeof card.value === "number" && Number.isFinite(card.value)
      ? { value: card.value }
      : null),
    tags: [moduleTitle],
    locked: true,
    flags: [],
    source: { courseId, deckId: moduleId, cardId: card.id, rev: card.rev || 1 },
    /* When the card was made, not when it reached this device — so "added"
       means the same thing to the student as it does to the teacher who
       added it. Falls back for a card made before the server kept the
       date. */
    created: card.created || Date.now(),
    updated: Date.now(),
  };
}

/*
 * And back the other way: what the server calls the card an item came from.
 *
 * localIdFor is not reversible by taking the prefix off, because an item
 * may be a form of a card rather than the card, and because an item that
 * was never a course card has no server id at all. `source` is the honest
 * answer and every course card carries one.
 *
 * It exists because reporting an item's own id for a course card is a
 * mistake with no symptom on this side: the report is accepted, filed, and
 * read at the other end as being about a card the site has never held.
 */
export function serverCardId(item: Item | null | undefined) {
  if (!item) return "";
  /* A card out of a number system also says where it came from, and what
     it says is not a card id — so the two are told apart by name rather
     than by which fields happen to be filled in. */
  const from = fromModule(item);
  if (from && from.cardId) return from.cardId;
  return item.id || "";
}

/**
 * Where a card came from, when it came from a teacher's deck.
 *
 * Null for a card the learner wrote and for a word generated out of a
 * language's number system — which carries a source of its own shape, and
 * which nothing that asks this is about.
 */
export function fromModule(
  item: { source?: Item["source"] } | null | undefined,
): { courseId: string; deckId: string; cardId: string; rev: number } | null {
  const source = item && item.source;
  return source && "cardId" in source ? source : null;
}

/*
 * Fetch every course the person studies and fold its cards into the local
 * ones. Anything already here keeps its progress; anything the teacher has
 * withdrawn goes. Cards the person made themselves are untouched.
 *
 * One request. The server is told the version last seen and answers
 * { unchanged } when nothing has moved, which is nearly always — so the
 * forty-five-second check costs a few bytes rather than a request per
 * course, one per deck, and a rewrite of every card.
 */
/**
 * The two answers are told apart by `unchanged`, which is why it is a
 * literal `true` on one and absent on the other rather than a boolean on
 * both: `if (r.unchanged) return;` is then enough for the checker to know
 * that everything below the guard is the full answer.
 *
 */
export interface CoursesUnchanged {
  unchanged: true;
  version: string;
  teaches: boolean;
  /** Every space this person teaches in (0.610). */
  teachesIn: string[];
}

/* What folding the incoming material into what is here came to. */
export interface Folded {
  items: Item[];
  added: number;
  gone: number;
  goneIds: string[];
  /* The progress of cards no longer in the material, set aside in case
     they come back — see foldCourses. */
  parked: Record<string, Parked>;
}

export type CoursesPulled = Folded & {
  unchanged?: false;
  decks: Module[];
  courses: Course[];
  /* The teachers' numbers, paired with their clocks. Held by the caller
     as well as folded into the cards, because a skill's question is drawn
     from the system when it is dealt and the cards alone do not carry
     enough to draw one. */
  systems: SystemSet[];
  /* The same fold again, against whatever the cards and the drawer are by
     the time the caller adopts the result. */
  fold: (current: Item[], parked?: Record<string, Parked>) => Folded;
  version: string;
  teaches: boolean;
  teachesIn: string[];
  /* The recordings and pictures in this material the server does not hold. */
  missingClips: string[];
  missingImages: string[];
  /* The optional columns the learner's spaces switched on, by language
     (0.851): Arabic's feminine plurals. */
  columns: Record<string, string[]>;
  /* And the accents its recordings are in (0.912). */
  accents: HeardAccents;
};

/** The switched-on columns by language, whatever came (0.851). */
export function columnsFrom(v: unknown): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  if (!v || typeof v !== "object" || Array.isArray(v)) return out;
  for (const [lang, ids] of Object.entries(v as Record<string, unknown>)) {
    const list = Array.isArray(ids) ? ids.filter((x): x is string => typeof x === "string") : [];
    if (list.length) out[lang] = list;
  }
  return out;
}

/** Every switch id in such a map, once: what setColumnSwitches takes. */
export const switchesOf = (cols: Record<string, string[]> | null | undefined): string[] =>
  [...new Set(Object.values(cols || {}).flat())].sort();

/* A list of ids from the server, whatever came. */
const idsOf = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : []);

export async function pullCourses(
  items: Item[],
  freshStates: () => Record<string, ExerciseState>,
  knownVersion?: string,
  parked: Record<string, Parked> = {},
): Promise<CoursesUnchanged | CoursesPulled> {
  const r = await API.myMaterial(knownVersion || "");
  if (r.unchanged) {
    return { unchanged: true, version: r.version || "", teaches: !!r.teaches, teachesIn: idsOf(r.teachesIn) };
  }
  const enrolled = r.courses || [];
  const modules = r.decks || [];
  const cardsByModule: Map<string, Card[]> = new Map(
    (r.cards || []).map((x: { deckId: string; cards?: Card[] }) => [x.deckId, x.cards || []]),
  );

  /*
   * One card, once — carrying every deck that lists it.
   *
   * A card can sit in two of the decks a student holds, and a value card is
   * sent with every deck whose phrases need it, so the same card arrives
   * more than once under one id. It is built from the first deck that
   * carries it, which is where its `source` comes from and the order the
   * decks are shown in.
   *
   * What the rest of them add is the tag. A deck reaches this side of the
   * app as a tag on a card, so a card kept under the first deck alone was a
   * card that had left every other deck it is in: the Progress screen's
   * deck tiles counted it once and reported the rest as short of it, and
   * picking a deck to practise did not offer it.
   *
   * Only where the deck actually lists it. A deck's payload is its own
   * cards plus the values its phrases borrow, and a value is in no deck —
   * filing "Raphael" under Lesson 3 to make "My name is {{name}}" work
   * would file it where nobody would look for it, which is the server's own
   * reason for sending it separately. `cardIds` is the deck's own list, so
   * it is what says which of the two a card is here as.
   */
  const incoming: Item[] = [];
  const at: Map<string, Item> = new Map();
  for (const module of modules) {
    const lists = new Set(module.cardIds || []);
    for (const card of cardsByModule.get(module.id) || []) {
      const tag = lists.has(card.id) ? String(module.title || "") : "";
      const had = at.get(localIdFor(card.id));
      if (had) {
        if (tag && !had.tags.includes(tag)) had.tags = had.tags.concat([tag]);
        continue;
      }
      const item = cardToItem(card, module.title, module.courseId, module.id, freshStates);
      /* cardToItem names it after the deck it was built from; a value
         borrowed by that deck is not in it and carries no tag from it. */
      item.tags = tag ? [tag] : [];
      at.set(item.id, item);
      incoming.push(item);
    }
  }

  /*
   * And the teachers' numbers, which arrive beside the decks and are filed
   * into whichever of them holds a part of them.
   *
   * Read through the boundary reader first, so what is folded into
   * somebody's collection is the narrowed shape and not whatever came
   * down the wire. Then turned into cards — one per word the teacher
   * wrote — and skills, which go into the same fold everything else does
   * and so keep whatever the learner has earned on them.
   */
  /* Counting reads the nouns the courses hold — see nouns.ts — so the
     sets are given them before anything is generated: whether a counting
     part can be asked at all depends on them. */
  const systems = setsWithNouns(pairSystems(r.systems || []), incoming as unknown as Record<string, unknown>[]);
  const now = Date.now();
  for (const set of systems) {
    const lang = LANGUAGES[set.numbers.languageId];
    const composer = composerFor(set.numbers.languageId);
    const timeComposer = timeComposerFor(set.numbers.languageId);
    const made = generate({
      composer,
      sys: set.numbers,
      timeComposer,
      timeSys: set.times,
      now,
      /* And the number each card stands for, in the language's own
         figures where it has them — ٣ on the card for three. */
      numerals: lang && lang.numerals,
    });
    /* And a learner who could already read the word for forty off the
       card their teacher wrote is not asked it again from scratch because
       that card is a box now. See handOn, which reads what the migration
       wrote down and moves the schedule across — once, onto a card this
       device has never held. */
    const handed = handOnCounting(
      handOnSplit(handOn(made.items, items, set.numbers), items, parked, set.numbers.id),
      items,
      parked,
      set.numbers.id,
    );
    /* And only the parts a deck holds, filed under that deck: numbers
       arrive the way every other card does — see fileIntoDecks. A deck in
       another language holds none of this system's. */
    const holding = modulesForSystem(modules, set.numbers.languageId, set.numbers.id)
      .map((d: Module) => ({ id: d.id, title: String(d.title || ""), parts: d.parts || [] }));
    const filed = fileIntoModules(handed, { composer, sys: set.numbers, timeComposer, timeSys: set.times }, holding);
    for (const item of filed) {
      if (at.has(item.id)) continue;
      at.set(item.id, item);
      incoming.push(item);
    }
  }

  const folded = foldCourses(items, incoming, parked);
  return {
    ...folded,
    decks: modules,
    courses: enrolled,
    systems,
    /* The same fold again, against whatever the cards are by the time the
       caller adopts the result. */
    fold: (current: Item[], drawer: Record<string, Parked> = parked) =>
      foldCourses(current, incoming, drawer),
    version: r.version || "",
    teaches: !!r.teaches,
    teachesIn: idsOf(r.teachesIn),
    missingClips: Array.isArray(r.missingClips) ? r.missingClips.filter((h: unknown) => typeof h === "string") : [],
    missingImages: Array.isArray(r.missingImages) ? r.missingImages.filter((h: unknown) => typeof h === "string") : [],
    columns: columnsFrom(r.columns),
    accents: readHeard(r.accents),
  };
}

/**
 * The systems as they arrive, narrowed and paired.
 *
 * A clock cannot be rendered without the numbers it reads its hours from,
 * so the two travel together and a clock whose numbers did not arrive is
 * simply dropped — a half a system is a question that would fail at the
 * moment it was dealt, which is the worst place to find out.
 */
export function pairSystems(raw: unknown[]): SystemSet[] {
  const numbers = new Map<string, SystemSet>();
  const times = [];
  for (const one of raw || []) {
    /* Told apart by what they hold rather than by a label on the wire:
       a time system names the numbers it reads, and nothing else does. */
    const isTime = !!(one && typeof one === "object" && "minuteExprs" in one);
    if (isTime) {
      const read = readTimeSystem(one);
      if (read) times.push(read);
      continue;
    }
    const read = readNumberSystem(one);
    if (read && read.id) numbers.set(read.id, { numbers: read, times: null });
  }
  for (const clock of times) {
    const set = numbers.get(clock.numberSystemId);
    if (set) set.times = clock;
  }
  return [...numbers.values()];
}

/*
 * Which schedule on this device belongs to which of the teacher's forms.
 *
 * By name first. A form that carries one is that form wherever it has got
 * to in the list, which is what makes a teacher's edit safe: before this
 * the two lists were lined up by position alone, so inserting the plural
 * above the feminine handed the plural's schedule to the feminine and the
 * feminine's to nothing — silently, on every device holding the card.
 *
 * And by position for the rest, which is every form written before forms
 * had names — including, once, all of them: the release that names them
 * renames every form on every card, and a card whose forms have all been
 * renamed at once is the same card in the same order, not fifteen new
 * ones. What stops that leniency from bringing the old bug back with it is
 * that a place already claimed by name is not offered again: where the
 * plural is inserted above forms that *do* carry names, the two of them
 * match by name, the new form finds its place taken, and starts fresh —
 * which is what it is.
 */
/*
 * And what the teacher's fresh copy no longer has.
 *
 * A form or a conversation line the teacher removed used to be dropped
 * here with whatever the learner had earned on it, and the loss spread
 * through sync to every device they own (0.624). The fold now says which
 * of the learner's forms found no place in the fresh copy and carry work,
 * so foldCourses can set that work aside in the drawer a whole card's
 * progress goes into when the card leaves a course — and, where a form of
 * that name comes back with nothing of its own, hand it back.
 */
type FormsAside = Parked["forms"];

/* Whether a schedule says anything — the same reading the drawer and the
   wire use. */
const hasWork = (f: Form) => Object.keys(compactStates(f.s)).length > 0;

/* Whether a form or a line carries a name of its own — a teacher's name
   after the tilde, a tense's, or a number face's — rather than its place
   in the list. */
const named = (f: Form | null | undefined) => !!f && /-[flt]~/.test(String(f.id || ""));

/* Two sets of schedules for one form, each exercise from whichever side
   answered it last — the rule sync merges by. */
function newerStates(a: Record<string, ExerciseState> = {}, b: Record<string, ExerciseState> = {}) {
  const out: Record<string, ExerciseState> = { ...a };
  for (const [t, st] of Object.entries(b)) {
    if (!out[t] || (st && (st.updated || 0) > (out[t].updated || 0))) out[t] = st;
  }
  return out;
}

/* One form's entry in the drawer, from what it carries. */
const asideOf = (f: Form): FormsAside[string] => {
  const s = compactStates(f.s);
  return { ...(Object.keys(s).length ? { s } : null), ...(f.met ? { met: f.met } : null) };
};

function foldForms<T extends Form>(
  had: T[],
  fresh: T[],
  /* What the drawer already holds for this card's forms, by name. */
  drawer: FormsAside = {},
  /* When the card was last sent back to the beginning: nothing answered
     before it comes back out of the drawer. */
  reset = 0,
): { forms: T[]; aside: FormsAside } {
  const byId = new Map(had.filter((f) => f && f.id).map((f) => [f.id, f]));
  const taken: Set<number> = new Set();
  const matched: (T | null)[] = fresh.map((f) => {
    const mate = f && f.id ? byId.get(f.id) : null;
    if (!mate) return null;
    const at = had.indexOf(mate);
    if (at >= 0) taken.add(at);
    return mate;
  });
  const used: Set<T> = new Set();
  const forms = fresh.map((one, i) => {
    const folded = foldOne(one, i);
    return restored(folded);
  });
  /* The learner's forms that found no place, with work on them. A form
     with no name cannot be found again, so it cannot be set aside. */
  const aside: FormsAside = {};
  for (const f of had) {
    if (!f || !f.id || used.has(f) || (!hasWork(f) && !f.met)) continue;
    aside[f.id] = asideOf(f);
  }
  return { forms, aside };

  /* A form with nothing of its own, given back what the drawer held for
     it — under anything it does have, never over it. */
  function restored(f: T): T {
    const saved = f && f.id ? drawer[f.id] : null;
    if (!saved || hasWork(f)) return f;
    const s: Record<string, ExerciseState> = {};
    for (const [t, st] of Object.entries(saved.s || {})) {
      if (!reset || (st && (st.updated || 0) >= reset)) s[t] = st;
    }
    if (!Object.keys(s).length && !saved.met) return f;
    const met = reset ? f.met : mergeMet(f.met, saved.met);
    return { ...f, s: { ...(f.s || {}), ...s }, ...(met ? { met } : null) } as T;
  }

  function foldOne(one: T, i: number): T {
    /* What a card no longer made handed on to this one — see
       handOnCounting. Under the learner's own schedules, never over one,
       and never stored itself. */
    const { carried, ...f } = one;
    /* By place only where one of the two has no name of its own to be
       matched by (0.625): the legacy case the fallback was written for,
       including a teacher's next save naming every form of an old card at
       once. Two named forms that did not match by name are two different
       forms — one removed, one added — and the new one starts fresh while
       the old one's work goes into the drawer. */
    const placed = taken.has(i) || !had[i] || (named(had[i]) && named(one)) ? null : had[i];
    const mate = matched[i] || placed;
    if (mate) used.add(mate);
    if (!mate) return (carried ? { ...f, s: { ...carried, ...(f.s || {}) } } : f) as T;
    /*
     * The schedule, and the other thing a form carries that the learner
     * earned rather than the teacher wrote: how far each of a frame's
     * blanks has been filled with each value. Only the schedule came
     * across, so a sentence card's record of having met Raphael was wiped
     * on every refresh — every forty-five seconds — and every name it had
     * been taught with read as unmet again.
     *
     * Merged rather than taken, by the same max sync uses: it is a
     * high-water mark, so the answer does not depend on which side is
     * asked, and a form the teacher has just written has none to bring.
     */
    const met = mergeMet(f.met, mate.met);
    const s = mate.s || f.s;
    return { ...f, s: carried ? { ...carried, ...(s || {}) } : s, ...(met ? { met } : null) } as T;
  }
}

/* Two drawers' worth of forms for one card, put together: each form's
   schedules by the newer answer, its record of words met by the larger. */
function joinAside(a: FormsAside = {}, b: FormsAside = {}): FormsAside {
  const out: FormsAside = { ...a };
  for (const [id, saved] of Object.entries(b)) {
    const had = out[id];
    if (!had) {
      out[id] = saved;
      continue;
    }
    const s = newerStates(had.s, saved.s);
    const met = mergeMet(had.met, saved.met);
    out[id] = { ...(Object.keys(s).length ? { s } : null), ...(met ? { met } : null) };
  }
  return out;
}

/* A drawer's forms without the ones named here. */
const without = (from: FormsAside = {}, ids: Set<string>): FormsAside =>
  Object.fromEntries(Object.entries(from).filter(([id]) => !ids.has(id)));

/**
 * What a card's forms have earned, as the drawer keeps it.
 *
 * The schedules and the record of which words a sentence has been asked
 * with — everything on a form that is the learner's rather than the
 * teacher's — by the name of the form it belongs to.
 */
export function progressOf(item: Item): Parked {
  const of = (list: Form[]) => {
    const out: Parked["forms"] = {};
    for (const f of list) {
      if (!f || !f.id) continue;
      const s = compactStates(f.s);
      if (!Object.keys(s).length && !f.met) continue;
      out[f.id] = { ...(Object.keys(s).length ? { s } : null), ...(f.met ? { met: f.met } : null) };
    }
    return out;
  };
  const lines = of(item.lines || []);
  return {
    at: Date.now(),
    forms: of(formsOf(item)),
    ...(Object.keys(lines).length ? { lines } : null),
    /* The mark goes in the drawer with the schedules. Stored whenever the
       learner has said anything at all, cleared as well as set, so that
       what comes back out is their last word and not an older one — the
       same reason it is stored as `false` rather than removed on the card
       itself. See `priorityAt` in types.ts. */
    ...(item.priorityAt || item.priority
      ? { priority: !!item.priority, ...(item.priorityAt ? { priorityAt: item.priorityAt } : null) }
      : null),
  };
}

/** And the same, put back onto a card that has come home. */
export function withProgress(item: Item, saved: Parked | undefined): Item {
  if (!saved) return item;
  const put = <T extends Form>(f: T, from: Parked["forms"]): T => {
    const had = f && f.id ? from[f.id] : null;
    if (!had) return f;
    return { ...f, s: { ...f.s, ...(had.s || {}) }, ...(had.met ? { met: had.met } : null) };
  };
  const lines = (item.lines || []).map((ln) => put(ln, saved.lines || {}));
  return {
    ...item,
    forms: formsOf(item).map((f) => put(f, saved.forms || {})),
    ...(lines.length ? { lines } : null),
    /* And the mark the learner had put on it, with its stamp, so a card
       that has been away comes home asked for. */
    ...(saved.priorityAt || saved.priority
      ? { priority: !!saved.priority, ...(saved.priorityAt ? { priorityAt: saved.priorityAt } : null) }
      : null),
  };
}


/* A card the device does not hold yet, with anything handed on to its
   forms taken into their schedules — see handOnCounting — rather than
   left on them to be stored. */
const uncarried = (item: Item): Item =>
  formsOf(item).some((f) => f.carried)
    ? {
        ...item,
        forms: formsOf(item).map(({ carried, ...f }) => (carried ? { ...f, s: { ...carried, ...(f.s || {}) } } : f)),
      }
    : item;

/*
 * A card split out of another, with the original's progress copied onto
 * it — its own word from the original's own word, and each other form
 * from the original's form of the same name, which is what a split keeps.
 * Only into a form with nothing of its own; the original keeps its own.
 */
export function splitFromHeld(fresh: Item, byId: Map<string, Item>): Item {
  const from = fresh.splitFrom ? byId.get(fresh.splitFrom) : null;
  if (!from) return fresh;
  const had = formsOf(from);
  const name = (id: string | undefined) => String(id || "").split("-f~")[1] || "";
  const forms = formsOf(fresh).map((f) => {
    const mate = f.id === fresh.id ? had.find((h) => h.id === from.id) : had.find((h) => name(h.id) && name(h.id) === name(f.id));
    const theirs = compactStates(mate && mate.s);
    if (!Object.keys(theirs).length || Object.keys(compactStates(f.s)).length) return f;
    return { ...f, s: { ...(f.s || {}), ...theirs } };
  });
  return { ...fresh, forms };
}

/*
 * A verb whose *I* was typed twice, arriving as the one *I* it is, with
 * whichever of the two the learner had got further with.
 *
 * Until 0.456 every verb had an *I (m)* and an *I (f)* and a learner was
 * asked both, so on a device that held the card both have a schedule. The
 * copy is no longer made (see foldJoined), and the cell that stays takes
 * the copy's schedule where the learner had answered the copy right more
 * often — the same measure the trainer uses to pick the form a learner
 * knows best. Never the other way about, and nothing lost from the drawer:
 * the copy's own record goes with the copy.
 */
export function joinHeld(existing: Item, fresh: Item): Item {
  const had = formsOf(existing);
  const rightOf = (f: Form | undefined) =>
    Object.values((f && f.s) || {}).reduce((n, st) => n + ((st && st.right) || 0), 0);
  const forms = had.map((mine) => {
    const kept = formsOf(fresh).find((f) => f.id === mine.id);
    const from: string[] = (kept && kept.joinedFrom) || [];
    let best = mine;
    for (const id of from) {
      const copy = had.find((f) => f.id === id);
      if (copy && copy.s && rightOf(copy) > rightOf(best)) best = copy;
    }
    return best === mine ? mine : { ...mine, s: { ...(best.s || {}) } };
  });
  return { ...existing, forms };
}

/* The record of which copies a cell stands for, which the fold reads and
   nothing stores. */
const unjoined = (item: Item): Item =>
  formsOf(item).some((f) => f.joinedFrom)
    ? { ...item, forms: formsOf(item).map(({ joinedFrom: _joined, ...f }) => f as Form) }
    : item;

/* Fold fresh course cards into the person's cards: progress kept, wording
   taken from the teacher, withdrawn cards named so they can be tombstoned —
   and their progress set aside rather than thrown away. */
export function foldCourses(items: Item[], incoming: Item[], parked: Record<string, Parked> = {}) {
  const byId = new Map(items.map((i) => [i.id, i]));
  const kept: Item[] = [];
  /* What each card still here had on forms and lines the teacher's copy no
     longer has — see foldForms. */
  const asideBy: Map<string, { forms: FormsAside; lines: FormsAside }> = new Map();
  for (const joined of incoming) {
    /* With its tenses, where they are skills, so the fold below finds them
       by name the way it finds every other form — see tense-skills.ts. */
    const lang = LANGUAGES[String(joined.lang || "")] || null;
    const fresh = withTenses(unjoined(joined), lang);
    const held = byId.get(fresh.id);
    const existing = held ? joinHeld(held, joined) : held;
    if (existing) {
      /* Keep what the student has earned; take the teacher's wording.
         One call, where it used to be the card's own progress and then its
         forms': the card's word is the first of its forms and matches by
         name like any other.

         And keep what the student has said about the card, which rides on
         the card rather than on its forms and so is not covered by that.
         It has to be named: the teacher's card is taken whole, so anything
         of the learner's not listed here is wiped by the next refresh —
         which happens every forty-five seconds.

         A conversation's turns are the same story and were the loudest
         case of it: a line is drilled in its own right, with its own
         recordings and its own progress, and it was taken from the
         teacher's copy whole — so every line of every scene went back to
         never-answered on the next refresh. They fold by the same rule the
         forms do; a line has carried a name of its own since it was
         written. */
      const drawer = parked[fresh.id];
      const reset = Number(existing.reset) || 0;
      const foldedForms = foldForms(formsOf(existing), formsOf(fresh), drawer && drawer.forms, reset);
      const foldedLines = foldForms(existing.lines || [], fresh.lines || [], drawer && drawer.lines, reset);
      asideBy.set(fresh.id, { forms: foldedForms.aside, lines: foldedLines.aside });
      kept.push(withTenses({
        ...fresh,
        /* Whatever the learner last said about wanting this card next,
           and when they said it — not only a yes. Keeping the yes alone
           dropped the stamp off a card whose mark had just been cleared,
           and a stamp is what lets the merge tell "no longer wanted, as
           of then" from an older yes still held on another device: the
           card came back marked on the next sync, went to the front of
           every session, and clearing it again did the same thing. See
           `priorityAt` in types.ts. */
        ...(existing.priorityAt || existing.priority
          ? {
              priority: !!existing.priority,
              ...(existing.priorityAt ? { priorityAt: existing.priorityAt } : null),
            }
          : null),
        ...(existing.reset ? { reset: existing.reset } : null),
        forms: foldedForms.forms,
        ...(fresh.lines ? { lines: foldedLines.forms } : null),
      }, lang));
    } else {
      /* A card the device has never held — or one that went away and has
         come back, whose work was set aside rather than thrown out. And a
         card split out of one this device holds starts where that one
         stood: the learner knew it as part of the original. */
      kept.push(withTenses(withProgress(uncarried(splitFromHeld(fresh, byId)), parked[fresh.id]), lang));
    }
  }

  const incomingIds = new Set(kept.map((i) => i.id));
  const own = items.filter((i) => !i.source);
  /* Which course cards have been withdrawn. The ids matter, not just the
     count: dropping them from this device is not enough, because the shared
     copy still holds them and the next sync would hand them straight back.
     They have to be marked as deleted, the same as a card the person removed
     themselves. */
  const gone = items.filter((i) => i.source && !incomingIds.has(i.id));
  const goneIds = gone.map((i) => i.id);
  /*
   * And their work, set aside.
   *
   * The card is the teacher's to withdraw; the progress on it is not
   * theirs to destroy, and a card can go missing for reasons that are
   * nobody's decision — a deck detached and reattached, a student briefly
   * off a course, one record the server could not read. Each of those used
   * to wipe a deck's worth of progress on every device the learner owns.
   *
   * What comes back is put back, above. What never comes back ages out
   * with the headstones.
   */
  const nextParked = { ...parked };
  for (const it of gone) {
    const saved = progressOf(it);
    /* The mark counts as something worth keeping in its own right: a card
       marked the day it arrived has no schedules yet, and it is exactly
       the card a learner would notice going missing. */
    if (
      Object.keys(saved.forms).length ||
      (saved.lines && Object.keys(saved.lines).length) ||
      saved.priorityAt ||
      saved.priority
    ) {
      /* Beside whatever was already set aside for forms the card had lost
         before it left (0.624), which the card itself no longer carries. */
      const prev = parked[it.id];
      const lines = joinAside(prev && prev.lines, saved.lines);
      nextParked[it.id] = {
        ...saved,
        forms: joinAside(prev && prev.forms, saved.forms),
        ...(Object.keys(lines).length ? { lines } : null),
      };
    }
  }
  /*
   * A card that is here again has nothing left to keep aside — except for
   * forms and lines it does not have (0.624).
   *
   * What the drawer held for a form the card carries has been handed back
   * by now, or was not needed because the form had work of its own; either
   * way it is done with. What it held for a form the card does not carry
   * stays until that form comes back or the entry ages out, and what this
   * refresh found on forms the teacher removed joins it, stamped now.
   */
  for (const it of kept) {
    const prev = parked[it.id];
    const here = new Set([...formsOf(it), ...(it.lines || [])].map((f) => f && f.id).filter(Boolean) as string[]);
    const found = asideBy.get(it.id);
    const forms = joinAside(without(prev && prev.forms, here), found && found.forms);
    const lines = joinAside(without(prev && prev.lines, here), found && found.lines);
    if (!Object.keys(forms).length && !Object.keys(lines).length) {
      delete nextParked[it.id];
      continue;
    }
    const fresher = !!found && (Object.keys(found.forms).length > 0 || Object.keys(found.lines).length > 0);
    nextParked[it.id] = {
      at: fresher || !prev ? Date.now() : prev.at,
      forms,
      ...(Object.keys(lines).length ? { lines } : null),
    };
  }

  return {
    parked: nextParked,
    items: own.concat(kept),
    added: kept.length,
    gone: goneIds.length,
    goneIds,
  };
}

/* ------------------------------------------------------------------
   Installing the app

   An app kept in a browser tab is an app whose storage the browser may
   reclaim. Safari is the one that matters: it clears a site's local
   storage — the document, the recordings, all of it — once seven days of
   using Safari go by without a visit, and it does not honour the request
   for durable storage that Chrome and Firefox do. A site added to the
   home screen is exempt.

   That makes installing the single most useful thing an offline-first
   learner can do, and nothing anywhere said so. So: one line, once,
   dismissible for good, and never shown to somebody who has already done
   it or cannot.
   ------------------------------------------------------------------ */

const INSTALLED_KEY = "arabic-trainer:install-hint";

/* Chrome's own offer to install, as it arrives on the event. Named rather
   than written inline at the call below: spelled out there, the rule that
   checks a hook's dependencies read the type's own `prompt` member as a
   value the effect was using and asked for it to be declared. */
interface InstallPrompt {
  prompt: () => Promise<unknown>;
}

/** Already running as an installed app, by either of the two ways of asking. */
export function isInstalled(): boolean {
  try {
    if (typeof window === "undefined") return true;
    const standalone = window.matchMedia && window.matchMedia("(display-mode: standalone)").matches;
    /* iOS answers the old question and not the new one. */
    const ios = (window.navigator as { standalone?: boolean }).standalone;
    return !!standalone || !!ios;
  } catch (e) {
    /* Nothing to go on: say yes, because a hint shown to somebody who has
       already installed the app is worse than no hint at all. */
    return true;
  }
}

/**
 * Whether to offer installing, and how.
 *
 * `prompt` is Chrome's own installer, held from the event that offers it;
 * where there is none — Safari, most of all — there is nothing to do but
 * say where the button is.
 */
export function useInstallOffer() {
  const [dismissed, setDismissed] = useState(() => {
    try {
      return localStorage.getItem(INSTALLED_KEY) === "off";
    } catch (e) {
      return false;
    }
  });
  const [installed] = useState(isInstalled);
  const [prompt, setPrompt] = useState<InstallPrompt | null>(null);

  useEffect(() => {
    if (installed) return undefined;
    const held = (e: Event) => {
      /* Chrome offers to do it itself, but only if the page says it wants
         the offer rather than the browser's own moment for it. */
      e.preventDefault();
      setPrompt(e as unknown as InstallPrompt);
    };
    window.addEventListener("beforeinstallprompt", held);
    /* Installed while the app was open: the offer goes at once. */
    const done = () => setDismissed(true);
    window.addEventListener("appinstalled", done);
    return () => {
      window.removeEventListener("beforeinstallprompt", held);
      window.removeEventListener("appinstalled", done);
    };
  }, [installed]);

  const dismiss = useCallback(() => {
    setDismissed(true);
    try {
      localStorage.setItem(INSTALLED_KEY, "off");
    } catch (e) {
      /* It will be offered again next time, which is a smaller fault than
         refusing to work at all. */
    }
  }, []);

  /* What to say, in this browser's words (0.642) — or nothing, where this
     browser cannot install a site at all. */
  const how = useMemo(
    () =>
      typeof navigator === "undefined"
        ? null
        : installHow({ ua: navigator.userAgent || "", touch: navigator.maxTouchPoints || 0 }, !!prompt),
    [prompt]
  );

  return { show: !installed && !dismissed && !!how, prompt, dismiss, how };
}

/*
 * A sheet of choices, in the mould of the one a blank is put in from.
 *
 * Which decks a card is in and what subtype it is used to open as lists
 * hanging off their buttons, inside the form — where a long list ran off
 * the bottom of a phone and a short one covered the field under it. They
 * are sheets now, as putting in a blank and choosing custom tags already
 * were: up from the bottom on a phone, a panel in the middle where there
 * is room, shut by its cross, by Escape or by a tap outside it.
 */
export function PickSheet({ title, lede, className = "", onClose, children }: {
  title: string;
  lede?: string;
  className?: string;
  onClose: () => void;
  children?: Node;
}) {
  usePageLock();
  useBack(onClose);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <Overlay>
      <div className="at-modalback sheet" onClick={onClose}>
        <div
          className={`at-sheet${className ? " " + className : ""}`}
          role="dialog"
          aria-modal="true"
          aria-label={title}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="at-sheettop">
            <h3 className="at-modaltitle">{title}</h3>
            <IconButton icon="close" label="Close" onClick={onClose} />
          </div>
          {lede ? <p className="at-hint">{lede}</p> : null}
          {children}
        </div>
      </div>
    </Overlay>
  );
}

/*
 * Which decks a card is in: the decks as pills, and a button that opens
 * the list of them in a sheet.
 *
 * It was the last block on the editor, a full section with a heading, a
 * paragraph and a tick per deck — so the answer to "where does this card
 * go?" was several hundred pixels below the question. The decision is one
 * line long and belongs near the top, beside what kind of card this is:
 * both are facts about the card rather than about its words.
 */
/* What ModuleSwitch says, where it is not putting a card in decks. */
export interface ModuleWords {
  /** The button while nothing is chosen. */
  first: string;
  /** The way off a chosen deck's pill, for a screen reader. */
  drop: (title: string) => string;
  /** Under the sheet's title. */
  lede: string;
  /** The small print under the list, or empty for none. */
  note: string;
  /** Where there are no decks to choose. */
  none: string;
  /** The button once something is chosen. */
  another: string;
  /** The sheet's first row, where `onCreate` is given. */
  create: string;
}

export function ModuleSwitch({ modules, chosen, onToggle, onOpen, of = "card", words, title = "Modules", find, size = moduleSize, saving, onAdd, onCreate, solid = false, disabled = false }: {
  /* Only what is shown of a deck: a card's editor hands over whole decks,
     and the number screen hands over the decks a part of the numbers can
     go in. */
  modules: Pick<Module, "id" | "title" | "locked" | "cardCount">[];
  chosen: string[];
  onToggle: (id: string, wasOn: boolean) => void;
  /** Where a pill's name opens what it names — a course's decks do. */
  onOpen?: (id: string) => void;
  /** What is being put in decks, as the row and the sheet name it — a
      card, or a part of a language's numbers. */
  of?: string;
  /** Its words where decks are being chosen rather than something put in
      them — Set a goal picks the decks it aims at, and "Add this card to a
      deck" would be the wrong sentence there. Each one left out is the
      card's. */
  words?: Partial<ModuleWords>;
  /** The sheet's title, where what is picked from it is not decks — the
      Build a session screen picks single cards with the same pills. */
  title?: string;
  /** A search box at the top of the sheet, for a list too long to read
      down: what it says in the box, and whether a row answers the search. */
  find?: { placeholder: string; match: (id: string, q: string) => boolean };
  /** The small line under each row's name, or nothing. A deck says how
      big it is; a single card has nothing to add. */
  size?: ((d: Pick<Module, "cardCount">) => Node) | null;
  /** Decks whose change is still being saved, and which way. Such a row
      says "Adding…" or "Removing…" and cannot be tapped until it is done,
      where a save takes long enough for a teacher to wonder. */
  saving?: Record<string, "add" | "drop">;
  /** Where the decks are chosen somewhere else than this sheet — a card's
      editor opens ModulePickScreen, the screen selected cards are put in
      decks from, so a deck can be made on the way (0.594). Given, the add
      button calls it, and is there even with no decks yet: making the
      first one is what that screen is for. */
  onAdd?: () => void;
  /** Making a new one from the sheet: its first row, which closes the
      sheet and hands over — a course's modules make one on the way
      (0.727, the owner's 3a). */
  onCreate?: () => void;
  /** The add button as the solid green button an empty box offers, while
      nothing is chosen — the dotted outline belongs beside pills, which an
      empty box has none of (0.727, the owner's 2a). */
  solid?: boolean;
  /** Nothing can be chosen or taken off here for now — Build a session's
      "All cards" box, ticked, stands in for both of its pickers. What was
      chosen stays shown, greyed, so unticking the box gives it back. */
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const pending = saving || {};

  const all = modules || [];
  const wanted = q.trim().toLowerCase();
  const listed = find && wanted ? all.filter((d) => find.match(d.id, wanted)) : all;
  const inThese = all.filter((d) => chosen.includes(d.id));
  const say: ModuleWords = {
    first: `Add this ${of} to a module`,
    drop: (title) => `Take this ${of} out of ${title}`,
    lede: `Choose the modules this ${of} belongs to.`,
    note: `A student sees this ${of} only where it is in a module their course uses.`,
    none: `You have no modules yet. Make one under Modules, then this ${of} can go in it.`,
    another: "Another module",
    create: "Create a new module",
    ...words,
  };

  return (
    <div className={`at-chooser deckwrap${disabled ? " off" : ""}`} aria-disabled={disabled || undefined}>
      {/* The decks this card is in, each as a thing you can see and take
          off, with the way to add another on the end of the row. It was a
          pill saying "2 decks" that had to be opened to find out which
          two — a count is a state, and the thing a teacher wants to read
          here is the names. */}
      <div className="at-deckpills">
        {inThese.map((d) => (
          <span className="at-deckpill" key={d.id}>
            {onOpen ? (
              <button type="button" className="nm" onClick={() => onOpen(d.id)}>
                {d.title}
              </button>
            ) : (
              <span className="nm">{d.title}</span>
            )}
            {/* A locked deck keeps its cards: a padlock where the way out
                would be, saying why there isn't one. */}
            {d.locked ? (
              <span className="at-decklock" title={`${d.title} is locked`} aria-label={`${d.title} is locked`}>
                <Icon name="lock" size={14} />
              </span>
            ) : (
              pending[d.id] ? (
                <span className="at-deckdrop" role="status" aria-label={`Taking ${d.title} out…`}>
                  <span className="at-spin" aria-hidden="true" />
                </span>
              ) : (
                <button
                  className="at-deckdrop"
                  aria-label={say.drop(d.title)}
                  disabled={disabled}
                  onClick={() => !disabled && onToggle(d.id, true)}
                >
                  <Icon name="close" size={16} />
                </button>
              )
            )}
          </span>
        ))}

        {/* Dotted, because it is the outline of a pill that is not there
            yet: what it makes is what stands beside it. Its words are the
            whole invitation while the card is in nothing, and shorten to
            the bare offer once the row can speak for itself. */}
        {(all.length > 0 || onAdd) && solid && !inThese.length ? (
          <Button
            size="sm"
            variant="primary"
            icon="add"
            aria-expanded={onAdd ? undefined : open}
            disabled={disabled}
            onClick={() => !disabled && (onAdd ? onAdd() : setOpen(true))}
          >
            {say.first}
          </Button>
        ) : (all.length > 0 || onAdd) && (
          <button
            className="at-deckadd"
            aria-expanded={onAdd ? undefined : open}
            disabled={disabled}
            onClick={() => !disabled && (onAdd ? onAdd() : setOpen(true))}
          >
            <Icon name="add" size={17} />
            {inThese.length ? say.another : say.first}
          </button>
        )}

        {!all.length && !onAdd && (
          <Help>{say.none}</Help>
        )}
      </div>

      {/* Stays open while decks are picked, because a card usually goes in
          more than one; the pills behind it change as it does. */}
      {open && !disabled && (
        <PickSheet
          title={title}
          lede={say.lede}
          className="at-decksheet"
          onClose={() => setOpen(false)}
        >
          {find && (
            <SearchBox
              boxClassName="at-mb3"
              placeholder={find.placeholder}
              aria-label={find.placeholder}
              value={q}
              dir="auto"
              onChange={setQ}
            />
          )}
          <div className="at-deckpicks">
            {/* First, above the search's answers, so it is in view however
                long the list: a new one is made with the kind asked, as New
                module does, and lands where this sheet puts things. */}
            {onCreate && (
              <button
                className="at-deckpick new"
                onClick={() => {
                  setOpen(false);
                  onCreate();
                }}
              >
                <Icon name="add" size={18} />
                <span className="at-tickbody"><b>{say.create}</b></span>
              </button>
            )}
            {find && wanted && !listed.length && <Help>Nothing matches that.</Help>}
            {listed.map((d) => {
              const on = chosen.includes(d.id);
              const going = pending[d.id];
              return (
                <button
                  className={`at-deckpick${on ? " on" : ""}${d.locked ? " locked" : ""}${going ? " saving" : ""}`}
                  key={d.id}
                  aria-pressed={on}
                  aria-busy={going ? true : undefined}
                  disabled={!!d.locked || !!going}
                  onClick={() => !d.locked && !going && onToggle(d.id, on)}
                >
                  <span className="at-tickbody">
                    <b>{d.title}</b>
                    {size ? <i>{size(d)}</i> : null}
                  </span>
                  {/* What tapping it does, rather than a tick saying what
                      is already true: the row is the verb. A locked deck
                      says so instead, since tapping it does nothing. */}
                  <span className="at-deckmark">
                    {d.locked ? (
                      <span title="Locked" aria-label="Locked" role="img"><Icon name="lock" size={14} /></span>
                    ) : going ? (
                      <span className="at-decksaving" role="status">
                        <span className="at-spin" aria-hidden="true" />
                        {going === "add" ? "Adding…" : "Removing…"}
                      </span>
                    ) : on ? "Added" : "Add"}
                  </span>
                </button>
              );
            })}
          </div>
          {say.note && <Help>{say.note}</Help>}
        </PickSheet>
      )}
    </div>
  );
}

/*
 * Putting cards in decks, on a screen of its own: a New deck button at the
 * top, the decks to tick, and Cancel or the confirming button at the foot.
 *
 * One screen for both ways cards go into decks — selected cards, and the
 * card being written (0.594). The card's editor used to open a small sheet
 * that could only choose among decks that already existed, so a teacher
 * writing a card for a deck not yet made had to leave the card to make it.
 * Selected cards already had New deck here; now the one card has it too,
 * and the two cannot drift apart.
 *
 * The name being typed is this screen's own; making the deck is the
 * caller's, which ticks it, since the deck just named is the one about to
 * be chosen. `onCreate` resolving to something truthy means it was made
 * and the name box closes; nothing, and it stays open with the name in it.
 * Left out — taking cards out of decks — there is no New deck.
 */
export function ModulePickScreen({ title, modules, chosen, onToggle, onCreate, newHint, busy = false, error, confirm, confirmOff = false, onConfirm, onCancel, empty = "You have no modules yet." }: {
  title: Node;
  modules: Pick<Module, "id" | "title" | "locked" | "cardCount">[];
  chosen: string[];
  onToggle: (id: string, wasOn: boolean) => void;
  onCreate?: (title: string) => Promise<unknown>;
  /** Under the new deck's name: which language it will be. */
  newHint?: string;
  busy?: boolean;
  /** Why the last attempt failed, where this screen covers the place that
      would otherwise say. */
  error?: string | null;
  confirm: string;
  confirmOff?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  empty?: Node;
}) {
  const [name, setName] = useState<string | null>(null);
  /* Its own, as well as the caller's: a second Enter while the first deck
     is still being made would make two. */
  const [making, setMaking] = useState(false);
  const make = async () => {
    const t = String(name || "").trim();
    if (!t || busy || making || !onCreate) return;
    setMaking(true);
    try {
      if (await onCreate(t)) setName(null);
    } finally {
      setMaking(false);
    }
  };
  return (
    <Screen title={title} onBack={onCancel}>
      {/* Somewhere to put them that does not exist yet.
          Before this, a teacher who had selected thirty cards and then
          found no deck for them had to leave, make the deck, and select
          the thirty again — so the way out of the screen was to lose the
          work that got you there. */}
      {onCreate &&
        (name === null ? (
          <div className="at-row at-mb3">
            <Button variant="ghost" size="sm" icon="add" onClick={() => setName("")}>
              New deck
            </Button>
          </div>
        ) : (
          <div className="at-formblock at-mb3">
            <Field label="New deck" hint={newHint || ""}>
              <input
                className="at-input"
                placeholder="e.g. Week 3 · Verbs"
                value={name}
                autoFocus
                onChange={(e) => setName(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); make(); } }}
              />
            </Field>
            <div className="at-row at-mt3">
              <Button variant="ghost" size="sm" icon="close" onClick={() => setName(null)}>
                Cancel
              </Button>
              <Button
                variant="primary"
                size="sm"
                icon="check"
                disabled={!name.trim() || busy || making}
                onClick={make}
              >
                Create
              </Button>
            </div>
          </div>
        ))}

      <CheckList
        options={modules.map((d) => ({
          id: d.id,
          title: d.title,
          /* A locked deck is shown, and cannot be ticked: its cards stay
             as they are until someone unlocks it. */
          note: d.locked ? (
            <>
              <span className="at-lockmark" title="Locked" aria-label="Locked" role="img">
                <Icon name="lock" size={12} />{" "}
              </span>
              {moduleSize(d)}
            </>
          ) : (
            moduleSize(d)
          ),
          disabled: !!d.locked,
        }))}
        chosen={chosen}
        onToggle={onToggle}
        empty={empty}
      />
      {error ? <p className="at-formneed unmet at-mt3" role="alert">{error}</p> : null}
      <div className="at-row at-mt5">
        <Button variant="ghost" onClick={onCancel} icon="close">
          Cancel
        </Button>
        <Button variant="primary" disabled={confirmOff || busy} onClick={onConfirm} icon="check">
          {confirm}
        </Button>
      </div>
    </Screen>
  );
}

/*
 * One answer from a list, asked the way the card editor asks a card's
 * subtype: while nothing is chosen, a button saying so; once something is,
 * the answer, read, with a pencil on the end that opens the list again.
 * The list is in a sheet of its own and choosing shuts it, because
 * choosing is the whole of what it was open for.
 *
 * Shared so the Build a session screen asks for its mode in the same
 * shape the card editor asks for a subtype — see WordKind, which hands
 * this the parts that are not locked.
 */
export function ChoiceSwitch<T extends string>({ ask, label, lede, icon, name, options, value, said, changeLabel, onChange, sheetClass = "at-kindsheet", className = "at-field at-mt3", children }: {
  /** The question, as the sheet is titled and a screen reader says it. */
  ask: string;
  /** The question over the box, or nothing where a heading already asks. */
  label?: string;
  lede?: string;
  icon: string;
  /** What makes the sheet's radios exclusive. Unique on the screen. */
  name: string;
  options: { value: T; label: Node; note?: Node }[];
  value?: T | "" | null;
  /** The answer as shown, where it is not one of the options on offer —
      a subtype since retired is still what the card is. */
  said?: Node;
  /** What the pencil says, out loud and on hover. */
  changeLabel: string;
  onChange: (value: T) => void;
  sheetClass?: string;
  className?: string;
  /** Said under the answer — a retired subtype's nudge. */
  children?: Node;
}) {
  const [open, setOpen] = useState(false);
  const shown = said ?? (options.find((o) => o.value === value) || { label: null }).label;
  return (
    <div className={className}>
      {label ? <label className="at-label">{label}</label> : null}
      {lede ? <p className="at-fieldlede">{lede}</p> : null}
      {shown ? (
        <div className="at-shutrow">
          <Icon name={icon} />
          <span className="at-shutname">{shown}</span>
          <IconButton icon="edit" label={changeLabel} onClick={() => setOpen(true)} />
        </div>
      ) : (
        <div className="at-chooser">
          <button
            className="at-choosebtn"
            aria-expanded={open}
            aria-label={`${ask}. Not set. Choose one.`}
            onClick={() => setOpen(true)}
          >
            <Icon name={icon} size={16} />
            <span className="at-choosemark">Choose</span>
            <Icon name="chevronDown" size={16} />
          </button>
        </div>
      )}
      {children}
      {open && (
        <PickSheet title={ask} lede={lede} className={sheetClass} onClose={() => setOpen(false)}>
          <RadioGroup
            quiet
            label={ask}
            name={name}
            options={options}
            value={value || null}
            onChange={(v) => {
              onChange(v);
              setOpen(false);
            }}
          />
        </PickSheet>
      )}
    </div>
  );
}

