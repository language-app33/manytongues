/*
 * The whole site in one process: the built app, and the two endpoints
 * behind /api.
 *
 * The endpoints were written for Netlify Functions, whose handlers take a
 * Request and return a Response. Node has both, so they run here unchanged
 * and this file only has to translate between Node's streams and them, and
 * to apply the routing and cache headers netlify.toml used to describe.
 */

/** @import { IncomingMessage, Server, ServerResponse } from "node:http" */
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

import courses, { keepUsageMonth, retireMySpace } from "./api/courses.js";
import sync from "./api/sync.js";
import { dataRoot, dataRootFrom, dataRootDurable, getStore } from "./store.js";
import { renameStoredLangs } from "./rename-langs.js";
import { startNightly } from "./nightly.js";
import { startReminders } from "./reminders.js";
import { hand, placeOf } from "./limits.js";
import { GOODBYE, appAddress, pointedAt, standing, websiteFor } from "./addresses.js";
import { asksForApp } from "../src/front-door.ts";
import { firstOver, withPromise } from "./first-teachers.js";
import { isBeta } from "../scripts/version.mjs";
import { noteFailure, noteStart, noteStop } from "./alerts.js";
import { pageRules, setRules, workerRules } from "./page-rules.js";
import { watchLive } from "./live-watch.js";
import { startUsageMonths, startWatching } from "./resources.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const DIST = process.env.DIST_DIR || path.join(here, "..", "dist");
const PORT = Number(process.env.PORT) || 3000;

/* The sync endpoint accepts documents up to 4MB and clips up to 1MB, and
   both arrive base64'd inside JSON. This is the point past which a body is
   refused outright, rather than buffered and then rejected. */
const MAX_BODY_BYTES = 12 * 1024 * 1024;

/* Open, because the path a request arrives on is a string like any
   other and the lookup below has to be able to miss. */
/** @type {Record<string, (req: Request) => Promise<Response>>} */
const ROUTES = { "/api/courses": courses, "/api/sync": sync };

/*
 * What is actually deployed.
 *
 * Read from dist rather than from the environment, so this reports the
 * build being served and not merely the commit this process was started
 * with — those come apart the moment a container serves a dist it did not
 * build. Read on every request, and not cached, because the whole value of
 * the answer is that it is current: the browser is asking it precisely
 * because the copy it holds may be stale.
 */
/** @param {ServerResponse} res */
async function serveVersion(res) {
  const text = await readFile(path.join(DIST, "version.json"), "utf8").catch(() => null);
  if (text === null) return asJson(res, { error: "unbuilt" }, 404);
  try {
    return asJson(res, JSON.parse(text), 200);
  } catch (err) {
    return asJson(res, { error: "unreadable" }, 500);
  }
}

/** @type {Record<string, string>} */
const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".webmanifest": "application/manifest+json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".xml": "application/xml; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".map": "application/json; charset=utf-8",
};

/* What netlify.toml said, and for the same reasons. Vite fingerprints the
   names under /assets, so those can be kept forever; the service worker and
   the manifest must never be stale or an installed app won't see an
   update. */
/** @param {string} urlPath */
function cacheFor(urlPath) {
  if (urlPath.startsWith("/assets/")) return "public, max-age=31536000, immutable";
  /* The public pages' pictures and fonts: named by hand, so kept a day. */
  if (/^\/site\/.+\.(jpg|png|woff2)$/.test(urlPath)) return "public, max-age=86400";
  if (urlPath === "/sw.js" || urlPath === "/reminder-sw.js" || urlPath === "/manifest.webmanifest") return "no-cache";
  return "public, max-age=0, must-revalidate";
}

/**
 * @param {IncomingMessage} req
 * @returns {Promise<Buffer>}
 */
