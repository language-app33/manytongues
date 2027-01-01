// @ts-check
/*
 * Vietnamese *I* and *you* (0.925): a pair of people chosen together, a
 * sentence written once with them left open, a line saying who is meant,
 * one step at a time, and what a learner writes said by themselves.
 */
import { after, test } from "node:test";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import assert from "node:assert/strict";
import path from "node:path";
import { buildOnce } from "./helpers.mjs";
import { LANGUAGES, dimsFor, exOf } from "../src/languages.ts";
import * as P from "../src/people.ts";
import { withTake } from "../src/record-on.ts";
import { eachOnce, slotsOfCard } from "../src/recorded.ts";
import { combosIn, fillForm, fillsOf, refClash, slotTrouble, valuesForTurn } from "../src/variables.ts";
import { reviewPool, sentencesOf } from "../src/review.ts";
import { castFill, castOf, castReport, cleanRoles, filledScene } from "../src/cast.ts";
import { fillersFor, groupPronouns } from "../src/card-facts.ts";
import { offersFor } from "../src/offers.ts";
import { answerTo, questionsFor, readWays, selfOf, wayTitle, wayWords, withWay } from "../src/learn-ways.ts";

const built = await buildOnce(["ArabicTrainer.tsx"]);
const T = await import(path.join(built, "ArabicTrainer.js"));
const { cardToItem } = await import(path.join(await buildOnce(["shared.tsx"]), "shared.js"));
const vi = LANGUAGES.vi;
const ROWS = /** @type {P.PeopleRow[]} */ (vi.people);
const NOW = Date.now();

/** A row's card, as the People screen saves it. @returns {any} */
const cardOf = (/** @type {P.PeopleRow} */ row, extra = {}) => ({
  id: `c-${row.id}`, lang: "vi", kind: "word", category: "pronoun", person: row.id, tags: [], created: 1 + ROWS.indexOf(row),
  forms: [{ id: `c-${row.id}`, ar: row.ar, en: P.peopleEnglish(row), lat: "", lang: "vi", s: {}, ...extra }],
});
const ALL = ROWS.map((r) => cardOf(r));
const row = (/** @type {string} */ id) => /** @type {P.PeopleRow} */ (ROWS.find((r) => r.id === id));
const frame = (ar = "{{person-i}} cảm ơn {{person-you}}", en = "I thank you") => /** @type {any} */ ({
  id: "f", lang: "vi", kind: "sentence", sentence: true, tags: [], created: 100,
  forms: [{ id: "f", ar, en, lat: "", lang: "vi", s: {} }],
});
const settings = { language: "vi" };
const CLEARED = { phase: "review", interval: 30, due: NOW + 9e9, reps: 9, ok: 9, runs: 3, days: 3 };

test("every row's id fits where a card's person is kept, and says what it fills", () => {
  assert.equal(new Set(ROWS.map((r) => r.id)).size, ROWS.length);
  for (const r of ROWS) {
    assert.match(r.id, /^[a-z0-9_-]{1,24}$/);
    assert.ok(P.kindOfRow(r.id), r.id);
  }
  assert.match(P.ownPairId("m", "abcdefgh1234567"), /^[a-z0-9_-]{1,24}$/);
  assert.deepEqual(fillsOf(cardOf(row("pp-pair-em-anh"))), ["person-i", "person-you"]);
  assert.deepEqual(fillsOf(cardOf(row("pp-both-em"))), ["person-he", "person-she"]);
  assert.deepEqual(fillsOf(cardOf(row("pp-us"))), ["person-us"]);
  assert.ok(refClash("person-i", []), "no card may take a blank's name");
});

