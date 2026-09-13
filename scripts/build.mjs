// Builds dist/ from the single source-of-truth anchored-auto-layout.css:
// an unminified copy (for readable debugging in a consumer's devtools) and
// a minified one (for production use) with a sourcemap. No preprocessor —
// the source file is already plain, valid CSS; this just packages it.

import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { transform } from "lightningcss";

const scriptsDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(scriptsDir, "..");
const srcPath = path.join(repoRoot, "anchored-auto-layout.css");
const distDir = path.join(repoRoot, "dist");

mkdirSync(distDir, { recursive: true });

const source = readFileSync(srcPath);

// Unminified copy, unchanged, for consumers who want to read what they shipped.
writeFileSync(path.join(distDir, "anchored-auto-layout.css"), source);

const { code, map } = transform({
  filename: "anchored-auto-layout.css",
  code: source,
  minify: true,
  sourceMap: true,
});

writeFileSync(
  path.join(distDir, "anchored-auto-layout.min.css"),
  code.toString() + "\n/*# sourceMappingURL=anchored-auto-layout.min.css.map */\n"
);
writeFileSync(path.join(distDir, "anchored-auto-layout.min.css.map"), map);

const before = source.length;
const after = code.length;
console.log(
  `Built dist/anchored-auto-layout.css and .min.css (${before}B → ${after}B, ${Math.round((1 - after / before) * 100)}% smaller)`
);