function readBody(req) {
  return new Promise((resolve, reject) => {
    /** @type {Buffer[]} */
    const chunks = [];
    let size = 0;
    let over = false;
    /* What of it is counted as held (see limits.js), given back once. */
    let held = 0;
    const letGo = () => {
      hand.give(held);
      held = 0;
    };
    req.on("data", (/** @type {Buffer} */ chunk) => {
      if (over) return;
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        over = true;
        /*
         * Drained, not destroyed.
         *
         * This used to call `req.destroy()` here, which tears the socket
         * down — so the 413 the caller goes on to write had nowhere to go
         * and the client saw a connection reset instead of an answer it
         * could explain. Nothing is buffered past the limit; the rest of
         * the body is read and thrown away so that the response can be
         * written on a socket that is still open.
         */
        chunks.length = 0;
        letGo();
        req.resume();
        reject(Object.assign(new Error("too-large"), { tooLarge: true }));
        return;
      }
      if (!hand.take(chunk.length)) {
        over = true;
        chunks.length = 0;
        letGo();
        req.resume();
        reject(Object.assign(new Error("busy"), { busy: true }));
        return;
      }
      held += chunk.length;
      chunks.push(chunk);
    });
    req.on("end", () => {
      letGo();
      resolve(Buffer.concat(chunks));
    });
    /* A connection dropped half way ends in neither: it is only closed. */
    req.on("close", letGo);
    req.on("error", (err) => {
      letGo();
      reject(err);
    });
  });
}

/**
 * @param {IncomingMessage} req
 * @param {Buffer} [body]
 */
function toRequest(req, body) {
  const host = req.headers.host || `localhost:${PORT}`;
  const url = new URL(req.url || "/", `http://${host}`);
  const headers = new Headers();
  for (const [name, value] of Object.entries(req.headers)) {
    if (value === undefined) continue;
    /* Node gives set-cookie as an array; nothing here reads it, but the
       Headers API still has to be fed one value at a time. */
    for (const one of Array.isArray(value) ? value : [value]) headers.append(name, one);
  }
  /* Where it came from, worked out here once: set, never appended, so what a
     visitor sends under this name is written over. */
  headers.set("x-place", placeOf(headers.get("x-forwarded-for"), req.socket.remoteAddress));
  const hasBody = req.method !== "GET" && req.method !== "HEAD";
  return new Request(url.toString(), {
    method: req.method,
    headers,
    /* A Buffer is a Uint8Array and Request takes one. The DOM's BodyInit
       is written for views onto a plain ArrayBuffer, which is narrower
       than what Node hands out and than what the runtime accepts. */
    body: hasBody && body && body.length ? /** @type {BodyInit} */ (body) : undefined,
  });
}

/**
 * @param {ServerResponse} res
 * @param {Response} response
 */
async function sendResponse(res, response) {
  /** @type {Record<string, string>} */
  const headers = {};
  response.headers.forEach((value, name) => {
    headers[name] = value;
  });
  res.writeHead(response.status, headers);
  const buffer = Buffer.from(await response.arrayBuffer());
  res.end(buffer);
}

/**
 * @param {ServerResponse} res
 * @param {unknown} body
 * @param {number} status
 */
const asJson = (res, body, status) => {
  const text = JSON.stringify(body);
  res.writeHead(status, {
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store",
    "content-length": Buffer.byteLength(text),
  });
  res.end(text);
};

/** Pages that are not the app: public/help.html is at /help. */
const PAGES = new Set(["/help", "/privacy", "/terms"]);

/* The public pages (0.939), made by site/pages.mjs into dist/site. "/home"
   is where the app sends somebody who has not signed in, past its own
   worker, which answers "/" with the app: see src/front-door.ts. */
/** @type {Record<string, string>} */
const PUBLIC = { "/": "home", "/home": "home", "/about": "about", "/compare/quizlet": "compare-quizlet", "/compare/anki": "compare-anki" };
for (const l of ["arabic", "french", "german", "hebrew", "italian", "portuguese", "spanish", "vietnamese"]) PUBLIC[`/for/${l}`] = `for-${l}`;

/**
 * Kept out of searches (0.942): the app itself, which is an empty page to a
 * robot and has people's spaces at its addresses, and the whole of beta.
 */
const UNLISTED = { "x-robots-tag": "noindex" };
const BETA = isBeta();

/** The app's own address, or "" while it shares the website's (0.972). */
const APP = appAddress(process.env.APP_ADDRESS);

/** An address that can only be a mistake: a public page or a file that isn't there. Anything else may be a space. @param {string | null} at */
const nowhere = (at) => at === null || /^\/(for|compare)(\/|$)/.test(at) || /\.\w+$/.test(at);