test("a sentence is written once, its English plainly, and makes one sentence for each pair", () => {
  const f = frame();
  assert.equal(slotTrouble(f.forms[0]), null, "the English needs no blank for the people");
  assert.ok(slotTrouble({ ar: "cảm ơn", en: "I thank {{person-you}}" }), "but the script does");
  const made = sentencesOf(f, f.forms[0], ALL.concat([f]), vi);
  const pairs = ROWS.filter((r) => P.kindOfRow(r.id) === "pair");
  assert.equal(made.combos, pairs.length, "I and you are one choice");
  assert.equal(made.list.length, pairs.length);
  const of = (/** @type {string} */ ar) => made.list.find((s) => s.ar === ar);
  assert.deepEqual(of("Em cảm ơn anh")?.said, ["Said to a man a little older"]);
  assert.deepEqual(of("Chị cảm ơn em")?.said, ["Said by a woman to someone a little younger"]);
  assert.equal(of("Em cảm ơn em"), undefined);
  assert.ok(made.list.every((s) => s.en === "I thank you"));
});

test("the pair stays one pair whichever word comes first, and beside another blank", () => {
  const foods = [1, 2, 3].map((n) => ({ id: `n${n}`, lang: "vi", category: "noun", created: n, forms: [{ id: `n${n}`, ar: `món ${n}`, en: `dish ${n}`, lat: "" }] }));
  const f = frame("{{person-you}} cho {{person-i}} {{noun}}", "you give me {{noun}}");
  const fills = fillersFor(f.forms[0], /** @type {any} */ (ALL.concat(/** @type {any} */ (foods))), vi);
  const slots = ["person-you", "person-i", "noun"];
  const combos = combosIn(slots, fills);
  assert.equal(combos, fills["person-i"].length * 3);
  const seen = new Set();
  for (let t = 0; t < combos; t++) {
    const took = /** @type {any} */ (valuesForTurn(slots, fills, t));
    assert.equal(took["person-i"].id, took["person-you"].id);
    seen.add(`${took["person-i"].id} ${took.noun.id}`);
  }
  assert.equal(seen.size, combos, "every one before any twice");
});

test("he, she and we say who they are", () => {
  const said = (/** @type {string} */ slot, /** @type {string} */ en) => {
    const f = frame(`{{${slot}}} mệt`, en);
    return sentencesOf(f, f.forms[0], ALL, vi).list.map((s) => `${s.ar}: ${(s.said || []).join()}`);
  };
  assert.ok(said("person-he", "He is tired").includes("Anh ấy mệt: He is a little older than you"));
  assert.ok(said("person-she", "She is tired").includes("Em ấy mệt: She is a little younger than you"));
  assert.ok(said("person-he", "He is tired").every((s) => !/chị|bà/i.test(s)));
  assert.deepEqual(said("person-us", "We are tired"), ["Chúng ta mệt: We, and you too"]);
  assert.deepEqual(said("person-we", "We are tired"), ["Chúng tôi mệt: We, but not you"]);
  assert.deepEqual(said("person-they", "They are tired"), ["Họ mệt: "]);
});

test("a pair of the teacher's own says who in the teacher's words", () => {
  const own = { ...cardOf({ id: P.ownPairId("", "abc"), step: 5, ar: "em · thầy", to: "a teacher" }), name: "a teacher" };
  const f = frame();
  assert.deepEqual(sentencesOf(f, f.forms[0], [own], vi).list.map((s) => [s.ar, s.said]), [["Em cảm ơn thầy", ["Said to a teacher"]]]);
  const his = P.peopleRowOf({ category: "pronoun", person: P.ownPairId("m", "abc"), name: "a pupil" }, ROWS);
  assert.equal(P.peopleLine(/** @type {any} */ (his), "person-i"), "Said by a man to a pupil");
});

test("a row switched off is lent nowhere and not listed in the set", () => {
  const off = cardOf(row("pp-pair-em-anh"), { ask: false, lend: false });
  assert.equal(P.isPersonOff(off), true);
  const f = frame();
  assert.equal(sentencesOf(f, f.forms[0], [off], vi).combos, 0);
  const set = /** @type {any} */ (groupPronouns([off, cardOf(row("pp-pair-toi-ban"))])[0]);
  assert.equal(set.name, "People \u00b7 Your own age");
  assert.deepEqual(set.members, ["c-pp-pair-toi-ban"]);
});

