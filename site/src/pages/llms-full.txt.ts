// Everything an assistant needs in one request: the site's llms.txt, SPEC.md, and the
// generated attribute reference (forms + exact declarations) from the CSS. See lib/llms.ts.
import type { APIRoute } from "astro";
import { siteLlmsFull } from "../lib/llms";

export const GET: APIRoute = () =>
  new Response(siteLlmsFull(), { headers: { "Content-Type": "text/plain; charset=utf-8" } });