/** The site's own address, as this visitor has it, or "" where it is not a plain name. @param {IncomingMessage} req */
function originOf(req) {
  const host = String(req.headers.host || "");
  if (!/^[a-z0-9.-]+(:\d+)?$/i.test(host)) return "";
  const proto = String(req.headers["x-forwarded-proto"] || "http").split(",")[0].trim();
  return `${proto === "https" ? "https" : "http"}://${host}`;
}

/**
 * One of the public pages, or false when this address is not one, or asks
 * for the app (`/?join=…`).
 * @param {ServerResponse} res @param {IncomingMessage} req @param {URL} url
 */
async function servePublic(res, req, url) {
  const name = PUBLIC[url.pathname];
  if (!name || (url.pathname === "/" && asksForApp(url.search))) return false;
  const built = await readFile(path.join(DIST, "site", `${name}.html`), "utf8").catch(() => null);
  if (built === null) return false;
  const html = APP ? pointedAt(built, APP) : built;
  /* A page is worth more than one line of it being current. */
  const over = await firstOver(getStore("arabic-courses")).catch(() => false);
  const body = Buffer.from(withPromise(html, over).replaceAll("%ORIGIN%", originOf(req)));
  res.writeHead(200, { "content-type": TYPES[".html"], "cache-control": cacheFor(url.pathname), "content-length": body.length, ...pageRules(html), ...(BETA ? UNLISTED : {}) });
  res.end(req.method === "HEAD" ? undefined : body);
  return true;
}

/** An address with its escapes read, or null where they are broken. @param {string} at */
const plainly = (at) => {
  try {
    return decodeURIComponent(at);
  } catch (err) {
    return null;
  }
};
/** What was asked for, or null for an address that can't be one. @param {IncomingMessage} req */
const addressOf = (req) => {
  try {
    return new URL(req.url || "/", "http://localhost");
  } catch (err) {
    return null;
  }
};

/**
 * Where the website and the app each have their address (0.972): send a
 * request that came to the wrong one to the other, and true if it was. Old
 * links, and the short addresses of spaces (manytongues.co/sara), come to
 * the website and go on to the app. Never for good (302), so that taking
 * APP_ADDRESS away undoes it. What follows a `#` the browser carries over.
 * @param {ServerResponse} res @param {URL} url @param {"app" | "website"} at
 */
async function sentAcross(res, url, at) {
  const go = (/** @type {string} */ to) => {
    res.writeHead(302, { location: to, "cache-control": "no-store", "content-length": 0 });
    res.end();
    return true;
  };
  if (at === "app") return url.pathname !== "/" && url.pathname in PUBLIC ? go(`${websiteFor(APP)}${url.pathname === "/home" ? "/" : url.pathname}${url.search}`) : false;
  if (url.pathname === "/sw.js") {
    res.writeHead(200, { "content-type": TYPES[".js"], "cache-control": "no-cache", "content-length": Buffer.byteLength(GOODBYE), ...workerRules });
    res.end(GOODBYE);
    return true;
  }
  if (url.pathname in PUBLIC && !(url.pathname === "/" && asksForApp(url.search))) return false;
  if (url.pathname === "/index.html") return go(`${APP}/${url.search}`);
  const name = plainly(url.pathname);
  if (url.pathname !== "/" && (PAGES.has(url.pathname) || nowhere(name))) return false;
  /* Joined to the address, never read as one: "//elsewhere.com" stays ours. */
  return go(`${APP}${url.pathname}${url.search}`);
}

/**
 * @param {ServerResponse} res
 * @param {string} urlPath
 * @param {string} [method]
 */