test("each group of the people is an entry of its own, in order, and holds every row once", () => {
  const book = { id: "n", lang: "vi", category: "noun", forms: [{ id: "n", ar: "sách", en: "book" }] };
  const listed = /** @type {any[]} */ (groupPronouns([...ALL].reverse().concat([book]), "deck-1"));
  assert.deepEqual(listed.map((x) => x.step || x.id), [1, 2, 3, 4, 5, 6, 7, "n"]);
  assert.equal(new Set(listed.map((x) => x.id)).size, 8);
  assert.deepEqual(listed.slice(0, 7).flatMap((x) => x.members), ALL.map((c) => c.id));
});

test("a pair of the teacher's own stays in the group it was added to, and an older one in the last", () => {
  const at = (/** @type {string} */ id) => P.peopleRowOf({ category: "pronoun", person: id, name: "a teacher" }, ROWS);
  const mine = P.ownPairId("m", "abcdefgh", 2);
  assert.match(mine, /^[a-z0-9_-]{1,24}$/);
  assert.equal(at(mine)?.step, 2);
  assert.equal(at(mine)?.by, "m");
  assert.equal(at(P.ownPairId("", "2bcdefgh", 4))?.step, 4);
  assert.equal(at("pp-pair-x-f-2bcdefgh")?.step, 7);
  /* One that 0.928 numbered among its five groups is still with the same people. */
  assert.deepEqual([1, 2, 3, 4, 5].map((n) => at(`pp-pair-x-m${n}-2bcdefgh`)?.step), [1, 2, 4, 5, 7]);
  assert.equal(at("pp-pair-x-f-2bcdefgh")?.by, "f");
});

test("Who says what? is a pair's, and a pair is asked nothing it cannot answer", () => {
  const on = (/** @type {any} */ card) => offersFor({
    units: [{ unit: { ...card.forms[0], recs: [{ id: "r" }] }, isSub: false }], lang: vi, card, matesFor: () => 9, heardFor: () => 9,
  }).filter((o) => o.ready).map((o) => o.type);
  assert.deepEqual(on(cardOf(row("pp-pair-em-anh"))), ["ar2pick", "whosays"]);
  assert.deepEqual(on(cardOf(row("pp-he-anh"))).sort(), ["ar2pick", "en2ar", "en2pick", "rec2ar"]);
  assert.ok(!on({ id: "n", lang: "vi", category: "noun", forms: [{ id: "n", ar: "sách", en: "book" }] }).includes("whosays"));
  assert.equal(P.peopleScene(row("pp-pair-anh-em"), "m"), "You are talking to someone a little younger.");
  assert.equal(P.peopleScene(row("pp-pair-anh-em"), "f"), "A man is talking to someone a little younger.");
  assert.equal(P.peopleScene(row("pp-pair-anh-em"), ""), "A man is talking to someone a little younger.");
  assert.equal(P.peopleScene(row("pp-pair-me-con"), "m"), "A woman is talking to her child.");
  const child = ROWS.find((r) => r.id === "pp-pair-co-chau");
  assert.ok(child);
  for (let turn = 0; turn < 12; turn++) {
    const set = P.whoTiles(child.ar, ROWS.map((r) => r.ar).filter((a) => a.includes("·")), turn, child.also);
    assert.equal(set.length, 6);
    assert.ok(!set.includes("bác"), "a word that is right for some speakers is never a wrong answer");
  }
  const tiles = P.whoTiles("em · anh", ROWS.map((r) => r.ar).filter((a) => a.includes("·")), 3);
  assert.equal(tiles.length, 6);
  assert.equal(new Set(tiles).size, 6);
  assert.ok(tiles.includes("em") && tiles.includes("anh"));
  assert.ok(exOf("whosays", vi));
});

/* ---- what a learner is dealt ---- */

const types = (/** @type {any[]} */ items) => T.quietUnits(items, settings);

