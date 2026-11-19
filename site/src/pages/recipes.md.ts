// Markdown twin of /recipes/ (linked from its <link rel="alternate" type="text/markdown">).
import type { APIRoute } from "astro";
import { recipesIndexMarkdown } from "../lib/llms";

export const GET: APIRoute = () =>
  new Response(recipesIndexMarkdown(), { headers: { "Content-Type": "text/markdown; charset=utf-8" } });
