/*
 * The public pages' own script (0.939): the card a visitor makes on the
 * page and the exercises it turns into, and the visitor's own language in
 * the examples. Nothing here is sent anywhere. The card, and a recording,
 * are kept on the device when "Start teaching" is pressed, for
 * src/first-card.ts to put in the new space; a picture is not kept at all.
 *
 * `values` is pure and runs at build time too (site/pages.mjs), so a page
 * reads right before this file has arrived. The page says where each value
 * goes: data-text, data-if, data-set (attributes), data-click, data-input
 * and data-change.
 */

/** @typedef {"ar" | "fr" | "de" | "he" | "it" | "pt" | "es" | "vi"} Lang */

/** The languages taught, by the id a browser gives them. @type {Record<string, string>} */
export const NAMES = { ar: "Arabic", fr: "French", de: "German", he: "Hebrew", it: "Italian", pt: "Portuguese", es: "Spanish", vi: "Vietnamese" };

/** Five phrases in each: see you tomorrow, and the four in ENGLISH. @type {Record<string, string[]>} */
const PHRASES = {
  ar: ["بشوفك بكرا", "كيف حالك؟", "صباح الخير", "ما في مشكلة", "تصبح على خير"],
  he: ["נתראה מחר", "מה שלומך?", "בוקר טוב", "אין בעיה", "לילה טוב"],
  vi: ["Hẹn gặp lại ngày mai", "Bạn khỏe không?", "Chào buổi sáng", "Không sao", "Chúc ngủ ngon"],
  fr: ["À demain", "Comment ça va ?", "Bonjour", "Pas de problème", "Bonne nuit"],
  de: ["Bis morgen", "Wie geht's?", "Guten Morgen", "Kein Problem", "Gute Nacht"],
  it: ["Ci vediamo domani", "Come stai?", "Buongiorno", "Nessun problema", "Buonanotte"],
  pt: ["Até amanhã", "Tudo bem?", "Bom dia", "Sem problema", "Boa noite"],
  es: ["Nos vemos mañana", "¿Cómo estás?", "Buenos días", "No hay problema", "Buenas noches"],
};
const MEANT = "See you tomorrow";
const ENGLISH = ["", "How are you?", "Good morning", "No problem", "Good night"];

/**
 * What the homepage says of each: a heading and a line on how it is written
 * or heard. Only Arabic's, Hebrew's and Vietnamese's own pages speak of their
 * grammar: on the homepage the eight are equals.
 * @type {Record<string, [string, string]>}
 */
const ABOUT = {
  ar: ["Your Arabic, vowel marks and all", "Write it with vowel marks, and each student sees them only when they're wanted. The same goes for Latin letters."],
  fr: ["Your French, accents and all", "A student who writes “eleve” for “élève” is right, and sees where the accents go."],
  de: ["Your German, umlauts and all", "“Schon” isn't “schön”. Students without a German keyboard can tap the letters on the screen."],
  he: ["Your Hebrew, vowel marks and all", "Write it with vowel marks, and they show only when they're wanted."],
  it: ["Your Italian, accents and all", "A student who writes “citta” for “città” is right, and sees where the accent goes."],
  pt: ["Your Portuguese, accents and all", "A student who writes “pao” for “pão” is right, and sees where the accent goes."],
  es: ["Your Spanish, accents and all", "A student who writes “corazon” for “corazón” is right, and sees where the accent goes."],
  vi: ["Your Vietnamese, tones and all", "Students train their ear on the tones, in the voice you record."],
};

/** House, book, sun and bread, for a card that is one word. @type {Record<string, string[]>} */
const WORDS = {
  ar: ["بيت", "كتاب", "شمس", "خبز"], he: ["בית", "ספר", "שמש", "לחם"], vi: ["nhà", "sách", "mặt trời", "bánh mì"],
  fr: ["maison", "livre", "soleil", "pain"], de: ["Haus", "Buch", "Sonne", "Brot"], it: ["casa", "libro", "sole", "pane"],
  pt: ["casa", "livro", "sol", "pão"], es: ["casa", "libro", "sol", "pan"],
};
const ENGLISH_WORDS = ["House", "Book", "Sun", "Bread"];

