import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

import { notFound, pages, render, robots, sitemap, written } from "./site/pages.mjs";
import { appVersion, isBeta } from "./scripts/version.mjs";

/* Read once, so every part of one build agrees about which build it is. */
const VERSION = appVersion();

/*
 * The installed app's icon: the beta app's carries a BETA foot. A changed
 * drawing needs a new file name, because Chrome never looks again at an
 * icon address it knows.
 */
const PLAIN_ICONS = { apple: "apple-touch-icon.png", small: "icon-192.png", large: "icon-512.png", maskable: "icon-512-maskable.png" };
const BETA_ICONS = { apple: "icon-beta-180.png", small: "icon-beta-192.png", large: "icon-beta-512.png", maskable: "icon-beta-512-maskable.png" };
const BETA = isBeta();
const ICONS = BETA ? BETA_ICONS : PLAIN_ICONS;

/** index.html names the plain icons. @returns {import("vite").Plugin} */
function iconLinks() {
  return {
    name: "manytongues-icons",
    transformIndexHtml: (html) => html
      .replace(`/${PLAIN_ICONS.apple}`, `/${ICONS.apple}`)
      .replace(`/${PLAIN_ICONS.small}`, `/${ICONS.small}`),
  };
}

/*
 * The same facts in two places, deliberately.
 *
 * __APP_RELEASE__ and __APP_VERSION__ are frozen into the JavaScript, so a
 * browser running a bundle reports the release and the build it came from —
 * which, for an installed app holding a precached copy, is not necessarily
 * what is on the server. version.json sits in dist and is read fresh by the
 * server.
 *
 * The gap between the two is the useful part: it is how the app can tell
 * you a deploy landed but you are still looking at the old one.
 */
/** @returns {import("vite").Plugin} */
function emitVersion() {
  return {
    name: "manytongues-version",
    generateBundle() {
      this.emitFile({
        type: "asset",
        fileName: "version.json",
        source: JSON.stringify(VERSION, null, 2) + "\n",
      });
    },
  };
}

/*
 * The public pages (0.939), put together from site/ into dist/site. Under
 * `npm run dev` they are made afresh for each request, at their own
 * addresses; the homepage at /home, "/" being the app there.
 */
/** @returns {import("vite").Plugin} */
function publicPages() {
  return {
    name: "manytongues-public-pages",
    generateBundle() {
      const put = (/** @type {string} */ fileName, /** @type {string} */ source) => this.emitFile({ type: "asset", fileName, source });
      for (const p of pages({ beta: BETA })) put(`site/${p.file}`, render(p, { beta: BETA }));
      put("site/not-found.html", notFound());
      /* Over the plain copies from public/. */
      for (const p of written()) put(p.file, p.html);
      put("robots.txt", robots({ beta: BETA }));
      if (!BETA) put("sitemap.xml", sitemap());
    },
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const at = (req.url || "").split("?")[0];
        const p = pages({ beta: BETA }).find((one) => (one.path === "/" ? "/home" : one.path) === at);
        if (!p) return next();
        res.setHeader("content-type", "text/html; charset=utf-8");
        res.end(render(p, { beta: BETA }).replaceAll("%ORIGIN%", `http://${req.headers.host}`));
      });
    },
  };
}

export default defineConfig({
  define: {
    __APP_RELEASE__: JSON.stringify(VERSION.release),
    __APP_VERSION__: JSON.stringify(VERSION.commit),
    __BUILT_AT__: JSON.stringify(VERSION.builtAt),
  },

  /*
   * If you deploy to a subpath — e.g. codeberg.page/you/arabic-trainer —
   * set this to "/arabic-trainer/". For a root domain, leave it as "/".
   */
  base: "/",

  plugins: [
    react(),
    emitVersion(),
    iconLinks(),
    publicPages(),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: [ICONS.large, "favicon.svg", "logo.svg", "logo-loops.svg", ICONS.apple],
      manifest: {
        name: "ManyTongues",
        short_name: "ManyTongues",
        description: "Spaced repetition for language learning.",
        theme_color: "#141A2A",
        background_color: "#141A2A",
        display: "standalone",
        orientation: "portrait",
        start_url: ".",
        scope: ".",
        icons: [
          { src: ICONS.small, sizes: "192x192", type: "image/png" },
          { src: ICONS.large, sizes: "512x512", type: "image/png" },
          {
            src: ICONS.maskable,
            sizes: "512x512",
            type: "image/png",
            purpose: "maskable",
          },
        ],
      },
      workbox: {
        // Everything is static, so cache the lot and run fully offline.
        globPatterns: ["**/*.{js,css,html,png,svg,woff2}"],
        // The other app's icons are never shown here, so not kept
        // offline; nor are the public pages, which are not the app.
        globIgnores: ["**/node_modules/**/*", "reminder-sw.js", "site/**", ...Object.values(BETA ? PLAIN_ICONS : BETA_ICONS)],
        cleanupOutdatedCaches: true,
        // The practice reminder (0.882): shown by the worker, app shut.
        importScripts: ["reminder-sw.js"],
        // Never let the offline shell answer a sync request.
        navigateFallbackDenylist: [/^\/api\//, /^\/(help|privacy|terms|home|about)$/, /^\/(for|compare)\//, /\.\w+$/],
      },
    }),
  ],
});
