import { copyFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const scriptsDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(scriptsDir, "..", "..");

copyFileSync(
  path.join(repoRoot, "anchored-auto-layout.css"),
  path.join(repoRoot, "site", "public", "anchored-auto-layout.css")
);
