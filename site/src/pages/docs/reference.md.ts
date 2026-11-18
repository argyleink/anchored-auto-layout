// Markdown twin of /docs/reference/ (linked from its <link rel="alternate" type="text/markdown">).
import type { APIRoute } from "astro";
import { referencePageMarkdown } from "../../lib/llms";

export const GET: APIRoute = () =>
  new Response(referencePageMarkdown(), { headers: { "Content-Type": "text/markdown; charset=utf-8" } });
