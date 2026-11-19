// Markdown twin of /docs/spec/ (linked from its <link rel="alternate" type="text/markdown">).
import type { APIRoute } from "astro";
import { readRootText } from "../../lib/llms";

export const GET: APIRoute = () =>
  new Response(readRootText("SPEC.md"), { headers: { "Content-Type": "text/markdown; charset=utf-8" } });