async function serveStatic(res, urlPath, method) {
  /* Resolve first, then check the result is still inside dist: that catches
     traversal however it was spelled, including encoded forms. */
  const decoded = plainly(urlPath);
  const asked = path.resolve(DIST, `.${decoded}`);
  const inside = decoded !== null && (asked === DIST || asked.startsWith(DIST + path.sep));

  let file = null;
  if (inside) {
    /* The pages outside the app are asked for without their ending (0.934). */
    const target = decoded !== null && PAGES.has(decoded) ? path.join(DIST, `${decoded}.html`) : asked;
    const found = await stat(target).catch(() => null);
    if (found && found.isDirectory()) {
      const index = path.join(target, "index.html");
      if (await stat(index).catch(() => null)) file = index;
    } else if (found && found.isFile()) {
      file = target;
    }
  }

  /* A single page app: anything that isn't a real file is a route within
     it, and gets the shell with a 200, because the client router — not the
     server — decides whether that route exists. Requests under /api never
     reach here, so a missing endpoint can't be answered with HTML. */
  const shell = path.join(DIST, "index.html");
  const served = file || shell;

  if (!file && nowhere(decoded)) {
    const page = await readFile(path.join(DIST, "site", "not-found.html")).catch(() => Buffer.from("Not found."));
    res.writeHead(404, { "content-type": TYPES[".html"], "cache-control": "no-store", "content-length": page.length, ...pageRules(page.toString()), ...UNLISTED });
    res.end(method === "HEAD" ? undefined : page);
    return;
  }

  const body = await readFile(served).catch(() => null);
  if (body === null) {
    res.writeHead(404, { "content-type": "text/plain; charset=utf-8" });
    res.end("Not found. The app has not been built: run npm run build.");
    return;
  }

  res.writeHead(200, {
    "content-type": TYPES[path.extname(served)] || "application/octet-stream",
    "cache-control": cacheFor(file && decoded !== null ? decoded : "/index.html"),
    "content-length": body.length,
    ...(path.extname(served) === ".html" ? pageRules(body.toString()) : path.extname(served) === ".js" ? workerRules : {}),
    ...(BETA || served === shell ? UNLISTED : {}),
  });
  res.end(method === "HEAD" ? undefined : body);
}

/** The part of the site a request asked for, for an alert. @param {IncomingMessage} req */
function partOf(req) {
  try {
    const url = new URL(req.url || "/", "http://localhost");
    return url.pathname in ROUTES ? `${url.pathname} ${url.searchParams.get("action") || ""}`.trim() : "a page";
  } catch (err) {
    return "a page";
  }
}

export function createApp() {
  const server = createServer(async (req, res) => {
    setRules(res);
    try {
      /* A broken address is the visitor's mistake, not a failure of ours,
         which would be counted towards an email (0.962; audit 13, 36a). */
      const urlPath = addressOf(req)?.pathname ?? "/%";

      if (urlPath === "/api/version") return await serveVersion(res);

      const handler = ROUTES[urlPath];

      if (handler) {
        let body;
        try {
          body = await readBody(req);
        } catch (err) {
          if (typeof err === "object" && err && "tooLarge" in err) {
            return asJson(res, { error: "too-large" }, 413);
          }
          if (typeof err === "object" && err && "busy" in err) {
            return asJson(res, { error: "busy" }, 503);
          }
          throw err;
        }
        const response = await handler(toRequest(req, body));
        if (response.status === 500) void noteFailure(partOf(req));
        return await sendResponse(res, response);
      }

      if (urlPath.startsWith("/api/")) {
        /* Better than the app shell: an endpoint that doesn't exist says so
           in the form the client can read. */
        return asJson(res, { error: "unknown-endpoint" }, 404);
      }

      if (req.method !== "GET" && req.method !== "HEAD") {
        return asJson(res, { error: "method" }, 405);
      }

      const url = addressOf(req);
      const at = standing(APP, req.headers.host);
      if (url && at !== "both" && (await sentAcross(res, url, at))) return;
      if (at === "app") res.setHeader("x-robots-tag", "noindex");
      if (url && at !== "app" && (await servePublic(res, req, url))) return;
      return await serveStatic(res, urlPath, req.method);
    } catch (err) {
      console.error("request failed:", err);
      void noteFailure(partOf(req));
      if (!res.headersSent) return asJson(res, { error: "server" }, 500);
      res.end();
    }
  });
  /* A request that has not all arrived in two minutes is let go (Node allows
     five). A song on a slow phone takes well under one. */
  server.requestTimeout = 120 * 1000;
  return server;
}

