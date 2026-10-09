export type NavItem = { href: string; label: string };
export type TocItem = { id: string; text: string; depth?: 2 | 3 };

export const docsNav: { group: string; items: NavItem[] }[] = [
  {
    group: "Start",
    items: [
      { href: "/docs/", label: "Getting started" },
      { href: "/docs/concepts/", label: "Concepts" },
    ],
  },
  {
    group: "Reference",
    items: [
      { href: "/docs/reference/", label: "Attributes" },
      { href: "/docs/browser-support/", label: "Browser support" },
      { href: "/docs/spec/", label: "Full spec" },
    ],
  },
  {
    group: "Use it",
    items: [
      { href: "/recipes/", label: "Recipes" },
      { href: "/playground/", label: "Playground" },
      { href: "/llms/", label: "llms.txt" },
    ],
  },
];

export const topNav = [
  { href: "/docs/", label: "Docs", match: ["/docs/", "/docs/concepts/", "/docs/browser-support/", "/docs/spec/", "/llms/"] },
  { href: "/docs/reference/", label: "Reference", match: ["/docs/reference/"] },
  { href: "/recipes/", label: "Recipes", match: ["/recipes/"] },
  { href: "/playground/", label: "Playground", match: ["/playground/"] },
];

export const normalize = (p: string) => (p.endsWith("/") ? p : p + "/");

export const slugify = (s: string) =>
  s
    .toLowerCase()
    .replace(/<[^>]+>/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
