// /llms.txt: the repo's llms.txt plus a map of this site (see lib/llms.ts).
import type { APIRoute } from "astro";
import { siteLlms } from "../lib/llms";

export const GET: APIRoute = () =>
  new Response(siteLlms(), { headers: { "Content-Type": "text/plain; charset=utf-8" } });