/* The pictures the visitor's own stands among. */
const drawn = (/** @type {string} */ d) => "data:image/svg+xml," + encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 48 48" fill="none" stroke="#0F2A28" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`,
);
const PICTURES = [
  ["House", drawn('<path d="M11 21v20h26V21" fill="#7FD1C7"/><path d="M6 24L24 8l18 16"/><path d="M20 41V29h8v12" fill="#FFFFFF"/>')],
  ["Book", drawn('<path d="M24 13c-4-3-10-4-17-3v26c7-1 13 0 17 3 4-3 10-4 17-3V10c-7-1-13 0-17 3z" fill="#E6E1F5"/><path d="M24 13v26"/>')],
  ["Sun", drawn('<circle cx="24" cy="24" r="9" fill="#F7C548"/><path d="M24 5v5M24 38v5M5 24h5M38 24h5M10.5 10.5l3.5 3.5M34 34l3.5 3.5M37.5 10.500L34 14M14 34l-3.5 3.5"/>')],
  ["Coffee", drawn('<path d="M9 19h25v11a9 9 0 0 1-9 9h-7a9 9 0 0 1-9-9z" fill="#FF7A59"/><path d="M34 22h2.500a5 5 0 0 1 0 10H34M15 13c-2-3 2-4 0-7M22 13c-2-3 2-4 0-7M29 13c-2-3 2-4 0-7"/>')],
];

/** The first of a browser's languages that is taught, or "". @param {readonly string[]} list */
export function visitorLang(list) {
  for (const one of list) {
    const c = String(one || "").toLowerCase().split("-")[0].replace("iw", "he");
    if (NAMES[c]) return c;
  }
  return "";
}

const norm = (/** @type {string} */ t) => t.normalize("NFC").replace(/[\u064B-\u0652\u0591-\u05C7]/g, "").replace(/[.,!?¿¡؟،…]/g, "").replace(/\s+/g, " ").trim().toLowerCase();
/* Accents left off are forgiven, as in the app; ä, ö, ü and ñ are letters. */
const bare = (/** @type {string} */ t) => norm(t).replace(/[^äöüñ]/g, (c) => c.normalize("NFD").replace(/[\u0300-\u036f]/g, ""));
const same = (/** @type {string} */ v, /** @type {string} */ w) => norm(v) === norm(w) || norm(v) === bare(w);

/** Which language the words look to be in, or `other`. @param {string} word @param {string} other */
function looksLike(word, other) {
  if (/[\u0600-\u06FF]/.test(word)) return "ar";
  if (/[\u0590-\u05FF]/.test(word)) return "he";
  if (/[ăđơưảạắằẳẵặấầẩẫậẻẽẹếềểễệỉĩịỏọốồổỗộớờởỡợủũụứừửữựỳỷỹỵ]/i.test(word)) return "vi";
  if (/[ñ¿¡]/i.test(word)) return "es";
  if (/[äß]/i.test(word)) return "de";
  return other;
}

/**
 * What the visitor has done so far. Until they write a word or what it
 * means, the exercises are made from an example; `a` holds their answers,
 * by exercise; `teach` is the language they chose to see, or "".
 * @typedef {{ word: string, mean: string, rec: boolean, busy: boolean, silent: boolean, pic: string, badPic: boolean, teach: string, a: Record<string, any> }} State
 */
/** @returns {State} */
export const fresh = () => ({ word: "", mean: "", rec: false, busy: false, silent: false, pic: "", badPic: false, teach: "", a: {} });

const GOOD = "#1F7A55", BAD = "#B3402A";
const tint = (/** @type {string} */ st) =>
  st === "ok" ? { line: GOOD, fill: "#E1F1E9" } : st === "no" ? { line: BAD, fill: "#FBE9E4" } : st === "on" ? { line: "#0F2A28", fill: "#DCEBE8" } : { line: "#C3CCDC", fill: "#FFFFFF" };