test("a step opens once the one before it is cleared", () => {
  T.installIndexes(ALL, settings);
  const quiet = types(ALL);
  const stepOf = (/** @type {string} */ id) => row(id.slice(2)).step;
  assert.ok([...quiet].every((id) => stepOf(id) > 1));
  assert.equal(quiet.size, ROWS.filter((r) => r.step > 1).length);
  const known = Object.fromEntries(["ar2pick", "whosays", "en2pick", "en2ar", "rec2ar"].map((k) => [k, CLEARED]));
  const next = ROWS.map((r) => cardOf(r, r.step === 1 ? { s: known } : {}));
  T.installIndexes(next, settings);
  assert.deepEqual([...new Set([...types(next)].map((id) => stepOf(id)))].sort(), [3, 4, 5, 6, 7]);
});

test("the pairs are apart from he, she, we and they", () => {
  const names = P.PEOPLE_GROUPS.map((g) => g.name);
  assert.equal(P.lastStep(ROWS), names.length);
  assert.deepEqual(names.filter((_, n) => ROWS.some((r) => r.step === n + 1 && P.kindOfRow(r.id) !== "pair")), ["We and they", "He and she"]);
  assert.ok(ROWS.every((r) => (P.kindOfRow(r.id) === "pair") !== /^(We|He) and/.test(P.peopleStepName(r.step))));
});

test("a group learnt without the earlier ones is asked straight away", () => {
  const second = ALL.filter((c) => row(c.person).step === 2);
  T.installIndexes(second, settings);
  assert.equal(types(second).size, 0);
});

test("a sentence uses only the pairs cleared, and what is written is one's own", () => {
  const known = Object.fromEntries(["ar2pick", "whosays"].map((k) => [k, CLEARED]));
  const some = ["pp-pair-toi-ban", "pp-pair-em-anh", "pp-pair-anh-em", "pp-pair-chi-em"];
  const items = ROWS.map((r) => cardOf(r, some.includes(r.id) ? { s: known } : {}));
  const asked = (/** @type {string} */ type, /** @type {any} */ ways) => {
    const out = new Set();
    for (let ok = 0; ok < 12; ok++) {
      const f = frame();
      f.forms[0].s = { [type]: { ...CLEARED, right: ok, reps: ok } };
      const all = items.concat([f]);
      T.installIndexes(all, { ...settings, ways });
      const cast = T.castQuestion(all, { id: "f", type });
      if (cast) out.add(cast.ar);
    }
    return [...out].sort();
  };
  const everyone = ["Anh cảm ơn em", "Chị cảm ơn em", "Em cảm ơn anh", "Tôi cảm ơn bạn"];
  assert.deepEqual(asked("ar2en", { self: "woman" }), everyone, "read: anybody");
  assert.deepEqual(asked("en2ar", { self: "woman" }), everyone.filter((s) => !s.startsWith("Anh")), "written: hers");
  assert.deepEqual(asked("en2ar", { self: "man" }), everyone.filter((s) => !s.startsWith("Chị")), "written: his");
  assert.deepEqual(asked("en2ar", {}), everyone, "not said: either");
});

test("pairs only met in sentences open a step at a time too", () => {
  const items = ALL.map((c) => ({ ...c, drill: false }));
  const steps = (/** @type {Record<string, number>} */ met) => {
    const out = new Set();
    for (let ok = 0; ok < 20; ok++) {
      const f = frame();
      Object.assign(f.forms[0], { met, s: { ar2en: { ...CLEARED, right: ok, reps: ok } } });
      const all = items.concat([f]);
      T.installIndexes(all, settings);
      const cast = T.castQuestion(all, { id: "f", type: "ar2en" });
      if (cast) out.add(row(String(cast.filled["person-i"]).slice(2)).step);
    }
    return [...out].sort();
  };
  assert.deepEqual(steps({}), [1]);
  assert.deepEqual(steps({ "person-i:c-pp-pair-toi-ban": 1, "person-you:c-pp-pair-toi-ban": 1 }), [1, 2]);
});

/* ---- the question about the learner ---- */

