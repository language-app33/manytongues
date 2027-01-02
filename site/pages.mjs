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

import { CHECKED, LESSONS } from "./lessons.mjs";
import { filled, fresh, values, NAMES } from "../public/site/site.js";

/**
 * The site's one official address (0.942), named on every page whichever
 * address it was opened at, so that copies of it (the host's own address,
 * beta) don't compete with it in a search. With www (0.945): the live app
 * answers there, and people are signed in there. The name without www only
 * forwards, and dropped everything after the first slash.
 */
export const OFFICIAL = "https://www.manytongues.co";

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
   anything is drawn. Where the app has its own address (0.972, data-app),
   nobody is signed in here, and an account left from before doesn't count. */
const DOOR = `<script>
(function () {
  var signedIn = false, installed = navigator.standalone === true;
  try { signedIn = !!JSON.parse(localStorage.getItem("arabic-account") || "null"); } catch (e) {}
  try { installed = installed || matchMedia("(display-mode: standalone)").matches; } catch (e) {}
  var app = document.documentElement.getAttribute("data-app");
  var sent = location.pathname === "/home"; /* by the app itself, which knows better */
  if (app) {
    if (installed || location.hash.indexOf("#key=") === 0) location.replace(app + "/" + location.hash);
    signedIn = installed = false;
  }
  if (signedIn || (!app && !sent && (installed || location.hash.indexOf("#key=") === 0))) location.replace("/?app" + location.hash);
  else if (sent) history.replaceState(null, "", "/" + location.hash);
})();
</script>
`;

const ALL = Object.values(NAMES).sort();
const SEARCH = `Your students learn what you teach, between lessons: your words, your recordings, on any device. ${ALL.slice(0, -1).join(", ")} and ${ALL[ALL.length - 1]}. Free.`;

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

/** The card maker; `voiced` is what stands under each listening exercise once there is a recording. @param {Record<string, string>} given */
const maker = (given) => part("maker", { ...given, voiced: part("voiced") });

/** A question that opens with a tap, as in site/parts/questions.html. @param {string} q @param {string} a */
const ask = (q, a) => `<details class="ask"><summary><h3 style="margin: 0; flex: 1; font-size: 22px; line-height: 1.22; font-weight: 900">${words(q)}</h3><svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#1F7A55" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg></summary><p style="margin: 0; padding-bottom: 20px; font-size: 18px; line-height: 1.5; max-width: 40em; text-wrap: pretty">${words(a)}</p></details>`;

/** @returns {Page} */
function home() {
  return {
    path: "/", file: "home.html", title: "Free practice app for language teachers | ManyTongues", about: SEARCH,
    body: part("hero", {
      ...more, title: "Teach your language.<br>Your material.<br>Your way.",
      sub: "The practice app where your students learn what you teach, between lessons.",
      more: "", card: part("hero-card"), pic: "/site/pictures.jpg", alt: "The exercise a student gets from it: listen, then choose the picture",
    }) + maker(more) + part("points") + part("voice") + part("how") + part("quick", more) + part("students") + part("languages")
      + part("space", { slug: "saras-lessons", space: "Sara's Lessons" }) + part("note", { heading: "How ManyTongues started" })
      + part("questions", { bg: "#FFFFFF" }) + part("end", more) + part("footer") + part("pinned", more),
  };
}

/** Arabic, Hebrew and Vietnamese have the app's grammar too; the rest have basic cards (0.937). */
const FULL = ["ar", "he", "vi"];

/** What only this language's page says: see site/lessons.mjs. @param {string} id */
function lesson(id) {
  const { scene, about, phrases, asked } = LESSONS[id];
  return part("lesson", {
    language: NAMES[id], scene, about,
    phrases: phrases.map(([said, means], i) => `<div style="padding: 14px 0${i ? "; border-top: 2px solid #D5DEDC" : ""}"><dt lang="${id}" dir="auto" style="text-align: left; font-family: Nunito, 'Noto Naskh Arabic', 'Noto Sans Hebrew', sans-serif; font-size: 22px; line-height: 1.5; font-weight: 800">${words(said)}</dt><dd style="margin: 0; font-size: 17px; line-height: 1.4">${words(means)}</dd></div>`).join(""),
    asked: asked.map(([q, a]) => ask(q, a)).join(""),
  });
}

