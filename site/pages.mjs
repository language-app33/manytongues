/*
 * The public pages (0.939): the homepage, a page for teachers of each
 * language, the comparisons and About. Put together at build time from
 * site/parts and written to dist/site/, plain HTML with one small script
 * (public/site/site.js). server/index.js says which address serves which.
 *
 * In a part:
 *   [[name]]      filled here, per page
 *   {{ name }}    a value of `values` in site.js, filled here with what a
 *                 first visitor sees and kept current by that script
 *   <if name>, <each name>   shown while true; once per item of a list,
 *                 whose items keep their number for as long as the page is open
 */
import { readFileSync } from "node:fs";

import { filled, fresh, values, NAMES, PLAIN } from "../public/site/site.js";

const partNamed = (/** @type {string} */ name) => readFileSync(new URL(`./parts/${name}.html`, import.meta.url), "utf8");

/** @param {string} name @param {Record<string, string>} [given] */
function part(name, given = {}) {
  return partNamed(name).replace(/\[\[(\w+)\]\]/g, (_, k) => {
    if (!(k in given)) throw new Error(`site/parts/${name}.html wants [[${k}]]`);
    return given[k];
  });
}

const attr = (/** @type {unknown} */ s) => String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
const words = (/** @type {unknown} */ s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");

/** A page's live places marked for site.js, and filled with what `v` says. @param {string} html @param {Record<string, any>} v */
function live(html, v) {
  const at = (/** @type {string} */ path) => path.split(".").reduce((o, k) => o[k], /** @type {any} */ (v));
  return html
    .replace(/<each (\w+)>([\s\S]*?)<\/each>/g, (_, list, one) =>
      at(list).map((/** @type {unknown} */ _o, /** @type {number} */ i) => one.replace(/\bo\.(\w+)/g, `${list}.${i}.$1`)).join(""))
    /* Each <if> holds whole elements, never bare text. */
    .replace(/<if (\w+)>/g, (_, name) => `<div data-if="${name}" style="display: contents"${v[name] ? "" : " hidden"}>`)
    .replace(/<\/if>/g, "</div>")
    .replace(/<[a-z][^>]*\{\{[^>]*>/g, (tag) => {
      /** @type {Record<string, string>} */
      const set = {};
      const out = tag.replace(/ ([\w-]+)="([^"]*\{\{[^"]*)"/g, (_, name, text) => {
        set[name] = text;
        const now = filled(text, v);
        /* A picture that depends on the visitor waits for the script,
           rather than fetching one and then another. */
        return now && name !== "src" ? ` ${name}="${attr(now)}"` : "";
      });
      return out.replace(/>$/, ` data-set="${attr(JSON.stringify(set))}">`);
    })
    .replace(/\{\{ ([\w.]+) \}\}(?![^<]*>)/g, (_, path) => `<span data-text="${path}">${words(at(path))}</span>`);
}

/* Somebody already signed in here, or who opened the app from its icon, or
   followed a sign-in link, gets the app: see src/front-door.ts. Before
   anything is drawn. */
const DOOR = `<script>
(function () {
  var signedIn = false, installed = navigator.standalone === true;
  try { signedIn = !!JSON.parse(localStorage.getItem("arabic-account") || "null"); } catch (e) {}
  try { installed = installed || matchMedia("(display-mode: standalone)").matches; } catch (e) {}
  var sent = location.pathname === "/home"; /* by the app itself, which knows better */
  if (signedIn || (!sent && (installed || location.hash.indexOf("#key=") === 0))) location.replace("/?app" + location.hash);
  else if (sent) history.replaceState(null, "", "/" + location.hash);
})();
</script>
`;

const ALL = Object.values(NAMES).sort();
const SEARCH = `Your students learn what you teach, between lessons: your words, your recordings, on their phones. ${ALL.slice(0, -1).join(", ")} and ${ALL[ALL.length - 1]}. Free.`;

/**
 * @typedef {object} Page
 * @property {string} path   its address
 * @property {string} file   its name in dist/site
 * @property {string} title
 * @property {string} about  what a search shows under it
 * @property {string} [lang] the language it is for
 * @property {string} body
 */

const more = { teach: "/?start=teach" };
const PHOTO = (/** @type {string} */ name) => `A student choosing the meaning of a phrase in ${name} in the app`;

/** @returns {Page} */
function home() {
  const live_ = { coffee: "{{ ntCoffee }}", house: "{{ ntHouse }}", book: "{{ ntBook }}", about: "{{ ntAbout }}" };
  return {
    path: "/", file: "home.html", title: "ManyTongues: practice for your language students", about: SEARCH,
    body: part("hero", {
      ...more, title: "Teach your language.<br>Your material.<br>Your way.",
      sub: "The practice app where your students learn what you teach, between lessons.",
      sub2: "Any dialect or variety, taught the way you speak it.", pic: "{{ heroPic }}", alt: "{{ heroAlt }}",
    }) + part("maker", more) + part("points") + part("no-translation", live_) + part("how") + part("students") + part("languages")
      + part("voice-and-space", { slug: "saras-lessons", space: "Sara's Lessons" }) + part("note", { heading: "Who makes ManyTongues" })
      + part("questions", { bg: "#FFFFFF" }) + part("end", more) + part("footer") + part("pinned", more),
  };
}

/** Arabic, Hebrew and Vietnamese have the app's grammar too; the rest have basic cards (0.937). */
const FULL = ["ar", "he", "vi"];

/** @param {string} id @returns {Page} */
function language(id) {
  const name = NAMES[id], file = name.toLowerCase(), teach = `/?start=teach&lang=${id}`;
  const [coffee, house, book, about] = PLAIN[id];
  const full = FULL.includes(id);
  return {
    path: `/for/${file}`, file: `for-${file}.html`, lang: id, title: `ManyTongues for ${name} teachers`,
    about: `Turn your ${name} lessons into daily practice: your words, your recordings, on your students' phones. Free for teachers and students.`,
    body: part("hero", {
      teach, title: `Turn your ${name} lessons into daily practice`,
      sub: "Your students practice the words from your lessons for a few minutes a day, so they still know them at the next one.",
      sub2: "Your material, your voice, your way of teaching.", pic: `/site/${id}.jpg`, alt: PHOTO(name),
    }) + part("maker", { teach }) + part(`for-${file}`) + (full ? "" : part("ready", { language: name })) + part("points")
      + part("no-translation", { coffee, house, book, about })
      + part("steps", { make: full ? "Type a word, or paste a whole list, a text or a song. Add your own voice." : "Type a word or a sentence, or paste a whole list. Add your own voice." })
      + part("students") + part("voice-and-space", { slug: `saras-${file}`, space: `Sara's ${name}` })
      + part("questions", { bg: "#F4EFE6" }) + part("end", { teach }) + part("footer") + part("pinned", { teach }),
  };
}

/** @returns {Page[]} */
export const pages = () => [
  home(),
  ...Object.keys(NAMES).map(language),
  { path: "/compare/quizlet", file: "compare-quizlet.html", title: "ManyTongues or Quizlet?", about: "What each is good at, for a language teacher.", body: part("quizlet") + part("end", more) + part("footer") },
  { path: "/compare/anki", file: "compare-anki.html", title: "ManyTongues or Anki?", about: "What each is good at, for a language teacher.", body: part("anki") + part("end", more) + part("footer") },
  {
    path: "/about", file: "about.html", title: "About ManyTongues", about: "Made for human teachers teaching human students.",
    body: part("about") + part("note", { heading: "Taleb, who makes it" }).replace(/<br><a href="\/about".*?<\/a>/, "") + part("end", more) + part("footer"),
  },
];

/**
 * The whole document. `%ORIGIN%` is the site's own address, which only the
 * server knows (a shared link's picture has to be named in full).
 * @param {Page} p @param {{ beta?: boolean }} [o] A beta site stays out of searches.
 */
export function render(p, o = {}) {
  const lang = p.lang || "";
  return `<!doctype html>
<html lang="en"${lang ? ` data-teaches="${lang}"` : ""}>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
${p.path === "/" ? DOOR : ""}<title>${p.title}</title>
<meta name="description" content="${attr(p.about)}">
${o.beta ? '<meta name="robots" content="noindex">\n' : ""}<link rel="canonical" href="%ORIGIN%${p.path}">
<meta property="og:site_name" content="ManyTongues">
<meta property="og:type" content="website">
<meta property="og:title" content="${attr(p.title)}">
<meta property="og:description" content="${attr(p.about)}">
<meta property="og:url" content="%ORIGIN%${p.path}">
<meta property="og:image" content="%ORIGIN%/site/link.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#0F2A28">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="preload" href="/site/nunito-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/site/site.css">
<script type="module" src="/site/site.js"></script>
</head>
<body>
${live(p.body, values(fresh(), lang, ""))}</body>
</html>
`;
}