test("only Vietnamese asks which words for I to learn, and says nothing of the words", () => {
  assert.ok(questionsFor([vi]).includes("self"));
  assert.ok(!questionsFor([LANGUAGES["ar-PS"], LANGUAGES["he-IL"]]).includes("self"));
  assert.equal(wayTitle("self", [vi]), "Which words for “I” should you learn?");
  assert.doesNotMatch(JSON.stringify(wayWords("self")), /anh|chị/);
  const ways = withWay({}, "self", "woman");
  assert.equal(answerTo(ways, "self"), "woman");
  assert.equal(selfOf(ways), "f");
  assert.ok(!ways.moved, "no exercise goes away for it");
  assert.equal(readWays({ self: "cat" }).self, undefined);
});

test("Arabic and Hebrew have none of this, and Vietnamese offers the old three forms no more", () => {
  assert.equal(LANGUAGES["ar-PS"].people, undefined);
  assert.equal(LANGUAGES["he-IL"].people, undefined);
  assert.ok(dimsFor(vi, null).every((d) => d.onlyKept));
  /* And an ordinary form is filled as it was. */
  assert.deepEqual(/** @type {any} */ (fillForm({ ar: "اسمي {{name}}", en: "My name is {{name}}" }, { name: { ar: "سارة", en: "Sarah", lat: "" } })).said, undefined);
});

/* ---- in a conversation (0.926) ---- */

const nameOf = (/** @type {string} */ id) => ({
  id, lang: "vi", kind: "word", category: "person", fills: ["person"], drill: false, tags: [], created: 200,
  forms: [{ id, ar: id, en: id, lat: "", lang: "vi", s: {} }],
});
const says = (/** @type {string} */ id, /** @type {number} */ who, /** @type {string} */ ar, /** @type {any} */ roles = undefined) =>
  ({ id, who, ar, en: "x", lat: "", ...(roles ? { roles } : {}) });
/** Every filling of a scene in turn, as the lines read. */
const played = (/** @type {any[]} */ lines, /** @type {any} */ over = {}, /** @type {any[]} */ pool = ALL, /** @type {any} */ gateOf = undefined) => {
  const card = { id: "sc", lang: "vi", lines, ...over };
  const owners = new Map();
  const wiring = {
    card,
    poolOf: (/** @type {any} */ l) => {
      const { values, owner } = reviewPool(l, pool, vi);
      for (const [k, v] of owner) owners.set(k, v);
      return values;
    },
    ownerOf: (/** @type {any} */ v) => owners.get(String(v.id || v.ar)) || null,
    langFor: () => vi,
    gateOf,
  };
  const out = new Map();
  for (let turn = 0; turn < 60; turn++) {
    const took = castFill({ ...wiring, turn });
    if (!took) continue;
    const full = filledScene(card, took).lines;
    out.set(full.map((/** @type {any} */ l) => l.ar).join(" | "), full);
  }
  return { out, report: castReport(wiring) };
};
const TALK = [says("a", 0, "Chào {{person-you}}, {{person-i}} mệt"), says("b", 1, "Chào {{person-you}}"), says("c", 1, "{{person-i}} đói"), says("d", 0, "{{person-you}} đói")];

test("in a conversation the two people say each other's words the other way round", () => {
  const { out, report } = played(TALK);
  const all = [...out.keys()];
  assert.ok(all.includes("Chào chị, em mệt | Chào em | Chị đói | Chị đói"), all.join("\n"));
  assert.ok(all.includes("Chào em, anh mệt | Chào anh | Em đói | Em đói"));
  assert.ok(all.includes("Chào bạn, tôi mệt | Chào tôi | Bạn đói | Bạn đói") === false, "tôi is never called back");
  assert.ok(all.includes("Chào bạn, tôi mệt | Chào bạn | Tôi đói | Bạn đói"), "people of an age say the same words");
  /* Every one of them is a pair the teacher has, answered by one they have. */
  assert.ok(!all.some((t) => /bà|ông|bác/i.test(t)), "a pair with no answer written is not drawn");
  assert.equal(report.members.length, 1, "I and you are one choice");
  assert.equal(report.members[0].words, all.length);
  /* Each line says who it is said to from the side of whoever says it. */
  const two = out.get("Chào chị, em mệt | Chào em | Chị đói | Chị đói");
  assert.deepEqual(two[0].said, ["Said to a woman a little older"]);
  assert.deepEqual(two[1].said, ["Said by a woman to someone a little younger"]);
});

