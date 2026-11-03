// Launch settings in one place. Everything that depends on where the site
// lives, or on something that isn't true yet, is read from here.
import { existsSync } from "node:fs";
import path from "node:path";

export const name = "Anchored Auto Layout";
export const tagline = "Layout by relationship";
export const description =
  "Tooltips, menus, docks and whole page shells that stay attached to each other: CSS anchor positioning as HTML attributes. One CSS file, no JavaScript.";

/** Absolute origin, from astro.config `site` (SITE_URL, or Netlify's URL at build time). Undefined locally. */
export const origin: string | undefined = import.meta.env.SITE?.replace(/\/$/, "") || undefined;
export const absolute = (path: string) => (origin ? origin + path : path);

export const npm = {
  name: "anchored-auto-layout",
  url: "https://www.npmjs.com/package/anchored-auto-layout",
};

/**
 * The repo is private until launch. While it is, no page links to it (a link
 * would 404 for everyone but Adam). Flip `public` here, or build with
 * REPO_PUBLIC=1, and the header icon and footer link appear.
 */
export const github = {
  url: "https://github.com/argyleink/anchored-auto-layout",
  public: process.env.REPO_PUBLIC === "1" || false,
};

/**
 * Launch video slot on the landing page. It renders only when the files
 * exist in site/public/launch/: launch.mp4 (required), launch.webm (optional),
 * poster.jpg (required). Nothing to configure: drop the files in and rebuild.
 */
// Builds run from site/ (same convention as lib/markdown.ts).
const has = (f: string) => existsSync(path.join(process.cwd(), "public", "launch", f));
export const launchVideo =
  has("launch.mp4") && has("poster.jpg")
    ? {
        mp4: "/launch/launch.mp4",
        webm: has("launch.webm") ? "/launch/launch.webm" : undefined,
        poster: "/launch/poster.jpg",
        // Shown under the video and used as its accessible name.
        caption: "Anchored Auto Layout in 54 seconds.",
      }
    : undefined;
