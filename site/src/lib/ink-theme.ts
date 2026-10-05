// A monochrome Shiki theme. Code is ink-on-black; syntax is carried by weight
// and value (not hue) so the one thing that pops in every sample is the
// constraint itself: attribute names render bright and bold, everything else
// recedes into greys.
export const inkTheme = {
  name: "ink",
  type: "dark",
  colors: {
    "editor.background": "#0d0d0d",
    "editor.foreground": "#d6d6d2",
  },
  tokenColors: [
    { scope: ["comment", "punctuation.definition.comment"], settings: { foreground: "#7c7c78", fontStyle: "italic" } },
    { scope: ["entity.name.tag", "support.class.component"], settings: { foreground: "#9b9b96" } },
    { scope: ["entity.other.attribute-name"], settings: { foreground: "#ffffff", fontStyle: "bold" } },
    { scope: ["string", "string.quoted"], settings: { foreground: "#c9c9c4", fontStyle: "italic" } },
    { scope: ["punctuation", "meta.brace", "punctuation.definition.tag"], settings: { foreground: "#6f6f6b" } },
    { scope: ["support.type.property-name", "meta.property-name"], settings: { foreground: "#ffffff" } },
    { scope: ["support.function", "entity.name.function"], settings: { foreground: "#ffffff", fontStyle: "bold" } },
    { scope: ["keyword", "storage", "keyword.control"], settings: { foreground: "#a8a8a3", fontStyle: "bold" } },
    { scope: ["constant", "support.constant", "constant.numeric", "keyword.other.unit"], settings: { foreground: "#e8e8e4" } },
    { scope: ["variable", "support.variable", "variable.css"], settings: { foreground: "#e8e8e4" } },
    { scope: ["entity.other.attribute-name.class.css", "entity.other.attribute-name.attribute.css"], settings: { foreground: "#ffffff", fontStyle: "bold" } },
  ],
};
