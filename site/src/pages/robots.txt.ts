// /robots.txt: everything is crawlable. The Sitemap line needs an absolute
// URL, so it's only written when the build knows the site's origin.
import type { APIRoute } from "astro";
import { origin } from "../lib/site";

export const GET: APIRoute = () =>
  new Response(
    ["User-agent: *", "Allow: /", ...(origin ? ["", `Sitemap: ${origin}/sitemap.xml`] : [])].join("\n") + "\n",
    { headers: { "Content-Type": "text/plain; charset=utf-8" } },
  );