const say = (/** @type {string} */ st) =>
  st === "ok" ? { say: "Correct", color: GOOD } : st === "no" ? { say: "Not this one. Try again", color: BAD } : { say: "", color: GOOD };
const size = (/** @type {string} */ t, /** @type {number} */ big) => `${t.length > 17 ? 23 : t.length > 9 ? 25 : big}px`;

/** The answer to each exercise answered by typing: the meaning, or the word. */
const TYPED = { t2: "mean", t6: "mean", t5: "word", t7: "word", t10: "word" };

/**
 * Everything the page shows, from what the visitor has done.
 * @param {State} s
 * @param {string} pageLang  The language the page is about; "" on the homepage.
 * @param {string} seen      The visitor's own, where it is taught.
 * @returns {Record<string, any>}
 */
export function values(s, pageLang, seen) {
  const start = pageLang || seen || "it";
  const wrote = !!(s.word.trim() || s.mean.trim()), made = !!(s.word.trim() && s.mean.trim());
  const voiced = s.rec && !s.silent;
  const word = wrote ? s.word.trim() : PHRASES[start][0], mean = wrote ? s.mean.trim() : MEANT, a = s.a;
  const id = word === PHRASES[start][0] ? start : looksLike(word, pageLang || seen);
  const W = word || "Your phrase", M = mean || "Its meaning";
  const phrase = word.split(/\s+/).length > (id === "vi" ? 2 : 1);
  const around = !id ? [["Your next word", "House"], ["Another word", "Book"], ["One more word", "Sun"], ["The word after", "Bread"]]
    : phrase ? PHRASES[id].map((t, i) => [t, ENGLISH[i]]).slice(1)
      : WORDS[id].map((t, i) => [t, ENGLISH_WORDS[i]]);
  const [x, y] = around.filter((o) => norm(o[0]) !== norm(word) && norm(o[1]) !== norm(mean));

  const teach = s.teach || pageLang || seen || "fr";
  /** @type {Record<string, string>} */
  const right = { c1: M, c4: W, c8: W, c9: W, c11: "Your picture" };
  const choose = (/** @type {string} */ k, /** @type {string[]} */ list) => list.map((t) => ({ t, k, ...tint(a[k] === t ? (t === right[k] ? "ok" : "no") : "") }));
  const chosen = (/** @type {string} */ k) => say(a[k] === undefined ? "" : a[k] === right[k] ? "ok" : "no");
  const three = PICTURES.filter((o) => norm(o[0]) !== norm(mean)).slice(0, 3);
  const four = [["Picture 1", three[0][1]], ["Picture 2", three[1][1]], ["Your picture", s.pic], ["Picture 3", three[2][1]]];
  const pairs = [x, [W, M], y], done = a.done || [], sel = a.sel;
  const tile = (/** @type {number} */ side) => (/** @type {number} */ i) => ({
    t: pairs[i][side], k: `pair:${side}:${i}`, ...tint(done.includes(i) ? "ok" : sel && sel.side === side && sel.i === i ? "on" : ""),
  });
  /** @type {Record<string, any>} */
  const out = {
    word: s.word, mean: s.mean, made, shown: W, shownM: M, shownSize: size(W, 36), shownMSize: size(M, 30), lang: NAMES[id] || "your language", id,
    cardWord: WORDS[pageLang || seen || "es"][3],
    stepPic: `/site/${seen === "vi" ? "pt" : "vi"}.jpg`,
    teaches: NAMES[teach],
    langs: Object.keys(NAMES).map((k) => ({ id: k, name: NAMES[k], on: String(k === teach), ...(k === teach ? { line: "#F7C548", fill: "#F7C548", ink: "#0F2A28" } : { line: "#6E8F8A", fill: "transparent", ink: "#FFFFFF" }) })),
    langName: NAMES[teach], langHead: ABOUT[teach][0], langLine: ABOUT[teach][1], langTo: `/for/${NAMES[teach].toLowerCase()}`,
    langPic: `/site/${teach}.jpg`, langAlt: `A student choosing the meaning of a phrase in ${NAMES[teach]} in the app`,
    ready: made ? "Your first course is ready, with the card you made here already in it." : "Your first course is ready. Make a card on this page, and it'll be waiting there.",
    rec: s.rec, noRec: !s.rec, recFill: s.busy ? "#FFE3DB" : "#FFFFFF", recDot: s.busy ? "2px" : "50%",
    /* A recording that is done says so, and only then is recording it again offered, quietly. */
    voiced: voiced && !s.busy, unvoiced: !voiced || s.busy, again: voiced && s.busy,
    recTitle: s.busy ? "Recording. Tap to stop" : "Record yourself saying it",
    recNote: s.silent ? "No microphone here, so these stay silent" : "For the listening exercises",
    recSaid: s.busy ? "Recording" : voiced ? "Your voice is recorded. It's in the listening exercises." : "",
    pic: !!s.pic, noPic: !s.pic, picUrl: s.pic, picTitle: s.pic ? "Change the picture" : "Add a picture",
    picNote: s.badPic ? "That one didn't open. Try another" : "Stays in your browser",
    both: s.rec && !!s.pic, notBoth: !(s.rec && s.pic), picNext: s.rec && !s.pic, bothNote: s.pic ? "to get this exercise" : "then add a picture",
    keepTitle: made ? "Keep this card and make more" : "Now make your own",
    waiting: `This card will already be in your account${s.pic ? ", without the picture" : ""}.`,
    c1: choose("c1", [x[1], M, y[1]]), c4: choose("c4", [y[0], W, x[0]]), c8: choose("c8", [x[0], y[0], W]), c9: choose("c9", [W, x[0], y[0]]),
    c11: choose("c11", four.map((o) => o[0])).map((o, i) => ({ ...o, src: four[i][1] })),
    f1: chosen("c1"), f4: chosen("c4"), f8: chosen("c8"), f9: chosen("c9"), f11: chosen("c11"),
    pl: [0, 1, 2].map(tile(0)), pr: [1, 2, 0].map(tile(1)), f3: say(done.length === 3 ? "ok" : a.miss ? "no" : ""),
  };
  for (const k of Object.keys(TYPED)) {
    out[k] = { v: (a[k] || {}).v || "" };
    out[k.replace("t", "f")] = say((a[k] || {}).st);
  }
  return out;
}

