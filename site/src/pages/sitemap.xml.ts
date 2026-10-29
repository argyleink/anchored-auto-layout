// /sitemap.xml: every HTML page, from the same lists the nav and recipes use.
// URLs are absolute only when astro.config has a `site` (SITE_URL / Netlify URL).
import type { APIRoute } from "astro";
import { docsNav } from "../lib/nav";
import { recipes } from "../lib/recipes";
import { absolute } from "../lib/site";

export const GET: APIRoute = () => {
  const paths = new Set<string>(["/", "/docs/reference/"]);
  for (const g of docsNav) for (const i of g.items) if (i.href.endsWith("/")) paths.add(i.href);
  for (const r of recipes) paths.add(`/recipes/${r.slug}/`);
  const urls = [...paths].map((p) => `  <url><loc>${absolute(p)}</loc></url>`).join("\n");
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`,
    { headers: { "Content-Type": "application/xml; charset=utf-8" } },
  );
};