test("nobody answers in a text or where one person does all the talking", () => {
  const text = [...played([says("a", 0, "{{person-i}} đói"), says("b", 1, "{{person-i}} chào {{person-you}}")], { sceneKind: "text" }).out.keys()];
  assert.ok(text.includes("Cháu đói | Cháu chào bà"), text.join("\n"));
  assert.ok(text.every((t) => { const [one, two] = t.split(" | "); return one.split(" ")[0] === two.split(" ")[0]; }));
  assert.ok([...played([says("a", 0, "{{person-i}} chào {{person-you}}"), says("b", 1, "Chào")]).out.keys()].includes("Cháu chào bà | Chào"));
});

test("a pair whose answer is switched off or missing is not drawn, and a scene with none says so", () => {
  const some = ALL.filter((c) => ["pp-pair-em-anh", "pp-pair-anh-em", "pp-pair-em-chi"].includes(c.person));
  assert.deepEqual([...played(TALK, {}, some).out.keys()].sort(), ["Chào anh, em mệt | Chào em | Anh đói | Anh đói", "Chào em, anh mệt | Chào anh | Em đói | Em đói"]);
  const alone = played(TALK, {}, some.slice(0, 1));
  assert.equal(alone.out.size, 0);
  assert.equal(alone.report.members[0].words, 0);
});

test("the two names are two people, and a name the teacher struck for a speaker is not said", () => {
  const lines = [says("a", 0, "{{person-i}} tên là {{person}}"), says("b", 1, "{{person-i}} tên là {{person}}", { person: "person~2" })];
  const pool = ALL.filter((c) => /pp-pair-(em-anh|anh-em)$/.test(c.person)).concat(/** @type {any} */ ([nameOf("Lan"), nameOf("Nam"), nameOf("Mai")]));
  /* Struck on the teacher's own list, by the fingerprint it gives. */
  const list = lines.flatMap((l) => sentencesOf({ lang: "vi", lines }, l, pool, vi).list);
  const wrong = (/** @type {any} */ x) => /Anh tên là (Lan|Mai)/.test(String(x.ar));
  const no = list.filter(wrong).map((x) => x.key);
  const ok = list.filter((x) => !wrong(x)).map((x) => x.key);
  assert.ok(no.length > 0);
  const all = [...played(lines, {}, pool, () => ({ ok, no })).out.keys()];
  assert.ok(all.length > 0);
  assert.ok(all.every((t) => !/Anh tên là (Lan|Mai)/.test(t)), all.join("\n"));
});

test("a role kept on I or you from before says nothing, and is not kept", () => {
  const line = says("b", 1, "{{person-i}} đói", { "person-i": "person-i~2" });
  assert.equal(cleanRoles(line), undefined);
  assert.equal(castOf({ lines: [says("a", 0, "{{person-you}} đói"), line] }).length, 1);
});

/* ---- each word recorded on its own (0.961) ---- */
const [HA, HB, HC] = ["a", "b", "c"].map((x) => x.repeat(64));

