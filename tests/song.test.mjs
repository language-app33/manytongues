/*
 * A text's song (0.843): the file types taken, the name kept, how a card's
 * song is read, and the arithmetic of marks and the clock. See src/song.ts.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  MAX_MARKS, clock, cleanMarks, jumpFor, lineAt, megabytes, songField, songMime, songName, songOf, songStart, songStops,
} from "../src/song.ts";

const H = "a".repeat(64);

test("the file types a song may be, by type or by name", () => {
  assert.equal(songMime("x", "audio/mpeg"), "audio/mpeg");
  assert.equal(songMime("x", "audio/mp3"), "audio/mpeg");
  assert.equal(songMime("song.mp3", ""), "audio/mpeg");
  assert.equal(songMime("SONG.MP3", ""), "audio/mpeg", "upper-case extension");
  assert.equal(songMime("x", "audio/mp4"), "audio/mp4");
  assert.equal(songMime("x", "audio/x-m4a"), "audio/mp4");
  assert.equal(songMime("x", "audio/m4a"), "audio/mp4");
  assert.equal(songMime("song.m4a", ""), "audio/mp4");
  assert.equal(songMime("Song.M4A", ""), "audio/mp4");
  assert.equal(songMime("clip.mp4", ""), "audio/mp4");
  assert.equal(songMime("x", "audio/aac"), "audio/aac");
  assert.equal(songMime("song.AAC", ""), "audio/aac");
  assert.equal(songMime("song.wav", "audio/wav"), "");
  assert.equal(songMime("song.ogg", "audio/ogg"), "");
  assert.equal(songMime("notes", ""), "", "a name with no extension and no type");
  assert.equal(songMime("page.html", "text/html"), "");
});

test("a song's name: no folder, no extension, one line, at most 80", () => {
  assert.equal(songName("C:\\music\\Ya leil.mp3"), "Ya leil");
  assert.equal(songName("/home/me/songs/Fairuz - Habaytak.m4a"), "Fairuz - Habaytak");
  assert.equal(songName("no extension"), "no extension");
  assert.equal(songName("two\nlines.mp3"), "two lines");
  assert.equal(songName(`${"x".repeat(200)}.mp3`).length, 80);
  assert.equal(songName(".mp3"), ".mp3", "a file that is only a dot name keeps it");
  assert.equal(songName(""), "Song");
});

test("a card's song is read safely", () => {
  assert.deepEqual(songOf({ song: { clips: [H], name: "Ya leil", secs: 221.44 } }), { clip: H, name: "Ya leil", secs: 221.4 });
  assert.equal(songOf({}), null, "no song");
  assert.equal(songOf({ song: { clips: ["xyz"], name: "a", secs: 3 } }), null, "a bad hash");
  assert.equal(songOf({ song: { clips: [H], name: "a", secs: 0 } }), null, "no length");
  assert.equal(songOf("a string"), null);
  assert.equal(songOf(null), null);
  assert.equal(songOf({ song: "x" }), null);
  assert.equal(must(songOf({ song: { clips: [H], secs: 9 } })).name, "Song", "a song with no name is called Song");
  assert.deepEqual(songField(H, "Ya leil.mp3", 221.44), { clips: [H], name: "Ya leil", secs: 221.4 });
});

/** @template T @param {T | null} v @returns {T} */
function must(v) {
  assert.ok(v);
  return v;
}

test("marks: finite, in range, a tenth of a second, unique, sorted, at most 24", () => {
  assert.deepEqual(cleanMarks("junk"), []);
  assert.deepEqual(cleanMarks([1, "x", null, NaN, Infinity, -2, 3601, 12.34]), [1, 12.3]);
  assert.deepEqual(cleanMarks([5, 5, 5.04, 1]), [1, 5]);
  assert.deepEqual(cleanMarks([30, 10, 20]), [10, 20, 30]);
  assert.equal(cleanMarks(Array.from({ length: 30 }, (_, i) => i)).length, MAX_MARKS);
});

test("the line being sung, including a chorus sung twice", () => {
  const lines = [
    { id: "a", at: [0.5] },
    { id: "chorus", at: [10, 40] },
    { id: "b", at: [20] },
    { id: "c" },
  ];
  assert.equal(lineAt(lines, 0.2), null, "before the first mark");
  assert.equal(lineAt(lines, 5), "a");
  assert.equal(lineAt(lines, 15), "chorus");
  assert.equal(lineAt(lines, 25), "b");
  assert.equal(lineAt(lines, 45), "chorus", "the chorus again");
  assert.equal(lineAt([{ id: "x" }, { id: "y", at: [] }], 50), null, "no marks at all");
});

test("where a tap on a line sends the song", () => {
  assert.equal(jumpFor([10, 40], 0), 10, "forwards to the next time it is sung");
  assert.equal(jumpFor([10, 40], 12), 40);
  assert.equal(jumpFor([10, 40], 10.2), 40, "the time it is being sung now is not a jump");
  assert.equal(jumpFor([10, 40], 50), 10, "wrapping round to the first");
  assert.equal(jumpFor([], 5), null);
  assert.equal(jumpFor(undefined, 5), null);
});

test("where a timed song starts, and the clock", () => {
  assert.equal(songStart([{ at: [12, 40] }, { at: [3.5] }, {}]), 3.5);
  assert.equal(songStart([{}, { at: [] }]), 0);
  assert.equal(clock(0), "0:00");
  assert.equal(clock(59.9), "0:59");
  assert.equal(clock(221.4), "3:41");
  assert.equal(clock(3665), "61:05");
  assert.equal(megabytes(9.4 * 1024 * 1024), "9.4 MB");
});

test("a timed song's line buttons: the line before, this one again, the next (0.845)", () => {
  const marks = [30, 2, 10, 2, 20];
  assert.deepEqual(songStops(marks, -1), { prev: null, again: null, next: 2 }, "before the first line: only Next");
  assert.deepEqual(songStops(marks, 2), { prev: null, again: 2, next: 10 }, "on the first line");
  assert.deepEqual(songStops(marks, 15), { prev: 2, again: 10, next: 20 }, "half way through a line");
  assert.deepEqual(songStops(marks, 19.97), { prev: 10, again: 20, next: 30 }, "a line just jumped to is that line");
  assert.deepEqual(songStops(marks, 40), { prev: 20, again: 30, next: null }, "on the last line");
  const many = Array.from({ length: 40 }, (_, i) => i * 5);
  assert.equal(songStops(many, 196).again, 195, "every line's marks, not cut to one line's 24");
});