/** The state after a choice or a tile is tapped, or a typed answer checked. @param {State} s @param {string} k @param {Record<string, any>} v @param {string} [given] @returns {State} */
export function answered(s, k, v, given) {
  const put = (/** @type {Record<string, any>} */ more) => ({ ...s, a: { ...s.a, ...more } });
  if (k in TYPED) {
    const said = (s.a[k] || {}).v || "";
    const want = TYPED[/** @type {keyof typeof TYPED} */ (k)] === "mean" ? v.shownM : v.shown;
    return said.trim() ? put({ [k]: { v: said, st: same(said, want) ? "ok" : "no" } }) : s;
  }
  if (!k.startsWith("pair:")) return put({ [k]: given });
  const [side, i] = k.split(":").slice(1).map(Number);
  const { sel, done = [] } = s.a;
  if (done.includes(i)) return s;
  if (!sel || sel.side === side) return put({ sel: { side, i }, miss: false });
  return put({ sel: null, miss: sel.i !== i, done: sel.i === i ? [...done, i] : done });
}

/* `c1.0.t` in the values. */
const at = (/** @type {Record<string, any>} */ v, /** @type {string} */ path) => path.split(".").reduce((/** @type {any} */ o, k) => (o === undefined || o === null ? "" : o[k]), v);
/** Text with its `{{ names }}` filled. @param {string} text @param {Record<string, any>} v */
export const filled = (text, v) => text.replace(/\{\{ ([\w.]+) \}\}/g, (_, path) => String(at(v, path)));

/** Where src/first-card.ts looks for the card. */
const KEPT = "manytongues:first-card";
/* What the server takes for one recording, with some to spare. */
const MOST = 1000 * 1000;
/* And what every browser takes in an address: Firefox stops at a million. */
const MOST_IN_LINK = 900 * 1000;

