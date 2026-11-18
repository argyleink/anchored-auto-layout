// Markdown twin of /recipes/<slug>/: summary, attributes used, full HTML/CSS/JS.
import type { APIRoute, GetStaticPaths } from "astro";
import { recipes } from "../../lib/recipes";
import { recipeMarkdown } from "../../lib/llms";

export const getStaticPaths: GetStaticPaths = () => recipes.map((r) => ({ params: { slug: r.slug }, props: { r } }));

export const GET: APIRoute = ({ props }) =>
  new Response(recipeMarkdown((props as { r: (typeof recipes)[number] }).r), {
    headers: { "Content-Type": "text/markdown; charset=utf-8" },
  });
