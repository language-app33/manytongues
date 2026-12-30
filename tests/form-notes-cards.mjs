// @ts-check
/* The cards the form-note tests are asked of. */

/** @param {string} id @param {string} ar @param {string} en @param {any} [more] */
const F = (id, ar, en, more = {}) => ({ id, ar, en, lat: "", ...more });
const m = { gender: "masculine", number: "singular" };
const f = { gender: "feminine", number: "singular" };
const pl = { gender: "masculine", number: "plural" };
/** @param {string} id @param {string} category @param {any[]} forms */
const card = (id, category, forms) => ({ id, kind: "word", category, lang: "ar-PS", forms });

export function asItem() {
  const sorry = card("s", "adjective", [F("s", "آسِف", "Sorry", m), F("s1", "آسْفة", "Sorry", f)]);
  const dog = card("d", "noun", [F("d", "كَلْب", "Dog", m), F("d1", "كَلْبة", "Dog", f), F("d2", "كْلاب", "Dogs", pl)]);
  const tired = card("t", "adjective", [F("t", "تَعْبان", "Tired", m), F("t1", "تَعْبانة", "Tired", f), F("t2", "تَعْبانين", "Tired", pl)]);
  const teacher = card("e", "noun", [F("e", "مْعَلِّم", "Teacher", m), F("e1", "مْعَلْمة", "Teacher", f)]);
  const cell = (/** @type {string} */ col, /** @type {string} */ ar, /** @type {string} */ en) => F(`w-${col}`, ar, en, { row: "present", col });
  const write = card("w", "verb", [
    F("w", "", ""), cell("i", "بَكْتُب", "write"), cell("you-m", "بْتِكْتُب", "write"), cell("you-f", "بْتِكْتْبي", "write"),
    cell("he", "بْيِكْتُب", "writes"), cell("she", "بْتِكْتُب", "writes"), cell("you-pl", "بْتِكْتْبوا", "write"),
  ]);
  const girl = card("g", "noun", [F("g", "بِنْت", "Girl", f)]);
  const car = card("c", "noun", [F("c", "سَيّارة", "Car", f)]);
  const fresh = card("n", "adjective", [F("n", "جْديد", "New", m), F("n1", "جْديدة", "New", f)]);
  const name = card("a", "noun", [
    F("a", "اِسِم", "Name", m),
    F("a-m", "اِسْمَك", "Your name", { row: "attached", col: "you-m" }),
    F("a-f", "اِسْمِك", "Your name", { row: "attached", col: "you-f" }),
  ]);
  const all = [sorry, dog, tired, teacher, write, girl, car, fresh, name];
  return { sorry, dog, tired, teacher, write, girl, car, fresh, name, all };
}
