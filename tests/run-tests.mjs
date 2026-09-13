// Headless runner for the tests/*.html suite. Serves the repo root over a
// plain static file server (so `../anchored-auto-layout.css` resolves the
// same way it does when a developer just opens a test file directly),
// opens each test page with Playwright, waits for the harness's
// `window.__aalResults`, and prints a summary. Exits 1 if anything failed.

import { createServer } from "node:http";
import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const testsDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(testsDir, "..");

const MIME = {
  ".html": "text/html",
  ".css": "text/css",
  ".js": "application/javascript",
  ".mjs": "application/javascript",
};

function startServer() {
  return new Promise((resolve) => {
    const server = createServer(async (req, res) => {
      try {
        const urlPath = decodeURIComponent(req.url.split("?")[0]);
        const filePath = path.join(repoRoot, urlPath);
        if (!filePath.startsWith(repoRoot)) {
          res.writeHead(403);
          res.end();
          return;
        }
        const data = await readFile(filePath);
        const ext = path.extname(filePath);
        res.writeHead(200, { "Content-Type": MIME[ext] || "application/octet-stream" });
        res.end(data);
      } catch {
        res.writeHead(404);
        res.end("Not found");
      }
    });
    server.listen(0, "127.0.0.1", () => resolve(server));
  });
}

async function main() {
  const server = await startServer();
  const port = server.address().port;
  const baseUrl = `http://127.0.0.1:${port}/tests/`;

  const files = (await readdir(testsDir))
    .filter((f) => /^\d+.*\.html$/.test(f))
    .sort();

  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1000, height: 700 } });

  let totalFailed = 0;
  let totalTests = 0;
  const summary = [];

  for (const file of files) {
    await page.goto(baseUrl + file, { waitUntil: "load" });
    let result;
    try {
      result = await page.waitForFunction(() => window.__aalResults?.done, null, { timeout: 5000 }).then(() =>
        page.evaluate(() => window.__aalResults)
      );
    } catch {
      result = { pass: false, total: 0, failed: 1, results: [{ name: "(harness never called done())", status: "FAIL", message: "timed out" }] };
    }

    totalTests += result.total;
    totalFailed += result.failed;
    summary.push({ file, ...result });

    const passCount = result.results.filter((r) => r.status === "PASS").length;
    const xfailCount = result.results.filter((r) => r.status === "XFAIL").length;
    const icon = result.pass ? "✅" : "❌";
    const xfailNote = xfailCount > 0 ? ` (${xfailCount} known-issue xfail)` : "";
    console.log(`${icon} ${file} — ${passCount}/${result.total} passed${xfailNote}`);
    for (const r of result.results.filter((r) => r.status === "FAIL" || r.status === "XPASS")) {
      console.log(`   ${r.status === "XPASS" ? "⚠" : "✗"} ${r.name}`);
      console.log(`     ${r.message}`);
    }
  }

  await browser.close();
  server.close();

  console.log("");
  console.log(`${summary.length} test files, ${totalTests} assertions, ${totalFailed} failed.`);

  if (totalFailed > 0) {
    process.exitCode = 1;
  }
}

main();