test("a pair is its two words to record, and a word is asked for once however many pairs have it", () => {
  const two = [cardOf(row("pp-pair-em-anh")), cardOf(row("pp-pair-em-chi"))];
  const slots = two.flatMap((c) => slotsOfCard(c));
  assert.deepEqual(slots.map((s) => [s.ar, s.word]), [["em", "i"], ["anh", "you"], ["em", "i"], ["chị", "you"]]);
  assert.deepEqual(eachOnce(slots).map((s) => s.ar), ["em", "anh", "chị"]);
  const next = /** @type {any} */ (withTake(two[0], slots[0], { hash: HA, who: "Linh" }));
  assert.deepEqual(next.forms[0].wordClips.i.clips, [HA]);
  assert.deepEqual(next.forms[0].voices, { [HA]: "Linh" });
  assert.equal(next.forms[0].clips, undefined, "not as a recording of the pair");
  const again = /** @type {any} */ (withTake(next, slots[0], { hash: HB, over: HA }));
  assert.deepEqual([again.forms[0].wordClips.i.clips, again.forms[0].voices], [[HB], undefined]);
  assert.equal(slotsOfCard(/** @type {any} */ ({ id: "n", lang: "vi", category: "noun", forms: [{ ar: "a · b" }] })).length, 1, "only a pair of people");
});

test("a student hears the words one after the other once both are recorded, and the old recording until then", () => {
  const made = (/** @type {any} */ extra) => cardToItem({ ...cardOf(row("pp-pair-em-anh"), extra), decks: [] }, "Unit 1", "c", "d", () => ({})).forms[0];
  const ids = (/** @type {any} */ f) => f.recs.map((/** @type {any} */ r) => r.id);
  const half = made({ clips: [HC], wordClips: { i: { clips: [HA] } } });
  assert.deepEqual([ids(half), half.recSeq], [[HC], undefined]);
  const both = made({ clips: [HC], wordClips: { i: { clips: [HA] }, you: { slowClips: [HB] } } });
  assert.deepEqual([ids(both), both.recSeq], [[HA, HB], [[HA], [HB]]]);
});

test("on the server: a word recorded from a list is on every pair that has it", async () => {
  const dir = await mkdtemp(path.join(tmpdir(), "manytongues-pairs-"));
  process.env.DATA_DIR = dir;
  process.env.ADMIN_KEY = "pairs-admin";
  const { createApp } = await import("../server/index.js");
  const server = createApp();
  await new Promise((r) => server.listen(0, "127.0.0.1", () => r(undefined)));
  after(async () => { await new Promise((r) => server.close(() => r(undefined))); await rm(dir, { recursive: true, force: true }); });
  const { port } = /** @type {import("node:net").AddressInfo} */ (server.address());
  const api = async (/** @type {string} */ action, /** @type {string} */ key, /** @type {any} */ body = {}) =>
    (await fetch(`http://127.0.0.1:${port}/api/courses?action=${action}`, { method: "POST", headers: { "content-type": "application/json", ...(key ? { "x-key": key } : {}) }, body: JSON.stringify(body) })).json();
  const key = (await api("signup", "", { displayName: "Owner" })).key;
  await api("claim-admin", key, { adminKey: "pairs-admin" });
  const save = async (/** @type {string} */ person, /** @type {any} */ extra = {}) =>
    (await api("save-card", key, { card: { lang: "vi", category: "pronoun", person, forms: [{ ar: row(person).ar, en: "I and you", lat: "", ...extra }] }, decks: [] })).card;
  const one = await save("pp-pair-em-anh");
  await save("pp-pair-em-chi");
  const swapped = await save("pp-pair-anh-em", { ask: false, lend: false });
  await save("pp-pair-chau-ong");
  const r = await api("record-card", key, { cardId: one.id, slot: slotsOfCard(one)[0], take: { hash: HA, who: "Linh" } });
  assert.deepEqual(r.card.forms[0].wordClips.i.clips, [HA]);
  assert.equal(r.also.length, 2, "em · chị, and anh · em though it is switched off");
  assert.deepEqual(r.also.find((/** @type {any} */ c) => c.id === swapped.id).forms[0].wordClips.you.clips, [HA]);
  /* Saved by hand, its names kept and nothing odd let in. */
  const kept = await save("pp-pair-con-me", { wordClips: { i: { clips: [HB, "nope"] }, you: {} }, voices: { [HB]: "Linh", [HC]: "x" } });
  assert.deepEqual([kept.forms[0].wordClips.i.clips, kept.forms[0].voices], [[HB], { [HB]: "Linh" }]);
});