/** @param {string} id @param {boolean} beta @returns {Page} */
function language(id, beta) {
  const name = NAMES[id], file = name.toLowerCase(), teach = `/?start=teach&lang=${id}`;
  const full = FULL.includes(id);
  return {
    path: `/for/${file}`, file: `for-${file}.html`, lang: id, title: `Free ${name} practice app for your students | ManyTongues`,
    about: `Turn your ${name} lessons into daily practice: your words, your recordings, on any device. Free for teachers and students.`,
    body: part("hero", {
      teach, title: `Turn your ${name} lessons into daily practice`,
      sub: "Your students practice the words from your lessons for a few minutes a day, so they still know them at the next one.",
      more: '<p style="margin: 0; font-size: 17px; line-height: 1.5; max-width: 40em; text-wrap: pretty; color: #C9D8D5">Your material, your voice, your way of teaching.</p>',
      card: "", pic: `/site/${id}.jpg`, alt: PHOTO(name),
    }) + maker({ teach }) + part(`for-${file}`) + (full ? "" : part("ready", { language: name }))
      + (beta || CHECKED.includes(id) ? lesson(id) : "") + part("points") + part("voice")
      + part("steps", { make: full ? "Type a word, or paste a whole list, a text or a song. Add your own voice." : "Type a word or a sentence, or paste a whole list. Add your own voice." })
      + part("quick", { teach }) + part("students") + part("space", { slug: `saras-${file}`, space: `Sara's ${name}` })
      + part("questions", { bg: "#F4EFE6" }) + part("end", { teach }) + part("footer") + part("pinned", { teach }),
  };
}

/** @param {{ beta?: boolean }} [o] Beta also shows what no speaker has checked yet. @returns {Page[]} */
export const pages = (o = {}) => [
  home(),
  ...Object.keys(NAMES).map((id) => language(id, !!o.beta)),
  { path: "/compare/quizlet", file: "compare-quizlet.html", title: "ManyTongues or Quizlet?", about: "What each is good at, for a language teacher.", body: part("quizlet") + part("end", more) + part("footer") },
  { path: "/compare/anki", file: "compare-anki.html", title: "ManyTongues or Anki?", about: "What each is good at, for a language teacher.", body: part("anki") + part("end", more) + part("footer") },
  {
    path: "/about", file: "about.html", title: "About ManyTongues", about: "Made for human teachers teaching human students. AI doesn't teach your students here. You do.",
    body: part("about") + part("note", { heading: "How it started" }).replace(/<br><a href="\/about".*?<\/a>/, "") + part("end", more) + part("footer"),
  },
];

/** What the app is, in the form search engines read facts in (schema.org). @param {Page} p */
function facts(p) {
  const maker = { "@type": "Organization", name: "ManyTongues", url: `${OFFICIAL}/`, logo: `${OFFICIAL}/icon-512.png`, email: "ManyTongues@proton.me" };
  const teaches = p.lang ? [NAMES[p.lang]] : ALL;
  const app = {
    "@type": "WebApplication", name: "ManyTongues", url: OFFICIAL + p.path, description: p.about, image: `${OFFICIAL}/site/link.png`,
    applicationCategory: "EducationalApplication", operatingSystem: "Any, in a web browser", inLanguage: "en",
    audience: { "@type": "EducationalAudience", educationalRole: "teacher" }, about: teaches.map((name) => ({ "@type": "Language", name })),
    isAccessibleForFree: true, offers: { "@type": "Offer", price: "0", priceCurrency: "USD" }, publisher: maker,
  };
  const site = { "@type": "WebSite", name: "ManyTongues", url: `${OFFICIAL}/`, publisher: maker };
  const graph = p.path === "/" ? [site, app] : p.lang ? [app] : [];
  return graph.length ? `<script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@graph": graph }).replace(/</g, "\\u003c")}</script>\n` : "";
}

/** The pages outside the app that are not made here: public/help.html and the rest. */
const WRITTEN = ["/help", "/privacy", "/terms"];

/** Those pages with the same footer as the rest. They hold `<!--footer-->` where it goes. */
export const written = () => WRITTEN.map((at) => {
  const file = `${at.slice(1)}.html`;
  return { file, html: readFileSync(new URL(`../public/${file}`, import.meta.url), "utf8").replace("<!--footer-->", () => part("footer").trim()) };
});

/** Every public page, listed for search engines. */
export const sitemap = () => `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${[...pages().map((p) => p.path), ...WRITTEN].map((at) => `<url><loc>${OFFICIAL}${at}</loc></url>`).join("\n")}
</urlset>
`;

/**
 * What a visiting robot may read: everything but the app's own data, AI
 * companies' robots included, for searching and for training (the owner's
 * choice, January 2027). Beta is not closed here: a robot has to read a page
 * to be told to leave it out.
 * @param {{ beta?: boolean }} [o]
 */
export const robots = (o = {}) => `User-agent: *\nAllow: /\nDisallow: /api/\n${o.beta ? "" : `\nSitemap: ${OFFICIAL}/sitemap.xml\n`}`;

/** What an address that leads nowhere says. */
export const notFound = () => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Page not found – ManyTongues</title>
<link rel="icon" href="/favicon.svg">
<link rel="stylesheet" href="/page.css">
</head>
<body>
<main>
<h1>Page not found</h1>
<p>Nothing is at this address. Check it for a typing mistake, or start from the homepage.</p>
<p><a href="/">Open ManyTongues</a> · <a href="/help">Help</a></p>
</main>
</body>
</html>
`;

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
${o.beta ? '<meta name="robots" content="noindex">\n' : ""}<link rel="canonical" href="${OFFICIAL}${p.path}">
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
${facts(p)}</head>
<body>
${live(p.body, values(fresh(), lang, ""))}</body>
</html>
`;
}