function run() {
  const pageLang = document.documentElement.dataset.teaches || "";
  const seen = pageLang ? "" : visitorLang(navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language]);
  let s = fresh();
  let v = values(s, pageLang, seen);
  /** @type {MediaRecorder | null} */
  let recorder = null;
  let voice = "";
  /** @type {Element | null} */
  let pressed = null;
  const player = new Audio();
  const hear = () => {
    if (!voice) return;
    player.src = voice;
    /* A phone may refuse to play what nobody has just tapped. */
    player.play().catch(() => {});
  };
  /** The button just pressed has given way to another: stay by it. @param {Element | null} by @param {string} what */
  const stay = (by, what) => {
    const b = by && /** @type {HTMLElement[]} */ ([...by.querySelectorAll(`[data-click="${what}"]`)]).find((el) => el.offsetWidth);
    if (b) b.focus({ preventScroll: true });
  };
  const all = (/** @type {string} */ what) => /** @type {HTMLElement[]} */ ([...document.querySelectorAll(what)]);
  const texts = all("[data-text]"), ifs = all("[data-if]");
  const sets = all("[data-set]").map((el) => ({ el, to: Object.entries(JSON.parse(el.dataset.set || "{}")) }));

  function show() {
    v = values(s, pageLang, seen);
    for (const el of texts) {
      const t = String(at(v, el.dataset.text || ""));
      if (el.textContent !== t) el.textContent = t;
    }
    for (const el of ifs) el.hidden = !at(v, el.dataset.if || "");
    for (const { el, to } of sets) {
      for (const [name, text] of to) {
        const t = filled(String(text), v);
        if (name === "value") {
          const box = /** @type {HTMLInputElement} */ (el);
          if (box.value !== t) box.value = t;
        } else if (!t) el.removeAttribute(name);
        else if (el.getAttribute(name) !== t) el.setAttribute(name, t);
      }
    }
  }
  const change = (/** @type {Partial<State>} */ more) => {
    s = { ...s, ...more };
    show();
  };

  /** @param {Element | null} by What holds the button pressed. */
  async function record(by) {
    if (s.busy) {
      pressed = by;
      if (recorder) recorder.stop();
      return;
    }
    player.pause();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      /** @type {Blob[]} */
      const bits = [];
      const mr = new MediaRecorder(stream, { audioBitsPerSecond: 24000 });
      recorder = mr;
      mr.ondataavailable = (e) => bits.push(e.data);
      mr.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const r = new FileReader();
        r.onload = () => {
          voice = String(r.result);
          change({ rec: true, busy: false, silent: false });
          stay(pressed, "play");
          hear();
        };
        r.readAsDataURL(new Blob(bits, { type: mr.mimeType || "audio/webm" }));
      };
      mr.start();
      change({ busy: true });
      stay(by, "record");
    } catch {
      change({ rec: true, silent: !voice });
    }
  }

  /** The picture, made small and kept in memory only. @param {HTMLInputElement} box */
  async function addpic(box) {
    const file = box.files && box.files[0];
    if (!file) return;
    try {
      const b = await createImageBitmap(file);
      const k = Math.min(1, 480 / Math.max(b.width, b.height));
      const c = document.createElement("canvas");
      c.width = Math.max(1, Math.round(b.width * k));
      c.height = Math.max(1, Math.round(b.height * k));
      const g = c.getContext("2d");
      if (!g) throw new Error("no canvas");
      g.fillStyle = "#FFFFFF";
      g.fillRect(0, 0, c.width, c.height);
      g.drawImage(b, 0, 0, c.width, c.height);
      const { c9: _c9, t10: _t10, c11: _c11, ...a } = s.a;
      change({ pic: c.toDataURL("image/jpeg", 0.85), badPic: false, a });
    } catch {
      change({ badPic: true });
    }
    box.value = "";
  }

  /** The card as it stands, for the space they are about to open. */
  function keep(/** @type {HTMLAnchorElement} */ link) {
    /* What they most likely teach, for the sign-up to start from. */
    const card = { word: v.word.trim(), mean: v.mean.trim(), lang: v.id, own: true, teaches: pageLang || v.id };
    /* The app is at another address, which can't read what is kept at this
       one: the card goes in the link, after the #. See src/card-handover.ts. */
    if (link.origin !== location.origin) {
      link.hash = v.made ? `card=${encodeURIComponent(JSON.stringify(card))}${voice && voice.length < MOST_IN_LINK ? `&voice=${voice}` : ""}` : "card=";
      return;
    }
    try {
      if (!v.made) localStorage.removeItem(KEPT);
      else localStorage.setItem(KEPT, JSON.stringify({ ...card, voice: voice.length < MOST ? voice : "" }));
    } catch {
      /* Private browsing, or no room: they make it again in the app. */
    }
  }

  document.addEventListener("click", (e) => {
    const el = /** @type {HTMLElement | null} */ (e.target instanceof Element ? e.target.closest("[data-click], a[href*='/?start=teach']") : null);
    if (!el) return;
    if (el instanceof HTMLAnchorElement) {
      if (document.querySelector("#try")) keep(el);
      /* With no card to say it, the language they chose, or their own, starts the sign-up. */
      const own = s.teach || seen;
      if (!v.made && own && !el.search.includes("lang=")) el.search += `&lang=${own}`;
      return;
    }
    const what = el.dataset.click || "";
    if (what === "record") void record(el.closest(".said-it"));
    else if (what === "play") hear();
    else if (what === "hear") {
      const first = all('.strip [data-click="play"]').find((b) => b.offsetWidth), tile = first && first.closest(".said-it");
      if (!first || !tile) return;
      first.focus({ preventScroll: true });
      tile.scrollIntoView({ block: "center", inline: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    } else if (what.endsWith(".check")) change(answered(s, what.replace(".check", ""), v));
    else if (what.startsWith("langs.")) change({ teach: at(v, what.replace(/\.go$/, "")).id });
    else {
      const o = at(v, what.replace(/\.go$/, ""));
      change(answered(s, o.k, v, o.t));
    }
  });
  document.addEventListener("input", (e) => {
    const box = /** @type {HTMLInputElement} */ (e.target);
    const what = box.dataset ? box.dataset.input || "" : "";
    if (what === "setword") {
      voice = "";
      change({ word: box.value, a: {}, rec: false, silent: false });
    } else if (what === "setmean") change({ mean: box.value, a: {} });
    else if (what) change({ a: { ...s.a, [what.replace(".set", "")]: { v: box.value } } });
  });
  document.addEventListener("keydown", (e) => {
    const box = /** @type {HTMLInputElement} */ (e.target);
    const what = (box.dataset && box.dataset.input) || "";
    if (e.key === "Enter" && what.endsWith(".set")) change(answered(s, what.replace(".set", ""), v));
  });
  document.addEventListener("change", (e) => {
    const box = /** @type {HTMLInputElement} */ (e.target);
    if (box.dataset && box.dataset.change === "addpic") void addpic(box);
  });
  show();

  /* On a phone: the button at the foot, once the one at the top is out of
     sight, and a dot for each exercise. */
  const first = document.querySelector("header a[href*='/?start=teach']"), foot = /** @type {HTMLElement | null} */ (document.querySelector(".pinned"));
  if (first && foot) new IntersectionObserver(([e]) => { foot.hidden = e.isIntersecting || e.boundingClientRect.top > 0; }).observe(first);
  const strip = document.querySelector(".strip"), dots = all(".dots i");
  if (strip && dots.length) {
    const mark = () => {
      const far = strip.scrollWidth - strip.clientWidth;
      const now = far > 0 ? Math.round((Math.abs(strip.scrollLeft) / far) * (dots.length - 1)) : 0;
      dots.forEach((d, i) => d.classList.toggle("on", i === now));
    };
    strip.addEventListener("scroll", mark, { passive: true });
    mark();
  }
}

if (typeof document !== "undefined") run();