/*
 * Stop when asked to, rather than being killed where we stand.
 *
 * A deploy sends SIGTERM. With nothing listening for it Node dies on the
 * spot: npm reports its child as having failed on a signal — five red lines
 * that read like a crash on every routine restart — and, more to the point,
 * whatever request was in flight is severed. A card being saved, a sync being
 * written. The window is small but it is not nothing.
 *
 * Closing the server stops new connections and lets the ones in hand finish.
 * The timer is the backstop: a held-open connection must not keep the
 * container alive past the host's patience, which is short — SIGKILL follows
 * SIGTERM within seconds either way, and going out at our own hand is tidier
 * than being shot.
 *
 * (The documents themselves were never at risk. store.js writes to a
 * temporary file and renames it into place, so a process killed mid-write
 * leaves the previous version whole.)
 */
const SHUTDOWN_GRACE_MS = 5000;

/** @param {Server} server */
function closeOn(server) {
  let closing = false;
  for (const signal of ["SIGTERM", "SIGINT"]) {
    process.on(signal, () => {
      /* A second signal means impatience, and should be obeyed. */
      if (closing) process.exit(0);
      closing = true;
      noteStop(dataRoot);
      console.log(`${signal} — finishing what's in flight, then stopping`);
      const cutoff = setTimeout(() => {
        console.log("took too long; stopping anyway");
        process.exit(0);
      }, SHUTDOWN_GRACE_MS);
      /* Do not hold the loop open for the timer's own sake. */
      if (cutoff.unref) cutoff.unref();
      server.close(() => {
        clearTimeout(cutoff);
        console.log("stopped");
        process.exit(0);
      });
      /* close() alone waits for every open socket, and a browser keeps one
         idling between requests — so without this a deploy would sit out the
         full grace period for a connection with nothing on it. Idle sockets
         go now; the ones mid-request are what close() is waiting for. */
      if (server.closeIdleConnections) server.closeIdleConnections();
    });
  }
}

/**
 * The start-up migration, which must never keep the site down (0.580,
 * audit finding 14). It is idempotent and runs again at the next start, so
 * a failure is logged and the site serves anyway.
 * @param {{ migrate?: () => Promise<number> }} [opts]
 * @returns {Promise<boolean>} whether it ran without throwing
 */
export async function migrateOnStart({ migrate = renameStoredLangs } = {}) {
  try {
    const renamed = await migrate();
    if (renamed) console.log(`renamed the language in ${renamed} stored documents`);
    return true;
  } catch (err) {
    console.error("language rename migration failed; serving anyway:", err);
    return false;
  }
}

/**
 * Deleting what is left in My space (0.719), which must never keep the
 * site down either: a failure is logged, and it runs again at the next
 * start.
 * @param {{ retire?: () => Promise<number> }} [opts]
 * @returns {Promise<boolean>} whether it ran without throwing
 */
export async function retireOnStart({ retire = retireMySpace } = {}) {
  try {
    const gone = await retire();
    if (gone) console.log(`deleted ${gone} My space cards and decks`);
    return true;
  } catch (err) {
    console.error("My space clean-up failed; serving anyway:", err);
    return false;
  }
}

/* Started directly rather than imported by a test. */
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  /* Before anything is served, so no request reads a language by an id the
     app no longer knows. */
  await migrateOnStart();
  const server = createApp();
  closeOn(server);
  server.listen(PORT, () => {
    console.log(`manytongues listening on ${PORT}`);
    void noteStart(dataRoot);
    /* The copy off the server, every night (0.774). Never stops the site. */
    try {
      startNightly({ root: dataRoot });
    } catch (err) {
      console.error("nightly copy could not be scheduled; serving anyway:", err);
    }
    startReminders();
    startWatching(dataRoot);
    watchLive();
    startUsageMonths(keepUsageMonth);
    /* After the site answers, never before it (0.931): it looks at people's
       material, and what grows with the site must not hold up its start. */
    retireOnStart();
    console.log(`serving ${DIST}`);
    console.log(`storing data under ${dataRoot} (from ${dataRootFrom})`);
    /* The failure this guards against is silent: accounts are made, courses
       are taught, and it all disappears at the next deploy. Say so loudly
       while there is still nothing to lose. */
    if (!dataRootDurable) {
      console.warn(
        "WARNING: no volume and no DATA_DIR, so documents are being written " +
          "to this container's own disk. Everything stored — accounts, " +
          "courses, decks — is lost on the next deploy or restart. Attach a " +
          "volume, or set DATA_DIR to somewhere that persists.",
      );
    }
  });
}
