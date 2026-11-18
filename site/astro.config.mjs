// @ts-check
import { defineConfig } from 'astro/config';

import svelte from '@astrojs/svelte';
import mdTwins from './scripts/md-twins.mjs';

// `site` makes canonical, Open Graph and sitemap URLs absolute. Set SITE_URL
// for the production build; on Netlify, its own URL env var is used if
// SITE_URL isn't set. Locally it stays undefined and those URLs are relative.
const site = process.env.SITE_URL || process.env.URL || undefined;

// https://astro.build/config
export default defineConfig({
  site,
  integrations: [svelte(), mdTwins()]
});
